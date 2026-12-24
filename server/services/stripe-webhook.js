import { inTransaction, query } from '../db.js';
import { getStripe } from './stripe.js';
import { restoreOrderReservation } from './orders.js';
import { sendAdminNewOrderAlert, sendLatePaymentRefundNotice, sendOrderConfirmationEmail } from './email.js';
import { cartStore, getCartKey } from './cartStore.js';
import { shouldMarkCheckoutSessionPaid } from './stripeWebhookRules.js';

export async function processStripeEvent(event) {
  let confirmedOrderForEmail = null;
  let latePayment = null;

  const processed = await inTransaction(async (client) => {
    const recorded = await client.query(
      `INSERT INTO stripe_events (event_id, type) VALUES ($1, $2)
       ON CONFLICT (event_id) DO NOTHING RETURNING event_id`,
      [event.id, event.type]
    );
    const object = event.data.object;
    if (!recorded.rowCount) {
      // A previous delivery may have committed the payment update and then
      // failed while sending mail. Rebuild the notification payload so Stripe's
      // retry can complete those notifications.
      const orderRef = object.metadata?.order_ref;
      if (orderRef && ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'payment_intent.succeeded'].includes(event.type)) {
        const order = await client.query(
          `SELECT user_id, order_ref, customer_name, customer_email, total, payment_method, tracking_token
           FROM orders WHERE order_ref=$1 AND payment_status='Paid'`,
          [orderRef]
        );
        if (order.rows[0]) confirmedOrderForEmail = order.rows[0];
      }
      return Boolean(confirmedOrderForEmail);
    }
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
        } else {
          const stale = await client.query(
            `SELECT id, order_ref, customer_name, customer_email, total, stripe_payment_intent_id,
                    payment_status, order_status
             FROM orders WHERE order_ref=$1 FOR UPDATE`,
            [orderRef]
          );
          if (stale.rows[0] && ['Failed', 'Cancelled'].includes(stale.rows[0].payment_status)
            || (stale.rows[0] && ['Failed', 'Cancelled'].includes(stale.rows[0].order_status))) {
            latePayment = { ...stale.rows[0], stripe_payment_intent_id: paymentIntentId || stale.rows[0].stripe_payment_intent_id };
          }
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
        else {
          const stale = await client.query(
            `SELECT id, order_ref, customer_name, customer_email, total, stripe_payment_intent_id,
                    payment_status, order_status
             FROM orders WHERE order_ref=$1 FOR UPDATE`,
            [orderRef]
          );
          if (stale.rows[0] && (['Failed', 'Cancelled'].includes(stale.rows[0].payment_status)
            || ['Failed', 'Cancelled'].includes(stale.rows[0].order_status))) {
            latePayment = { ...stale.rows[0], stripe_payment_intent_id: paymentIntentId || stale.rows[0].stripe_payment_intent_id };
          }
        }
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
      } else {
        const stale = await client.query(
          `SELECT id, order_ref, customer_name, customer_email, total, stripe_payment_intent_id,
                  payment_status, order_status
           FROM orders WHERE stripe_payment_intent_id=$1 FOR UPDATE`,
          [object.id]
        );
        if (stale.rows[0] && (['Failed', 'Cancelled'].includes(stale.rows[0].payment_status)
          || ['Failed', 'Cancelled'].includes(stale.rows[0].order_status))) latePayment = stale.rows[0];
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

  if (latePayment) {
    try {
      await refundLatePayment(latePayment);
    } catch (error) {
      await query('DELETE FROM stripe_events WHERE event_id=$1', [event.id]).catch(() => {});
      throw error;
    }
  }

  if (confirmedOrderForEmail) {
    if (confirmedOrderForEmail.user_id) {
      await cartStore.clearCart(getCartKey({ userId: confirmedOrderForEmail.user_id })).catch(() => {});
    }
    const itemResult = await query(
      `SELECT product_title, variant_title, size, color, unit_price, quantity, line_total
       FROM order_items WHERE order_id=$1 ORDER BY id`,
      [confirmedOrderForEmail.id]
    ).catch(() => ({ rows: [] }));
    const payload = {
      orderRef: confirmedOrderForEmail.order_ref,
      customerName: confirmedOrderForEmail.customer_name,
      customerEmail: confirmedOrderForEmail.customer_email,
      customerPhone: confirmedOrderForEmail.customer_phone || '',
      shippingAddress: confirmedOrderForEmail.shipping_address || '',
      shippingCity: confirmedOrderForEmail.shipping_city || '',
      shippingPostcode: confirmedOrderForEmail.shipping_postcode || '',
      subtotal: confirmedOrderForEmail.subtotal,
      discount: confirmedOrderForEmail.discount,
      shipping: confirmedOrderForEmail.shipping,
      total: confirmedOrderForEmail.total,
      paymentMethod: confirmedOrderForEmail.payment_method || 'Stripe',
      trackingToken: confirmedOrderForEmail.tracking_token,
      createdAt: confirmedOrderForEmail.created_at,
      items: itemResult.rows.map((item) => ({
        title: item.product_title,
        variantTitle: item.variant_title,
        size: item.size,
        color: item.color,
        unitPrice: item.unit_price,
        quantity: item.quantity,
        lineTotal: item.line_total
      }))
    };
    const results = await Promise.allSettled([
      sendOrderConfirmationEmail(payload),
      sendAdminNewOrderAlert(payload)
    ]);
    const failures = results.flatMap((result, index) => {
      if (result.status === 'rejected') return [`${index === 0 ? 'customer' : 'admin'} email rejected: ${result.reason?.message || result.reason}`];
      if (!result.value?.sent) return [`${index === 0 ? 'customer' : 'admin'} email not sent${result.value?.error ? `: ${result.value.error}` : ' (check SMTP and recipient configuration)'}`];
      return [];
    });
    if (failures.length) {
      console.error(`[stripe:webhook] Order email delivery incomplete for ${payload.orderRef}: ${failures.join('; ')}`);
      // Permit Stripe to retry. Duplicate deliveries recover the paid order
      // above and attempt both notifications again.
      await query('DELETE FROM stripe_events WHERE event_id=$1', [event.id]);
      throw new Error(`Order email delivery incomplete for ${payload.orderRef}`);
    }
  }

  return processed;
}

export async function refundLatePayment(order, { stripe = getStripe(), persist = persistLateRefund, notify = sendLatePaymentRefundNotice } = {}) {
  if (!order?.stripe_payment_intent_id) throw new Error(`Late payment for ${order?.order_ref || 'unknown order'} has no PaymentIntent.`);
  const amount = Math.round(Number(order.total) * 100);
  const refund = await stripe.refunds.create({
    payment_intent: order.stripe_payment_intent_id,
    amount
  }, { idempotencyKey: `late-pay-${order.order_ref}` });
  const firstNotice = await persist(order, refund, amount / 100);
  if (firstNotice) {
    await notify({
      orderRef: order.order_ref,
      customerName: order.customer_name,
      customerEmail: order.customer_email,
      total: amount / 100
    });
  }
  return refund;
}

async function persistLateRefund(order, refund, amount) {
  return inTransaction(async (client) => {
    const recorded = await client.query(
      `INSERT INTO order_refunds (order_id, idempotency_key, stripe_refund_id, amount)
       VALUES ($1,$2,$3,$4) ON CONFLICT (idempotency_key) DO NOTHING RETURNING id`,
      [order.id, `late-pay-${order.order_ref}`, refund.id, amount]
    );
    await client.query(
      `UPDATE orders SET refunded_amount=GREATEST(refunded_amount,$2), payment_status='Refunded'
       WHERE id=$1`,
      [order.id, amount]
    );
    return recorded.rowCount === 1;
  });
}
