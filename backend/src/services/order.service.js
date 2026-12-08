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

async function verifyOrderQr(qrToken, { confirmDelivery = false, canConfirm = false } = {}) {
  const order = await Order.findByQrToken(qrToken);
  if (!order) {
    const err = new Error('No order matches this QR verification code.');
    err.statusCode = 404;
    throw err;
  }

  let updatedOrder = order;
  let deliveryConfirmed = false;

  if (confirmDelivery && canConfirm && order.order_status !== 'Cancelled') {
    const sb = getSupabase();
    const now = new Date().toISOString();
    const { data: saved, error: oErr } = await sb
      .from('orders')
      .update({ order_status: 'Delivered', qr_verified_at: now })
      .eq('order_id', order.order_id)
      .select('*, customers(*)')
      .single();
    if (oErr) throw oErr;
    updatedOrder = saved;

    await sb
      .from('deliveries')
      .update({ delivery_status: 'Delivered' })
      .eq('order_id', order.order_id)
      .neq('delivery_status', 'Cancelled');
    deliveryConfirmed = true;
  }

  return {
    verified: true,
    deliveryConfirmed,
    order: updatedOrder,
  };
}

module.exports = { createOrder, listOrders, getOrder, updateOrder, cancelOrder, verifyOrderQr, getOrderStats };
