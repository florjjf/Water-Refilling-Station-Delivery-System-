const crypto = require('crypto');
const { getSupabase } = require('../config/db');

const TABLE = 'orders';

async function list({ page = 1, limit = 10, status, search, customerId }) {
  const sb = getSupabase();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  let q = sb
    .from(TABLE)
    .select(
      '*, customers(*), deliveries(*, riders(*)), payments(*)',
      { count: 'exact' }
    );

  if (status) q = q.eq('order_status', status);
  if (search) q = q.ilike('order_number', `%${search}%`);
  if (customerId) q = q.eq('customer_id', customerId);

  const { data, error, count } = await q
    .order('order_date', { ascending: false })
    .order('order_id', { ascending: false })
    .range(offset, offset + safeLimit - 1);
  if (error) throw error;
  return { orders: data || [], pagination: { total: count || 0, page: safePage, limit: safeLimit, total_pages: Math.ceil((count || 0) / safeLimit) || 1 } };
}

async function findById(id) {
  const sb = getSupabase();
  const { data, error } = await sb
    .from(TABLE)
    .select('*, customers(*), deliveries(*, riders(*)), payments(*)')
    .eq('order_id', id)
    .single();
  if (error) throw error;
  return data;
}

async function sanitizeOrderPayload(data) {
  const sb = getSupabase();
  const payload = { ...data };

  if (Array.isArray(payload.items) && payload.items.length > 0) {
    const items = payload.items;
    if (payload.quantity === undefined) {
      payload.quantity = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
    }
    if (payload.total_amount === undefined) {
      payload.total_amount = items.reduce(
        (s, i) => s + (Number(i.unit_price) || 0) * (Number(i.quantity) || 0),
        0
      );
    }
    if (!payload.gallon_id && items[0]?.gallon_type) {
      const { data: gallon } = await sb
        .from('gallons')
        .select('gallon_id')
        .ilike('gallon_type', items[0].gallon_type)
        .limit(1)
        .maybeSingle();
      if (gallon) payload.gallon_id = gallon.gallon_id;
    }
    delete payload.items;
  }

  if (payload.status !== undefined && payload.order_status === undefined) {
    payload.order_status = payload.status;
  }
  delete payload.status;

  if (!payload.order_number) {
    payload.order_number = `ORD-${Date.now().toString().slice(-6)}`;
  }
  if (!payload.qr_token) {
    payload.qr_token = `AGV-${payload.order_number}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
  }
  if (!payload.order_status) {
    payload.order_status = 'Pending';
  }
  // Always record the authoritative server timestamp on creation
  payload.order_date = new Date().toISOString();
  delete payload.created_at;

  return payload;
}

async function create(data) {
  const sb = getSupabase();
  const payload = await sanitizeOrderPayload(data);
  const { data: result, error } = await sb.from(TABLE).insert(payload).select('*, customers(*)').single();
  if (error) throw error;
  return result;
}

async function updateById(id, data) {
  const sb = getSupabase();
  const payload = { ...data };
  if (payload.status !== undefined && payload.order_status === undefined) {
    payload.order_status = payload.status;
  }
  delete payload.status;
  delete payload.items;
  const { data: result, error } = await sb.from(TABLE).update(payload).eq('order_id', id).select('*, customers(*)').single();
  if (error) throw error;
  return result;
}

async function getStats() {
  const sb = getSupabase();
  const [totalRes, pendingRes, deliveredRes] = await Promise.all([
    sb.from(TABLE).select('*', { head: true, count: 'exact' }),
    sb.from(TABLE).select('*', { head: true, count: 'exact' }).eq('order_status', 'Pending'),
    sb.from(TABLE).select('*', { head: true, count: 'exact' }).eq('order_status', 'Delivered'),
  ]);

  return {
    total: totalRes.count || 0,
    pending: pendingRes.count || 0,
    delivered: deliveredRes.count || 0,
  };
}

async function findByQrToken(qrToken) {
  const sb = getSupabase();
  const clean = String(qrToken || '').trim();
  if (!clean) return null;

  const { data, error } = await sb
    .from(TABLE)
    .select('*, customers(*)')
    .eq('qr_token', clean)
    .maybeSingle();
  if (error) throw error;
  return data;
}

module.exports = { TABLE, list, findById, findByQrToken, create, updateById, getStats };
