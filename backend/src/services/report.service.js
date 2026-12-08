const { Order, Delivery, Payment } = require('../models');
const { getSupabase } = require('../config/db');

async function getDashboardStats() {
  const sb = getSupabase();
  const [orderStats, deliveryStats, paymentStats, ordersResult, paymentsResult] = await Promise.all([
    Order.getStats(),
    Delivery.getStats(),
    Payment.getStats(),
    sb.from('orders').select('order_id, total_amount'),
    sb.from('payments').select('order_id, amount_paid'),
  ]);
  if (ordersResult.error) throw ordersResult.error;
  if (paymentsResult.error) throw paymentsResult.error;
  const paidByOrder = new Map();
  (paymentsResult.data || []).forEach((payment) => {
    const key = String(payment.order_id);
    paidByOrder.set(key, (paidByOrder.get(key) || 0) + Number(payment.amount_paid || 0));
  });
  const outstandingBalance = (ordersResult.data || []).reduce((total, order) => {
    return total + Math.max(0, Number(order.total_amount || 0) - (paidByOrder.get(String(order.order_id)) || 0));
  }, 0);

  return {
    total_orders: orderStats.total,
    pending_orders: orderStats.pending,
    delivered_orders: orderStats.delivered,
    total_deliveries: deliveryStats.total,
    delivered_deliveries: deliveryStats.delivered,
    total_collected: paymentStats.total_collected,
    outstanding_balance: outstandingBalance,
  };
}

async function getRecentOrders(limit = 5) {
  const result = await Order.list({ page: 1, limit });
  return result.orders;
}

async function getRecentDeliveries(limit = 5) {
  const result = await Delivery.list({ page: 1, limit });
  return result.deliveries;
}

async function getOrdersByDateRange(startDate, endDate) {
  const sb = getSupabase();
  const { data, error } = await sb.from('orders').select('*, customers(*)').gte('order_date', startDate).lte('order_date', endDate).order('order_date', { ascending: false });
  if (error) throw error;
  return data || [];
}

async function getDeliveriesByDateRange(startDate, endDate) {
  const sb = getSupabase();
  const { data, error } = await sb.from('deliveries').select('*, orders(*), riders(*)').gte('delivery_date', startDate).lte('delivery_date', endDate).order('delivery_date', { ascending: false });
  if (error) throw error;
  return data || [];
}

async function getPaymentsByDateRange(startDate, endDate) {
  const sb = getSupabase();
  const { data, error } = await sb.from('payments').select('*, orders(*)').gte('payment_date', startDate).lte('payment_date', endDate).order('payment_date', { ascending: false });
  if (error) throw error;
  return data || [];
}

module.exports = { getDashboardStats, getRecentOrders, getRecentDeliveries, getOrdersByDateRange, getDeliveriesByDateRange, getPaymentsByDateRange };
