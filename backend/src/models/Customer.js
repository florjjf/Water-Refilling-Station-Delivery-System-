const { getSupabase } = require('../config/db');

const TABLE = 'customers';

async function list({ page = 1, limit = 10, search }) {
  const sb = getSupabase();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  let q = sb.from(TABLE).select('*', { count: 'exact' }).is('deleted_at', null);

  if (search) {
    q = q.ilike('name', `%${search}%`);
  }

  let { data, error, count } = await q.order('customer_id', { ascending: true }).range(offset, offset + safeLimit - 1);
  if (error && (error.code === '42703' || String(error.message || '').includes('deleted_at'))) {
    let fallbackQ = sb.from(TABLE).select('*', { count: 'exact' });
    if (search) fallbackQ = fallbackQ.ilike('name', `%${search}%`);
    ({ data, error, count } = await fallbackQ.order('customer_id', { ascending: true }).range(offset, offset + safeLimit - 1));
  }
  if (error) throw error;
  return { customers: data || [], pagination: { total: count || 0, page: safePage, limit: safeLimit, total_pages: Math.ceil((count || 0) / safeLimit) || 1 } };
}

async function findById(id) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').eq('customer_id', id).single();
  if (error) throw error;
  return data;
}

function sanitizeCustomerPayload(data) {
  const payload = { ...data };
  if (payload.phone !== undefined && payload.contact_number === undefined) {
    payload.contact_number = payload.phone;
  }
  delete payload.phone;
  return payload;
}

async function create(data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).insert(sanitizeCustomerPayload(data)).select().single();
  if (error) throw error;
  return result;
}

async function updateById(id, data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).update(sanitizeCustomerPayload(data)).eq('customer_id', id).select().single();
  if (error) throw error;
  return result;
}

module.exports = { TABLE, list, findById, create, updateById };
