const { Setting } = require('../models');
const { getSupabase } = require('../config/db');

const TABLE = 'settings';

async function getAllSettings() {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').order('key', { ascending: true });
  if (error) throw error;
  return data || [];
}

async function getSetting(key) {
  const sb = getSupabase();
  const { data, error } = await sb.from(TABLE).select('*').eq('key', key).single();
  if (error) throw error;
  return data;
}

async function updateSetting(key, value, data) {
  const sb = getSupabase();
  const { data: result, error } = await sb.from(TABLE).upsert({ key, value, ...data }, { onConflict: 'key' }).select().single();
  if (error) throw error;
  return result;
}

async function deleteSetting(key) {
  const sb = getSupabase();
  const { error } = await sb.from(TABLE).delete().eq('key', key);
  if (error) throw error;
}

module.exports = { getAllSettings, getSetting, updateSetting, deleteSetting };
