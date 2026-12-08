const { Payment } = require('../models');
const { getSupabase } = require('../config/db');

async function createPayment(data) {
  const amountCents = Math.round(Number(data.amount_paid) * 100);
  if (!data.order_id || !Number.isFinite(amountCents) || amountCents <= 0) {
    const err = new Error('A valid order and payment amount are required.');
    err.statusCode = 400;
    throw err;
  }

  const sb = getSupabase();
  const { data: order, error: orderError } = await sb
    .from('orders')
    .select('order_id, total_amount, amount_paid')
    .eq('order_id', data.order_id)
    .single();
  if (orderError) throw orderError;

  const totalCents = Math.round(Number(order.total_amount || 0) * 100);
  const previouslyPaidCents = Math.round(Number(order.amount_paid || 0) * 100);
  const nextPaidCents = previouslyPaidCents + amountCents;
  if (nextPaidCents > totalCents) {
    const err = new Error('Payment amount exceeds the order balance.');
    err.statusCode = 400;
    throw err;
  }

  const orderPaymentStatus = nextPaidCents === totalCents ? 'Paid' : 'Partial';
  const paymentData = {
    ...data,
    amount_paid: amountCents / 100,
    payment_status: 'Paid',
  };
  const { data: payment, error: paymentError } = await sb
    .from('payments')
    .insert(paymentData)
    .select()
    .single();
  if (paymentError) throw paymentError;

  const { error: updateError } = await sb
    .from('orders')
    .update({ amount_paid: nextPaidCents / 100, payment_status: orderPaymentStatus })
    .eq('order_id', data.order_id);
  if (updateError) {
    const { error: rollbackError } = await sb.from('payments').delete().eq('payment_id', payment.payment_id);
    if (rollbackError) {
      const err = new Error('The order balance could not be updated and the payment record could not be rolled back. Contact an administrator before retrying.');
      err.statusCode = 500;
      err.cause = updateError;
      err.rollbackError = rollbackError;
      throw err;
    }
    throw updateError;
  }

  return payment;
}

async function listPayments({ page = 1, limit = 10, search }) {
  return Payment.list({ page, limit, search });
}

async function getPayment(paymentId) {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    const err = new Error('Payment not found.');
    err.statusCode = 404;
    throw err;
  }
  return payment;
}

async function getPaymentStats() {
  return Payment.getStats();
}

module.exports = { createPayment, listPayments, getPayment, getPaymentStats };
