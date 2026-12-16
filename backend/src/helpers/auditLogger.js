const { getSupabase } = require('../config/db');

async function logAudit({ action, actorId = null, targetId = null, details = {} }) {
  try {
    const sb = getSupabase();
    await sb.from('audit_logs').insert({
      action,
      actor_id: actorId,
      target_id: targetId ? String(targetId) : null,
      details,
    });
  } catch (err) {
    // Non-blocking audit log so primary action still succeeds if audit_logs isn't migrated yet
    console.warn('[Audit] Failed to write audit log:', err.message);
  }
}

module.exports = { logAudit };
