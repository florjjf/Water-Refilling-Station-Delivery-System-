const orderService = require('../services/order.service');
const { ROLES } = require('../config/constants');

async function createOrder(req, res, next) {
  try {
    const payload = {
      ...req.body,
      created_by: req.user.id || req.user._id,
    };
    if (req.user.role === ROLES.CUSTOMER) {
      if (!req.user.customer_id) {
        return res.status(403).json({
          success: false,
          message: 'This customer account is not linked to a customer profile.',
          data: null,
        });
      }
      payload.customer_id = req.user.customer_id;
    }
    const order = await orderService.createOrder(payload);
    return res.status(201).json({
      success: true,
      message: 'Order created successfully.',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

async function listOrders(req, res, next) {
  try {
    const query = { ...req.query };
    if (req.user.role === ROLES.CUSTOMER) {
      if (!req.user.customer_id) {
        return res.status(403).json({
          success: false,
          message: 'This customer account is not linked to a customer profile.',
          data: null,
        });
      }
      query.customerId = req.user.customer_id;
    }
    const result = await orderService.listOrders(query);
    return res.status(200).json({
      success: true,
      message: 'Orders retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getOrder(req, res, next) {
  try {
    const order = await orderService.getOrder(req.params.id);
    if (req.user.role === ROLES.CUSTOMER && (!req.user.customer_id || String(order.customer_id) !== String(req.user.customer_id))) {
      return res.status(403).json({ success: false, message: 'This order does not belong to your customer profile.', data: null });
    }
    return res.status(200).json({
      success: true,
      message: 'Order retrieved successfully.',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

async function updateOrder(req, res, next) {
  try {
    const order = await orderService.updateOrder(req.params.id, req.body, req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Order updated successfully.',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

async function cancelOrder(req, res, next) {
  try {
    const { reason } = req.body;
    const order = await orderService.cancelOrder(req.params.id, reason, req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Order cancelled successfully.',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

async function getOrderStats(req, res, next) {
  try {
    const stats = await orderService.getOrderStats();
    return res.status(200).json({
      success: true,
      message: 'Order statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

async function verifyOrderQr(req, res, next) {
  try {
    const { qr_token, confirm_delivery } = req.body;
    const canConfirm = [ROLES.OWNER, ROLES.STAFF, ROLES.RIDER].includes(req.user.role);
    const result = await orderService.verifyOrderQr(qr_token, {
      confirmDelivery: Boolean(confirm_delivery),
      canConfirm,
    });
    if (req.user.role === ROLES.CUSTOMER && String(result.order.customer_id) !== String(req.user.customer_id)) {
      return res.status(403).json({ success: false, message: 'This QR code belongs to another customer order.', data: null });
    }
    return res.status(200).json({
      success: true,
      message: result.deliveryConfirmed
        ? 'QR verified and delivery marked as Delivered.'
        : 'Order QR code verified.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createOrder,
  listOrders,
  getOrder,
  updateOrder,
  cancelOrder,
  verifyOrderQr,
  getOrderStats,
};
