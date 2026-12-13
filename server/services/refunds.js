import { inTransaction, query } from '../db.js';
import { restoreOrderReservation } from './orders.js';
import { getStripe } from './stripe.js';

export function buildRefundIdempotencyKey(orderRef, requestId) {
  return `refund-${orderRef}-${requestId}`;
}

export function isValidRefundRequestId(requestId) {
  return typeof requestId === 'string' && requestId.trim().length >= 16
    && requestId.trim().length <= 100 && /^[a-zA-Z0-9_-]+$/.test(requestId.trim());
}

export function createRefundProcessor({ getOrder, reserve, createStripeRefund, markSucceeded, releaseReservation }) {
  return async function processRefund(orderRef, { amount, reason, requestId } = {}) {
    if (!isValidRefundRequestId(requestId)) {
      return { error: { status: 400, message: 'A valid refund requestId is required.' } };
    }
    const order = await getOrder(orderRef);
    if (!order) return { error: { status: 404, message: 'Order not found.' } };
    if (order.payment_status !== 'Paid' || !order.stripe_payment_intent_id) {
      return { error: { status: 409, message: 'Only paid Stripe orders can be refunded.' } };
    }

    const idempotencyKey = buildRefundIdempotencyKey(order.order_ref, requestId.trim());
    const amountPence = amount === undefined ? undefined : Math.round(amount * 100);
    const reservation = await reserve(order, idempotencyKey, amountPence);
    if (reservation.error) return { error: reservation.error };
    if (reservation.duplicate) {
      return {
        refundId: reservation.refundId,
        amount: Number(reservation.amount),
        fullyRefunded: reservation.fullyRefunded,
        duplicate: true,
        pending: reservation.pending
      };
    }

    let refund;
    try {
      refund = await createStripeRefund(order, reservation.amountPence, reason, idempotencyKey);
    } catch (error) {
      await releaseReservation(order, idempotencyKey);
      return {
        error: {
          status: Number.isInteger(error.statusCode)
            ? error.statusCode
            : Number.isInteger(error.status) ? error.status : 400,
          message: error.message || 'Stripe could not create the refund.'
        }
      };
    }
    return markSucceeded(order, idempotencyKey, refund, reservation.amountPence);
  };
}

const processor = createRefundProcessor({
  getOrder: async (orderRef) => {
    const result = await query(
      `SELECT id, order_ref, total, refunded_amount, stripe_payment_intent_id, payment_status, order_status
       FROM orders WHERE LOWER(order_ref)=LOWER($1) LIMIT 1`,
      [orderRef]
    );
    return result.rows[0] || null;
  },
  reserve: (order, idempotencyKey, requestedPence) => inTransaction(async (client) => {
    const locked = await client.query(
      `SELECT id,total,refunded_amount,stripe_payment_intent_id,payment_status,order_status
       FROM orders WHERE id=$1 FOR UPDATE`,
      [order.id]
    );
    const current = locked.rows[0];
    const existing = await client.query(
      'SELECT stripe_refund_id,amount,status FROM order_refunds WHERE idempotency_key=$1',
      [idempotencyKey]
    );
    if (existing.rowCount) {
      return {
        duplicate: true,
        refundId: existing.rows[0].stripe_refund_id,
        amount: existing.rows[0].amount,
        pending: existing.rows[0].status === 'pending',
        fullyRefunded: current.payment_status === 'Refunded'
      };
    }

    const ledger = await client.query(
      `SELECT COALESCE(SUM(amount) FILTER (WHERE status='succeeded'),0)::numeric AS succeeded,
              COALESCE(SUM(amount) FILTER (WHERE status='pending'),0)::numeric AS pending
       FROM order_refunds WHERE order_id=$1`,
      [order.id]
    );
    const succeededPence = Math.max(
      Math.round(Number(current.refunded_amount || 0) * 100),
      Math.round(Number(ledger.rows[0].succeeded || 0) * 100)
    );
    const pendingPence = Math.round(Number(ledger.rows[0].pending || 0) * 100);
    const remainingPence = Math.round(Number(current.total) * 100) - succeededPence - pendingPence;
    const amountPence = requestedPence === undefined ? remainingPence : requestedPence;
    if (amountPence <= 0 || amountPence > remainingPence) {
      return { error: { status: 400, message: 'Refund amount must be greater than zero and no more than the remaining balance.' } };
    }
    await client.query(
      `INSERT INTO order_refunds (order_id,idempotency_key,stripe_refund_id,amount,status)
       VALUES ($1,$2,NULL,$3,'pending')`,
      [order.id, idempotencyKey, amountPence / 100]
    );
    return { amountPence };
  }),
  createStripeRefund: (order, amountPence, reason, idempotencyKey) => getStripe().refunds.create({
    payment_intent: order.stripe_payment_intent_id,
    amount: amountPence,
    ...(reason ? { reason } : {})
  }, { idempotencyKey }),
  releaseReservation: (order, idempotencyKey) => query(
    `DELETE FROM order_refunds WHERE order_id=$1 AND idempotency_key=$2 AND status='pending'`,
    [order.id, idempotencyKey]
  ),
  markSucceeded: (order, idempotencyKey, refund, amountPence) => inTransaction(async (client) => {
    const locked = await client.query(
      'SELECT id,total,refunded_amount,payment_status,order_status FROM orders WHERE id=$1 FOR UPDATE',
      [order.id]
    );
    const current = locked.rows[0];
    await client.query(
      `UPDATE order_refunds SET stripe_refund_id=$3,status='succeeded'
       WHERE order_id=$1 AND idempotency_key=$2 AND status='pending'`,
      [order.id, idempotencyKey, refund.id]
    );
    const ledger = await client.query(
      `SELECT COALESCE(SUM(amount),0)::numeric AS amount
       FROM order_refunds WHERE order_id=$1 AND status='succeeded'`,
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
      `UPDATE orders SET refunded_amount=$2,payment_status=$3,
         order_status=CASE WHEN $3='Refunded' THEN 'Cancelled' ELSE order_status END WHERE id=$1`,
      [order.id, refundedPence / 100, fullyRefunded ? 'Refunded' : 'Paid']
    );
    if (restoreInventory) await restoreOrderReservation(client, order.id);
    return { refundId: refund.id, amount: amountPence / 100, fullyRefunded, duplicate: false };
  })
});

export async function issueOrderRefund(orderRef, body) {
  return processor(orderRef, body);
}
