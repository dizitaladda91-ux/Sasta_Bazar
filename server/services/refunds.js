import { inTransaction, query } from '../db.js';
import { restoreOrderReservation } from './orders.js';
import { getStripe } from './stripe.js';

export function buildRefundIdempotencyKey(orderRef, requestId) {
  return `refund-${orderRef}-${requestId}`;
}

export async function issueOrderRefund(orderRef, { amount, reason, requestId } = {}) {
  const result = await query(
    `SELECT id, order_ref, total, refunded_amount, stripe_payment_intent_id, payment_status, order_status
     FROM orders WHERE LOWER(order_ref)=LOWER($1) LIMIT 1`,
    [orderRef]
  );
  if (!result.rowCount) return { error: { status: 404, message: 'Order not found.' } };
  const order = result.rows[0];
  const idempotencyKey = buildRefundIdempotencyKey(order.order_ref, requestId);
  const previous = await query(
    'SELECT stripe_refund_id, amount FROM order_refunds WHERE idempotency_key=$1',
    [idempotencyKey]
  );
  if (previous.rowCount) {
    return {
      refundId: previous.rows[0].stripe_refund_id,
      amount: Number(previous.rows[0].amount),
      fullyRefunded: order.payment_status === 'Refunded',
      duplicate: true
    };
  }

  if (order.payment_status !== 'Paid' || !order.stripe_payment_intent_id) {
    return { error: { status: 409, message: 'Only paid Stripe orders can be refunded.' } };
  }

  const amountPence = amount === undefined
    ? Math.round((Number(order.total) - Number(order.refunded_amount || 0)) * 100)
    : Math.round(amount * 100);
  const remainingPence = Math.round((Number(order.total) - Number(order.refunded_amount || 0)) * 100);
  if (amountPence <= 0 || amountPence > remainingPence) {
    return {
      error: {
        status: 400,
        message: 'Refund amount must be greater than zero and no more than the remaining balance.'
      }
    };
  }

  let refund;
  try {
    refund = await getStripe().refunds.create({
      payment_intent: order.stripe_payment_intent_id,
      amount: amountPence,
      ...(reason ? { reason } : {})
    }, { idempotencyKey });
  } catch (error) {
    return {
      error: {
        status: Number.isInteger(error.statusCode)
          ? error.statusCode
          : Number.isInteger(error.status) ? error.status : 400,
        message: error.message || 'Stripe could not create the refund.'
      }
    };
  }

  return inTransaction(async (client) => {
    const locked = await client.query(
      `SELECT id, total, refunded_amount, payment_status, order_status
       FROM orders WHERE id=$1 FOR UPDATE`,
      [order.id]
    );
    const current = locked.rows[0];
    const existing = await client.query(
      'SELECT stripe_refund_id, amount FROM order_refunds WHERE idempotency_key=$1',
      [idempotencyKey]
    );
    if (existing.rowCount) {
      return {
        refundId: existing.rows[0].stripe_refund_id,
        amount: Number(existing.rows[0].amount),
        fullyRefunded: current.payment_status === 'Refunded',
        duplicate: true
      };
    }

    await client.query(
      `INSERT INTO order_refunds (order_id, idempotency_key, stripe_refund_id, amount)
       VALUES ($1,$2,$3,$4)`,
      [order.id, idempotencyKey, refund.id, amountPence / 100]
    );
    const ledger = await client.query(
      'SELECT COALESCE(SUM(amount),0)::numeric AS amount FROM order_refunds WHERE order_id=$1',
      [order.id]
    );
    const totalPence = Math.round(Number(current.total) * 100);
    const refundedPence = Math.max(
      Math.round(Number(current.refunded_amount || 0) * 100),
      Math.round(Number(ledger.rows[0].amount || 0) * 100)
    );
    const fullyRefunded = refundedPence >= totalPence;
    const restoreInventory = fullyRefunded && !['Dispatched', 'Delivered'].includes(current.order_status);
    await client.query(
      `UPDATE orders SET refunded_amount=$2, payment_status=$3,
         order_status=CASE WHEN $3='Refunded' THEN 'Cancelled' ELSE order_status END
       WHERE id=$1`,
      [order.id, refundedPence / 100, fullyRefunded ? 'Refunded' : 'Paid']
    );
    if (restoreInventory) await restoreOrderReservation(client, order.id);
    return { refundId: refund.id, amount: amountPence / 100, fullyRefunded, duplicate: false };
  });
}
