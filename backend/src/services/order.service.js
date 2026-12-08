const { Order, Delivery } = require('../models');
const { getSupabase } = require('../config/db');

async function createOrder(data) {
  const order = await Order.create(data);

  // Automatically create a Pending delivery so staff/riders see new orders immediately
  try {
    await Delivery.create({
      order_id: order.order_id,
      delivery_status: 'Pending',
      delivery_date: order.order_date || new Date().toISOString(),
      created_by: data.created_by || null,
    });
  } catch (err) {
    console.warn('[OrderService] Auto-delivery creation skipped:', err.message);
  }

  // Decrement gallon stock if gallon_id and quantity are known
  if (order.gallon_id && order.quantity) {
    try {
      const sb = getSupabase();
      const { data: gallon } = await sb
        .from('gallons')
        .select('stock_quantity')
        .eq('gallon_id', order.gallon_id)
        .maybeSingle();
      if (gallon) {
        const nextStock = Math.max(0, Number(gallon.stock_quantity || 0) - Number(order.quantity || 0));
        await sb.from('gallons').update({ stock_quantity: nextStock }).eq('gallon_id', order.gallon_id);
      }
    } catch (err) {
      console.warn('[OrderService] Stock decrement skipped:', err.message);
    }
  }

  return order;
}

async function listOrders({ page = 1, limit = 10, status, search, customerId }) {
  return Order.list({ page, limit, status, search, customerId });
}

async function getOrder(orderId) {
  const order = await Order.findById(orderId);
  if (!order) {
    const err = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }
  return order;
}

async function updateOrder(orderId, data) {
  const order = await Order.updateById(orderId, data);
  if (!order) {
    const err = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }
  return order;
}

async function cancelOrder(orderId) {
  const sb = getSupabase();
  const { data: order, error } = await sb
    .from('orders')
    .update({ order_status: 'Cancelled' })
    .eq('order_id', orderId)
    .select('*, customers(*)')
    .single();
  if (error) throw error;

  await sb
    .from('deliveries')
    .update({ delivery_status: 'Cancelled' })
    .eq('order_id', orderId)
    .in('delivery_status', ['Pending', 'Assigned']);

  return order;
}

async function getOrderStats() {
  return Order.getStats();
}

function extractQrToken(raw) {
  const str = String(raw || '').trim();
  if (!str) return '';
  if (str.includes('/rider/scan/')) {
    return str.split('/rider/scan/').pop().split(/[?#]/)[0].trim();
  }
  return str;
}

async function getOrderByQr(qrToken, user) {
  const token = extractQrToken(qrToken);
  const order = await Order.findByQrToken(token);
  if (!order) {
    const err = new Error('No order matches this QR verification code.');
    err.statusCode = 404;
    throw err;
  }

  const sb = getSupabase();
  const { data: delivery } = await sb
    .from('deliveries')
    .select('*, riders(*)')
    .eq('order_id', order.order_id)
    .order('delivery_id', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (user.role === 'rider') {
    if (!user.rider_id || !delivery || String(delivery.rider_id) !== String(user.rider_id)) {
      const err = new Error('Access denied: you are not assigned to this order.');
      err.statusCode = 403;
      throw err;
    }
  }

  return {
    order,
    delivery: delivery || null,
    isFinalized: ['Delivered', 'Cancelled'].includes(order.order_status),
  };
}

async function verifyOrderQr(qrToken, { action, notes, user } = {}) {
  const token = extractQrToken(qrToken);
  const order = await Order.findByQrToken(token);
  if (!order) {
    const err = new Error('No order matches this QR verification code.');
    err.statusCode = 404;
    throw err;
  }

  const sb = getSupabase();
  const { data: delivery } = await sb
    .from('deliveries')
    .select('*, riders(*)')
    .eq('order_id', order.order_id)
    .order('delivery_id', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!user || user.role !== 'rider') {
    const err = new Error('Only the assigned delivery rider can complete or cancel an order via QR scan.');
    err.statusCode = 403;
    throw err;
  }

  if (!user.rider_id || !delivery || String(delivery.rider_id) !== String(user.rider_id)) {
    const err = new Error('Access denied: this order is not assigned to your rider profile.');
    err.statusCode = 403;
    throw err;
  }

  if (['Delivered', 'Cancelled'].includes(order.order_status)) {
    const err = new Error(`Order #${order.order_number} is already ${order.order_status} and cannot be changed again.`);
    err.statusCode = 409;
    throw err;
  }

  const nextAction = action === 'Cancelled' ? 'Cancelled' : 'Delivered';
  const now = new Date().toISOString();
  const baseUpdate = {
    order_status: nextAction,
    qr_verified_at: now,
  };
  if (notes) {
    baseUpdate.notes = order.notes ? `${order.notes} | Rider QR (${nextAction}): ${notes}` : `Rider QR (${nextAction}): ${notes}`;
  }

  let saved;
  const { data: withRider, error: fullErr } = await sb
    .from('orders')
    .update({
      ...baseUpdate,
      qr_verified_by_rider_id: user.rider_id,
      qr_action: nextAction,
    })
    .eq('order_id', order.order_id)
    .select('*, customers(*)')
    .single();

  if (fullErr) {
    // Fallback if optional audit columns haven't been migrated yet
    const { data: fallbackSaved, error: fallbackErr } = await sb
      .from('orders')
      .update(baseUpdate)
      .eq('order_id', order.order_id)
      .select('*, customers(*)')
      .single();
    if (fallbackErr) throw fallbackErr;
    saved = fallbackSaved;
  } else {
    saved = withRider;
  }

  await sb
    .from('deliveries')
    .update({ delivery_status: nextAction })
    .eq('order_id', order.order_id);

  return {
    verified: true,
    deliveryConfirmed: nextAction === 'Delivered',
    action: nextAction,
    verifiedAt: now,
    verifiedByRiderId: user.rider_id,
    verifiedByRiderName: user.full_name || delivery?.riders?.name || 'Rider',
    order: saved,
  };
}

module.exports = { createOrder, listOrders, getOrder, updateOrder, cancelOrder, getOrderByQr, verifyOrderQr, getOrderStats };
