const { Payment } = require('../models');
const { getSupabase } = require('../config/db');
const { logAudit } = require('../helpers/auditLogger');

function generateReceiptNumber() {
  return `RCP-${Math.floor(100000 + Math.random() * 900000)}`;
}

async function createPayment(data, actorId = null) {
  const rawTendered = data.tendered_amount !== undefined ? data.tendered_amount : data.amount_paid;
  const tenderedCents = Math.round(Number(rawTendered) * 100);
  if (!data.order_id || !Number.isFinite(tenderedCents) || tenderedCents <= 0) {
    const err = new Error('A valid order and payment amount are required.');
    err.statusCode = 400;
    throw err;
  }

  const sb = getSupabase();
  const { data: order, error: orderError } = await sb
    .from('orders')
    .select('*')
    .eq('order_id', data.order_id)
    .single();
  if (orderError) throw orderError;

  const totalCents = Math.round(Number(order.total_amount || 0) * 100);
  const previouslyPaidCents = Math.round(Number(order.amount_paid || 0) * 100);
  const remainingCents = Math.max(0, totalCents - previouslyPaidCents);
  if (remainingCents <= 0) {
    const err = new Error('This order is already fully paid.');
    err.statusCode = 400;
    throw err;
  }

  const allowCredit = Boolean(data.allow_credit || order.credit_approved);
  let appliedCents = tenderedCents;
  let changeCents = 0;

  if (tenderedCents >= remainingCents) {
    appliedCents = remainingCents;
    changeCents = tenderedCents - remainingCents;
  } else if (!allowCredit) {
    const err = new Error(
      `Partial/credit payment requires approval. Remaining balance is ${(remainingCents / 100).toFixed(2)}. Enable "Allow Balance / Credit" to record a partial payment.`
    );
    err.statusCode = 400;
    throw err;
  }

  const nextPaidCents = previouslyPaidCents + appliedCents;
  const orderPaymentStatus = nextPaidCents >= totalCents ? 'Paid' : 'Partial';
  const receiptNumber = data.receipt_number || generateReceiptNumber();

  const paymentData = {
    order_id: data.order_id,
    amount_paid: appliedCents / 100,
    tendered_amount: tenderedCents / 100,
    change_amount: changeCents / 100,
    payment_method: data.payment_method || 'Cash',
    receipt_number: receiptNumber,
    recorded_by: actorId,
    payment_status: 'Paid',
    payment_date: new Date().toISOString(),
  };

  let { data: payment, error: paymentError } = await sb
    .from('payments')
    .insert(paymentData)
    .select()
    .single();
  if (paymentError && paymentError.code === '42703') {
    ({ data: payment, error: paymentError } = await sb
      .from('payments')
      .insert({
        order_id: data.order_id,
        amount_paid: appliedCents / 100,
        payment_status: 'Paid',
        payment_date: paymentData.payment_date,
      })
      .select()
      .single());
  }
  if (paymentError) throw paymentError;

  let { error: updateError } = await sb
    .from('orders')
    .update({
      amount_paid: nextPaidCents / 100,
      payment_status: orderPaymentStatus,
      credit_approved: allowCredit || order.credit_approved,
    })
    .eq('order_id', data.order_id);
  if (updateError && updateError.code === '42703') {
    ({ error: updateError } = await sb
      .from('orders')
      .update({ amount_paid: nextPaidCents / 100, payment_status: orderPaymentStatus })
      .eq('order_id', data.order_id));
  }
  if (updateError) {
    await sb.from('payments').delete().eq('payment_id', payment.payment_id);
    throw updateError;
  }

  await logAudit({
    action: 'PAYMENT_RECORDED',
    actorId,
    targetId: payment.payment_id,
    details: {
      order_id: data.order_id,
      receipt_number: receiptNumber,
      method: paymentData.payment_method,
      tendered: paymentData.tendered_amount,
      applied: paymentData.amount_paid,
      change: paymentData.change_amount,
    },
  });

  return payment;
}

async function listPayments({ page = 1, limit = 10, search, customerId = null }) {
  return Payment.list({ page, limit, search, customerId });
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
