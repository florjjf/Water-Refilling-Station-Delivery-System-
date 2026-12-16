const { getSupabase } = require('../config/db');

const TABLE = 'payments';

async function list({ page = 1, limit = 10, search, customerId = null }) {
  const sb = getSupabase();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  let q = sb.from(TABLE).select('*, orders!inner(*, customers(customer_id, name, contact_number, address))', { count: 'exact' });

  if (customerId) {
    q = q.eq('orders.customer_id', customerId);
  }
  if (search) {
    q = q.ilike('payment_status', `%${search}%`);
  }

  const { data, error, count } = await q.order('payment_date', { ascending: false }).range(offset, offset + safeLimit - 1);
  if (error) throw error;
  return { payments: data || [], pagination: { total: count || 0, page: safePage, limit: safeLimit, total_pages: Math.ceil((count || 0) / safeLimit) || 1 } };
}

async function findById(id) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*, orders(*, customers(customer_id, name, contact_number, address))').eq('payment_id', id).single();
  if (error) throw error;
  return data;
}

async function create(data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).insert(data).select().single();
  if (error) throw error;
  return result;
}

async function getStats() {
  const sb = getSupabase();
  const [collectedRes] = await Promise.all([
    sb.from(TABLE).select('amount_paid'),
  ]);

  const totalCollected = collectedRes.data ? collectedRes.data.reduce((s, p) => s + Number(p.amount_paid || 0), 0) : 0;

  return { total_collected: totalCollected };
}

module.exports = { TABLE, list, findById, create, getStats };
