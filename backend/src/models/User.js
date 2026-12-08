const { getSupabase } = require('../config/db');

const TABLE = 'users';

async function findById(id) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

async function findByEmail(email) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').eq('email', email).maybeSingle();
  if (error) throw error;
  return data;
}

async function findByRole(role) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').eq('role', role);
  if (error) throw error;
  return data || [];
}

async function findAll() {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

async function countByRole(role) {
  const sb = getSupabase();
  const { count, error } = await sb.from(TABLE).select('*', { head: true, count: 'exact' }).eq('role', role);
  if (error) throw error;
  return count || 0;
}

module.exports = { TABLE, findById, findByEmail, findByRole, findAll, countByRole };
