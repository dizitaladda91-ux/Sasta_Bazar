import { inTransaction } from '../db.js';
import { restoreOrderReservation } from './orders.js';
import { sendAdminNewOrderAlert, sendOrderConfirmationEmail } from './email.js';
import { cartStore, getCartKey } from './cartStore.js';
import { shouldMarkCheckoutSessionPaid } from './stripeWebhookRules.js';

export async function processStripeEvent(event) {
  let confirmedOrderForEmail = null;

  const processed = await inTransaction(async (client) => {
    const recorded = await client.query(
      `INSERT INTO stripe_events (event_id, type) VALUES ($1, $2)
       ON CONFLICT (event_id) DO NOTHING RETURNING event_id`,
      [event.id, event.type]
    );
    if (!recorded.rowCount) return false;

    const object = event.data.object;
    if (event.type === 'checkout.session.completed' && shouldMarkCheckoutSessionPaid(object)) {
      const orderRef = object.metadata?.order_ref;
      const paymentIntentId = typeof object.payment_intent === 'string'
        ? object.payment_intent
        : object.payment_intent?.id || null;
      const shippingAddr = object.shipping_details?.address;
      const shippingName = object.shipping_details?.name || object.customer_details?.name || null;
      const shippingLine = shippingAddr
        ? [shippingAddr.line1, shippingAddr.line2].filter(Boolean).join(', ')
        : null;

      if (orderRef) {
        const order = await client.query(
          `UPDATE orders
           SET payment_status = 'Paid',
               order_status = 'Processing',
               paid_at = NOW(),
               stripe_payment_intent_id = COALESCE($2, stripe_payment_intent_id),
               customer_name = COALESCE($3, customer_name),
               shipping_address = COALESCE($4, shipping_address),
               shipping_city = COALESCE($5, shipping_city),
               shipping_postcode = COALESCE($6, shipping_postcode)
           WHERE order_ref = $1 AND payment_status = 'Pending'
           RETURNING user_id, coupon_id, order_ref, customer_name, customer_email, total, payment_method, tracking_token`,
          [
            orderRef,
            paymentIntentId,
            shippingName,
            shippingLine,
            shippingAddr?.city || null,
            shippingAddr?.postal_code || null
          ]
        );
        if (order.rows[0]?.coupon_id != null) {
          await client.query('UPDATE coupons SET redemption_count=redemption_count+1 WHERE id=$1', [order.rows[0].coupon_id]);
        }
        if (order.rows[0]) {
          confirmedOrderForEmail = order.rows[0];
        }
      }
    } else if (event.type === 'checkout.session.async_payment_succeeded') {
      const orderRef = object.metadata?.order_ref;
      const paymentIntentId = typeof object.payment_intent === 'string'
        ? object.payment_intent
        : object.payment_intent?.id || null;
      if (orderRef) {
        const order = await client.query(
          `UPDATE orders
           SET payment_status='Paid', order_status='Processing', paid_at=NOW(),
               stripe_payment_intent_id=COALESCE($2, stripe_payment_intent_id)
           WHERE order_ref=$1 AND payment_status='Pending'
           RETURNING user_id, coupon_id, order_ref, customer_name, customer_email, total, payment_method, tracking_token`,
          [orderRef, paymentIntentId]
        );
        if (order.rows[0]?.coupon_id != null) {
          await client.query('UPDATE coupons SET redemption_count=redemption_count+1 WHERE id=$1', [order.rows[0].coupon_id]);
        }
        if (order.rows[0]) confirmedOrderForEmail = order.rows[0];
      }
    } else if (['checkout.session.expired', 'checkout.session.async_payment_failed'].includes(event.type)) {
      const orderRef = object.metadata?.order_ref;
      if (orderRef) {
        const order = await client.query(
          `SELECT id FROM orders WHERE order_ref = $1 AND payment_status = 'Pending' FOR UPDATE`,
          [orderRef]
        );
        if (order.rowCount) {
          await client.query(
            `UPDATE orders SET payment_status = 'Failed', order_status = 'Cancelled' WHERE id = $1`,
            [order.rows[0].id]
          );
          await restoreOrderReservation(client, order.rows[0].id);
        }
      }
    } else if (event.type === 'payment_intent.succeeded') {
      const order = await client.query(
        `UPDATE orders SET payment_status = 'Paid', order_status = 'Processing', paid_at = NOW()
         WHERE stripe_payment_intent_id = $1 AND payment_status = 'Pending'
         RETURNING user_id, coupon_id, order_ref, customer_name, customer_email, total, payment_method, tracking_token`,
        [object.id]
      );
      if (order.rows[0]?.coupon_id != null) {
        await client.query('UPDATE coupons SET redemption_count=redemption_count+1 WHERE id=$1', [order.rows[0].coupon_id]);
      }
      if (order.rows[0]) {
        confirmedOrderForEmail = order.rows[0];
      }
    } else if (['payment_intent.payment_failed', 'payment_intent.canceled'].includes(event.type)) {
      const order = await client.query(
        `SELECT id FROM orders WHERE stripe_payment_intent_id = $1 AND payment_status = 'Pending'
         FOR UPDATE`,
        [object.id]
      );
      if (order.rowCount) {
        await client.query(
          `UPDATE orders SET payment_status = 'Failed', order_status = 'Cancelled'
           WHERE id = $1`,
          [order.rows[0].id]
        );
        await restoreOrderReservation(client, order.rows[0].id);
      }
    } else if (event.type === 'charge.refunded' && object.payment_intent) {
      const paymentIntentId = typeof object.payment_intent === 'string'
        ? object.payment_intent
        : object.payment_intent.id;
      const order = await client.query(
        `SELECT id, total, refunded_amount, order_status
         FROM orders WHERE stripe_payment_intent_id=$1 FOR UPDATE`,
        [paymentIntentId]
      );
      if (order.rowCount) {
        const row = order.rows[0];
        const refundedPence = Math.max(
          Math.round(Number(row.refunded_amount || 0) * 100),
          Number(object.amount_refunded || 0)
        );
        const totalPence = Math.round(Number(row.total) * 100);
        const fullyRefunded = refundedPence >= totalPence;
        const restoreInventory = fullyRefunded && !['Dispatched', 'Delivered'].includes(row.order_status);
        await client.query(
          `UPDATE orders SET refunded_amount=$2, payment_status=$3,
             order_status=CASE WHEN $3='Refunded' THEN 'Cancelled' ELSE order_status END
           WHERE id=$1`,
          [row.id, refundedPence / 100, fullyRefunded ? 'Refunded' : 'Paid']
        );
        if (restoreInventory) await restoreOrderReservation(client, row.id);
      }
    }
    return true;
  });

  if (confirmedOrderForEmail) {
    if (confirmedOrderForEmail.user_id) {
      await cartStore.clearCart(getCartKey({ userId: confirmedOrderForEmail.user_id })).catch(() => {});
    }
    const payload = {
      orderRef: confirmedOrderForEmail.order_ref,
      customerName: confirmedOrderForEmail.customer_name,
      customerEmail: confirmedOrderForEmail.customer_email,
      total: confirmedOrderForEmail.total,
      paymentMethod: confirmedOrderForEmail.payment_method || 'Stripe',
      trackingToken: confirmedOrderForEmail.tracking_token
    };
    await Promise.allSettled([
      sendOrderConfirmationEmail(payload),
      sendAdminNewOrderAlert(payload)
    ]);
  }

  return processed;
}
