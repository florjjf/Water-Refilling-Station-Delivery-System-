const { getSupabase } = require('../config/db');
const { logAudit } = require('../helpers/auditLogger');

function getPeriodBounds(period = 'weekly') {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const start = new Date(now);
  if (period === 'monthly') {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  } else {
    // Weekly: last 7 days starting Monday (or 6 days back)
    const day = start.getDay();
    const diffToMon = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diffToMon);
    start.setHours(0, 0, 0, 0);
  }
  return {
    period: period === 'monthly' ? 'monthly' : 'weekly',
    periodStart: start.toISOString(),
    periodEnd: end.toISOString(),
    periodStartDate: start.toISOString().slice(0, 10),
    periodEndDate: end.toISOString().slice(0, 10),
  };
}

async function getPerGallonRate() {
  try {
    const sb = getSupabase();
    const { data, error } = await sb.from('settings').select('*').limit(1).maybeSingle();
    if (error) return { rate: 5, defaultPeriod: 'weekly' };
    return {
      rate: Number(data?.per_gallon_rate ?? 5),
      defaultPeriod: data?.payroll_period_default || 'weekly',
    };
  } catch {
    return { rate: 5, defaultPeriod: 'weekly' };
  }
}

async function computeRiderPayroll({ riderId, period = 'weekly' }) {
  const sb = getSupabase();
  const { periodStart, periodEnd, periodStartDate, periodEndDate } = getPeriodBounds(period);
  const { rate } = await getPerGallonRate();

  const { data: deliveries, error } = await sb
    .from('deliveries')
    .select('*, orders(order_id, order_number, quantity, total_amount)')
    .eq('rider_id', riderId)
    .eq('delivery_status', 'Delivered')
    .gte('delivery_date', periodStart)
    .lte('delivery_date', periodEnd)
    .order('delivery_date', { ascending: false });

  if (error) throw error;

  const rows = (deliveries || []).map((d) => {
    const gallons = Number(d.gallons_delivered ?? d.orders?.quantity ?? 0);
    return {
      delivery_id: d.delivery_id,
      delivery_number: d.delivery_number,
      order_number: d.orders?.order_number || null,
      delivery_date: d.delivery_date,
      gallons,
      earnings: Number((gallons * rate).toFixed(2)),
    };
  });

  const totalGallons = rows.reduce((s, r) => s + r.gallons, 0);
  const totalEarnings = Number((totalGallons * rate).toFixed(2));

  return {
    rider_id: riderId,
    period,
    period_start: periodStartDate,
    period_end: periodEndDate,
    rate_per_gallon: rate,
    total_gallons: totalGallons,
    total_deliveries: rows.length,
    total_earnings: totalEarnings,
    deliveries: rows,
  };
}

async function listAllRidersPayroll({ period = 'weekly' }) {
  const sb = getSupabase();
  const { data: riders, error } = await sb.from('riders').select('rider_id, name, contact_number, is_active').order('name', { ascending: true });
  if (error) throw error;

  const { rate } = await getPerGallonRate();
  const bounds = getPeriodBounds(period);

  const summaries = await Promise.all(
    (riders || []).map(async (r) => {
      const calc = await computeRiderPayroll({ riderId: r.rider_id, period });
      return {
        ...r,
        ...calc,
      };
    })
  );

  let verified = [];
  try {
    const vRes = await sb
      .from('payroll_records')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (!vRes.error) verified = vRes.data || [];
  } catch {
    verified = [];
  }

  return {
    period: bounds.period,
    period_start: bounds.periodStartDate,
    period_end: bounds.periodEndDate,
    rate_per_gallon: rate,
    riders: summaries,
    verified_records: verified || [],
  };
}

async function verifyPayrollRecord({ rider_id, period_type, period_start, period_end, gallons_delivered, rate_per_gallon, total_earnings, actorId }) {
  const sb = getSupabase();
  const { data, error } = await sb
    .from('payroll_records')
    .insert({
      rider_id,
      period_type: period_type || 'weekly',
      period_start,
      period_end,
      gallons_delivered: Number(gallons_delivered || 0),
      rate_per_gallon: Number(rate_per_gallon || 5),
      total_earnings: Number(total_earnings || 0),
      status: 'Verified',
      verified_by: actorId,
      verified_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw error;

  await logAudit({
    action: 'PAYROLL_VERIFIED',
    actorId,
    targetId: data.payroll_id,
    details: { rider_id, period_type, total_earnings },
  });
  return data;
}

async function getRiderShift(riderId) {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('rider_shifts')
      .select('*')
      .eq('rider_id', riderId)
      .order('shift_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return { rider_id: riderId, shift_date: today, starting_money: 0, status: 'Not Set' };
    return data || { rider_id: riderId, shift_date: today, starting_money: 0, status: 'Not Set' };
  } catch {
    return { rider_id: riderId, shift_date: today, starting_money: 0, status: 'Not Set' };
  }
}

async function listShifts() {
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('rider_shifts')
      .select('*, riders(rider_id, name, is_active)')
      .order('shift_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

async function setStartingMoney({ rider_id, starting_money, notes = '', actorId = null }) {
  const sb = getSupabase();
  const today = new Date().toISOString().slice(0, 10);
  const amount = Number(starting_money || 0);
  if (!rider_id || !Number.isFinite(amount) || amount < 0) {
    const err = new Error('Valid rider and starting money amount are required.');
    err.statusCode = 400;
    throw err;
  }

  const { data: existing } = await sb
    .from('rider_shifts')
    .select('*')
    .eq('rider_id', rider_id)
    .eq('shift_date', today)
    .maybeSingle();

  let result;
  if (existing) {
    const { data, error } = await sb
      .from('rider_shifts')
      .update({ starting_money: amount, notes, set_by: actorId, updated_at: new Date().toISOString() })
      .eq('shift_id', existing.shift_id)
      .select()
      .single();
    if (error) throw error;
    result = data;
  } else {
    const { data, error } = await sb
      .from('rider_shifts')
      .insert({ rider_id, shift_date: today, starting_money: amount, notes, set_by: actorId, status: 'Open' })
      .select()
      .single();
    if (error) throw error;
    result = data;
  }

  await logAudit({
    action: 'SHIFT_STARTING_MONEY_SET',
    actorId,
    targetId: rider_id,
    details: { shift_date: today, starting_money: amount },
  });
  return result;
}

async function listAuditLogs({ limit = 50 } = {}) {
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(Math.min(200, Number(limit) || 50));
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

module.exports = {
  computeRiderPayroll,
  listAllRidersPayroll,
  verifyPayrollRecord,
  getRiderShift,
  listShifts,
  setStartingMoney,
  listAuditLogs,
};
