const { Deposit } = require('../models');

async function createDeposit(data) {
  return Deposit.create(data);
}

async function listDeposits({ page = 1, limit = 10, status, search }) {
  return Deposit.list({ page, limit, status, search });
}

async function getDeposit(depositId) {
  const deposit = await Deposit.findById(depositId);
  if (!deposit) {
    const err = new Error('Deposit not found.');
    err.statusCode = 404;
    throw err;
  }
  return deposit;
}

async function returnDeposit(depositId, containersReturned) {
  const sb = require('../config/db').getSupabase();
  const { data: deposit, error: dErr } = await sb.from('container_deposits').select('*').eq('deposit_id', depositId).single();
  if (dErr) throw dErr;

  const returnedQty = Number(containersReturned);
  const heldQty = Number(deposit.quantity || 0);
  if (!Number.isInteger(returnedQty) || returnedQty <= 0 || returnedQty > heldQty) {
    const err = new Error('Return quantity must be a positive whole number no greater than the held containers.');
    err.statusCode = 400;
    throw err;
  }

  const refundAmount = Number(deposit.deposit_amount || 0) * (returnedQty / (heldQty || 1));
  const newQty = heldQty - returnedQty;
  const newStatus = newQty === 0 ? 'Refunded' : deposit.deposit_status;
  const { data: result, error: uErr } = await sb.from('container_deposits')
    .update({ quantity: newQty, deposit_amount: Number(deposit.deposit_amount || 0) - refundAmount, deposit_status: newStatus })
    .eq('deposit_id', depositId)
    .select()
    .single();
  if (uErr) throw uErr;

  return { deposit: result, refund_amount: refundAmount, refunded_containers: returnedQty };
}

async function getDepositStats() {
  return Deposit.getStats();
}

module.exports = { createDeposit, listDeposits, getDeposit, returnDeposit, getDepositStats };
