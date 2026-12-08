const { createClient } = require('@supabase/supabase-js');
const { config } = require('./index');

let supabase = null;

function initSupabase() {
  if (supabase) return supabase;

  const supabaseUrl = config.supabaseUrl || process.env.SUPABASE_URL;
  const supabaseServiceKey = config.supabaseServiceKey || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('[Supabase] Fatal Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
  }

  supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return supabase;
}

function getSupabase() {
  if (!supabase) initSupabase();
  return supabase;
}

async function connectDB() {
  const sb = initSupabase();
  try {
    const { error } = await sb.from('users').select('id').limit(1);
    if (error) throw error;
    console.log('[Supabase] Connected to Supabase PostgreSQL.');
  } catch (error) {
    console.error(`[Supabase] Connection error: ${error.message}`);
    throw error;
  }
}

async function disconnectDB() {
  supabase = null;
  console.log('[Supabase] Connection closed.');
}

module.exports = { connectDB, disconnectDB, getSupabase, initSupabase };
