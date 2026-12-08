const { getSupabase } = require('../config/db');

const TABLE = 'gallons';

async function list({ page = 1, limit = 10, search }) {
  const sb = getSupabase();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  let q = sb.from(TABLE).select('*', { count: 'exact' });

  if (search) {
    q = q.ilike('gallon_type', `%${search}%`);
  }

  const { data, error, count } = await q.order('gallon_id', { ascending: true }).range(offset, offset + safeLimit - 1);
  if (error) throw error;
  return { gallons: data || [], pagination: { total: count || 0, page: safePage, limit: safeLimit, total_pages: Math.ceil((count || 0) / safeLimit) || 1 } };
}

async function findById(id) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').eq('gallon_id', id).single();
  if (error) throw error;
  return data;
}

function sanitizeGallonPayload(data) {
  const payload = { ...data };
  if (payload.price_per_gallon !== undefined && payload.price === undefined) {
    payload.price = payload.price_per_gallon;
  }
  if (payload.stock !== undefined && payload.stock_quantity === undefined) {
    payload.stock_quantity = payload.stock;
  }
  delete payload.price_per_gallon;
  delete payload.stock;
  return payload;
}

async function create(data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).insert(sanitizeGallonPayload(data)).select().single();
  if (error) throw error;
  return result;
}

async function updateById(id, data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).update(sanitizeGallonPayload(data)).eq('gallon_id', id).select().single();
  if (error) throw error;
  return result;
}

async function getStats() {
  const sb = getSupabase();
  const [totalRes, stockRes] = await Promise.all([
    sb.from(TABLE).select('*', { head: true, count: 'exact' }),
    sb.from(TABLE).select('stock_quantity'),
  ]);

  const totalStock = stockRes.data ? stockRes.data.reduce((s, p) => s + (p.stock_quantity || 0), 0) : 0;

  return { total_products: totalRes.count || 0, total_stock: totalStock };
}

module.exports = { TABLE, list, findById, create, updateById, getStats };
