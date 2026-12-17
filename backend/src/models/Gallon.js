const { getSupabase } = require('../config/db');

const TABLE = 'gallons';

async function list({ page = 1, limit = 10, search, store_id = null }) {
  const sb = getSupabase();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  let q = sb.from(TABLE).select('*', { count: 'exact' });

  if (store_id && !String(store_id).startsWith('store-')) {
    q = q.eq('store_id', store_id);
  } else {
    q = q.is('store_id', null);
  }
  if (search) {
    q = q.ilike('gallon_type', `%${search}%`);
  }

  let { data, error, count } = await q.order('gallon_id', { ascending: true }).range(offset, offset + safeLimit - 1);
  if (error && error.code === '42703') {
    let fq = sb.from(TABLE).select('*', { count: 'exact' });
    if (search) fq = fq.ilike('gallon_type', `%${search}%`);
    ({ data, error, count } = await fq.order('gallon_id', { ascending: true }).range(offset, offset + safeLimit - 1));
  }
  if (error) throw error;

  // Deduplicate by gallon_type if multiple seed rows exist without store separation
  const seen = new Set();
  const deduped = (data || []).filter((g) => {
    const key = String(g.gallon_type || '').toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    gallons: deduped,
    pagination: { total: deduped.length, page: safePage, limit: safeLimit, total_pages: Math.ceil(deduped.length / safeLimit) || 1 },
  };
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
