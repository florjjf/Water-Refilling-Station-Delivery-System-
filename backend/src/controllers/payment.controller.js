const paymentService = require('../services/payment.service');
const { getSupabase } = require('../config/db');
const { ROLES } = require('../config/constants');

async function createPayment(req, res, next) {
  try {
    const actorId = req.user.id || req.user._id;
    if (req.user.role === ROLES.CUSTOMER) {
      const sb = getSupabase();
      const { data: order } = await sb.from('orders').select('customer_id').eq('order_id', req.body.order_id).maybeSingle();
      if (!order || String(order.customer_id) !== String(req.user.customer_id)) {
        return res.status(403).json({ success: false, message: 'You can only pay for your own orders.', data: null });
      }
    }
    const payment = await paymentService.createPayment({ ...req.body }, actorId);
    return res.status(201).json({
      success: true,
      message: 'Payment recorded successfully.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
}

async function listPayments(req, res, next) {
  try {
    const query = { ...req.query };
    if (req.user.role === ROLES.CUSTOMER) {
      query.customerId = req.user.customer_id;
    }
    const result = await paymentService.listPayments(query);
    return res.status(200).json({
      success: true,
      message: 'Payments retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getPayment(req, res, next) {
  try {
    const payment = await paymentService.getPayment(req.params.id);
    if (req.user.role === ROLES.CUSTOMER && String(payment.orders?.customer_id) !== String(req.user.customer_id)) {
      return res.status(403).json({ success: false, message: 'Access denied.', data: null });
    }
    return res.status(200).json({
      success: true,
      message: 'Payment retrieved successfully.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
}

async function getPaymentStats(req, res, next) {
  try {
    const stats = await paymentService.getPaymentStats();
    return res.status(200).json({
      success: true,
      message: 'Payment statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPayment,
  listPayments,
  getPayment,
  getPaymentStats,
};
