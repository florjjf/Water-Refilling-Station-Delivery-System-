const { getSupabase } = require('../config/db');

const TABLE = 'deliveries';

async function list({ page = 1, limit = 10, status, search, riderId }) {
  const sb = getSupabase();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  let q = sb.from(TABLE).select('*, orders(*, customers(*)), riders(*)', { count: 'exact' });

  if (status) q = q.eq('delivery_status', status);
  if (search) q = q.ilike('delivery_date', `%${search}%`);
  if (riderId) q = q.eq('rider_id', riderId);

  const { data, error, count } = await q
    .order('created_at', { ascending: false })
    .order('delivery_id', { ascending: false })
    .range(offset, offset + safeLimit - 1);
  if (error) throw error;
  return { deliveries: data || [], pagination: { total: count || 0, page: safePage, limit: safeLimit, total_pages: Math.ceil((count || 0) / safeLimit) || 1 } };
}

async function findById(id) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*, orders(*, customers(*)), riders(*)').eq('delivery_id', id).single();
  if (error) throw error;
  return data;
}

async function create(data) {
  const sb = getSupabase();
  const payload = { ...data };
  if (!payload.delivery_number) {
    payload.delivery_number = `DEL-${Date.now().toString().slice(-6)}`;
  }
  if (!payload.delivery_status) {
    payload.delivery_status = 'Pending';
  }
  if (!payload.delivery_date) {
    payload.delivery_date = new Date().toISOString();
  }
  const { data: result, error } = await sb.from(TABLE).insert(payload).select('*, orders(*, customers(*)), riders(*)').single();
  if (error) throw error;
  return result;
}

async function updateById(id, data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).update(data).eq('delivery_id', id).select('*, orders(*, customers(*)), riders(*)').single();
  if (error) throw error;
  return result;
}

async function getStats() {
  const sb = getSupabase();
  const [totalRes, pendingRes, deliveredRes] = await Promise.all([
    sb.from(TABLE).select('*', { head: true, count: 'exact' }),
    sb.from(TABLE).select('*', { head: true, count: 'exact' }).eq('delivery_status', 'Pending'),
    sb.from(TABLE).select('*', { head: true, count: 'exact' }).eq('delivery_status', 'Delivered'),
  ]);

  return {
    total: totalRes.count || 0,
    pending: pendingRes.count || 0,
    delivered: deliveredRes.count || 0,
  };
}

module.exports = { TABLE, list, findById, create, updateById, getStats };
