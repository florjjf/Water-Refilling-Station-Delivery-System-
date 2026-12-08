const { getSupabase } = require('../config/db');

const TABLE = 'routers';

async function list({ page = 1, limit = 10, search }) {
  const sb = getSupabase();
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  let q = sb.from(TABLE).select('*', { count: 'exact' });

  if (search) {
    q = q.ilike('route_name', `%${search}%`);
  }

  const { data, error, count } = await q.order('route_id', { ascending: true }).range(offset, offset + safeLimit - 1);
  if (error) throw error;
  return { routes: data || [], pagination: { total: count || 0, page: safePage, limit: safeLimit, total_pages: Math.ceil((count || 0) / safeLimit) || 1 } };
}

async function findById(id) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').eq('route_id', id).single();
  if (error) throw error;
  return data;
}

async function create(data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).insert(data).select().single();
  if (error) throw error;
  return result;
}

async function updateById(id, data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).update(data).eq('route_id', id).select().single();
  if (error) throw error;
  return result;
}

async function deleteById(id) {
  const sb = getSupabase();
  const { error } = await sb.from(TABLE).delete().eq('route_id', id);
  if (error) throw error;
}

module.exports = { TABLE, list, findById, create, updateById, deleteById };
