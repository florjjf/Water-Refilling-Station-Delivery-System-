const { getSupabase } = require('../config/db');

const TABLE = 'container_deposits';

async function list({ page = 1, limit = 10, status, search }) {
  const sb = getSupabase();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  let q = sb.from(TABLE).select('*, customers(*)', { count: 'exact' });

  if (status) q = q.eq('deposit_status', status);
  if (search) {
    q = q.ilike('deposit_status', `%${search}%`);
  }

  const { data, error, count } = await q.order('created_at', { ascending: false }).range(offset, offset + safeLimit - 1);
  if (error) throw error;
  return { deposits: data || [], pagination: { total: count || 0, page: safePage, limit: safeLimit, total_pages: Math.ceil((count || 0) / safeLimit) || 1 } };
}

async function findById(id) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*, customers(*)').eq('deposit_id', id).single();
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
  const [heldRes, totalRes] = await Promise.all([
    sb.from(TABLE).select('*', { head: true, count: 'exact' }).eq('deposit_status', 'Held'),
    sb.from(TABLE).select('quantity'),
  ]);

  const totalContainers = totalRes.data ? totalRes.data.reduce((s, d) => s + (d.quantity || 0), 0) : 0;

  return { held_count: heldRes.count || 0, total_containers: totalContainers };
}

module.exports = { TABLE, list, findById, create, getStats };
