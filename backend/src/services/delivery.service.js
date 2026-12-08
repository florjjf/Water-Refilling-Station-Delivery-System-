const { Delivery } = require('../models');
const { getSupabase } = require('../config/db');

async function syncOrderStatus(orderId, deliveryStatus) {
  if (!orderId || !deliveryStatus) return;
  const orderStatusMap = {
    Pending: 'Pending',
    Assigned: 'Assigned',
    'Out for delivery': 'Out for delivery',
    Delivered: 'Delivered',
    Cancelled: 'Cancelled',
  };
  const nextOrderStatus = orderStatusMap[deliveryStatus];
  if (!nextOrderStatus) return;

  try {
    const sb = getSupabase();
    await sb.from('orders').update({ order_status: nextOrderStatus }).eq('order_id', orderId);
  } catch (err) {
    console.warn('[DeliveryService] Order status sync skipped:', err.message);
  }
}

async function createDelivery(data) {
  return Delivery.create(data);
}

async function listDeliveries({ page = 1, limit = 10, status, search, riderId }) {
  return Delivery.list({ page, limit, status, search, riderId });
}

async function getDelivery(deliveryId) {
  const delivery = await Delivery.findById(deliveryId);
  if (!delivery) {
    const err = new Error('Delivery not found.');
    err.statusCode = 404;
    throw err;
  }
  return delivery;
}

async function assertRiderIsActive(riderId) {
  if (!riderId) return;
  const sb = getSupabase();
  const { data: rider, error } = await sb
    .from('riders')
    .select('rider_id, name, is_active')
    .eq('rider_id', riderId)
    .maybeSingle();
  if (error) throw error;
  if (!rider) {
    const err = new Error('Selected rider does not exist.');
    err.statusCode = 404;
    throw err;
  }
  if (rider.is_active === false) {
    const err = new Error(`Rider ${rider.name} is currently Inactive. Please select an Active rider.`);
    err.statusCode = 400;
    throw err;
  }
}

async function updateDelivery(deliveryId, data) {
  const payload = { ...data };
  if (payload.rider_id) {
    await assertRiderIsActive(payload.rider_id);
  }
  if (payload.rider_id && payload.delivery_status === 'Pending') {
    payload.delivery_status = 'Assigned';
  }
  const delivery = await Delivery.updateById(deliveryId, payload);
  if (!delivery) {
    const err = new Error('Delivery not found.');
    err.statusCode = 404;
    throw err;
  }
  await syncOrderStatus(delivery.order_id, delivery.delivery_status);
  return delivery;
}

async function assignRider(deliveryId, riderId) {
  if (riderId) {
    await assertRiderIsActive(riderId);
  }
  const sb = getSupabase();
  const { data: delivery, error } = await sb
    .from('deliveries')
    .update({ rider_id: riderId || null, delivery_status: riderId ? 'Assigned' : 'Pending' })
    .eq('delivery_id', deliveryId)
    .select('*, orders(*, customers(*)), riders(*)')
    .single();
  if (error) throw error;
  await syncOrderStatus(delivery.order_id, delivery.delivery_status);
  return delivery;
}

async function getDeliveryStats() {
  return Delivery.getStats();
}

module.exports = { createDelivery, listDeliveries, getDelivery, updateDelivery, assignRider, getDeliveryStats };
