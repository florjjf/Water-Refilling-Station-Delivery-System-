const deliveryService = require('../services/delivery.service');
const { ROLES } = require('../config/constants');

function getLinkedRiderId(user) {
  return user.rider_id || user.riderId || null;
}

function isAssignedToRider(delivery, riderId) {
  const assignedId = delivery.rider_id && typeof delivery.rider_id === 'object'
    ? delivery.rider_id.rider_id || delivery.rider_id.id
    : delivery.rider_id;
  return riderId != null && String(assignedId) === String(riderId);
}

async function createDelivery(req, res, next) {
  try {
    const delivery = await deliveryService.createDelivery({
      ...req.body,
      created_by: req.user.id || req.user._id,
    });
    return res.status(201).json({
      success: true,
      message: 'Delivery created successfully.',
      data: delivery,
    });
  } catch (error) {
    next(error);
  }
}

async function listDeliveries(req, res, next) {
  try {
    const query = { ...req.query };
    if (req.user.role === ROLES.RIDER) {
      const riderId = getLinkedRiderId(req.user);
      if (!riderId) {
        return res.status(403).json({
          success: false,
          message: 'This rider account is not linked to a rider profile.',
          data: null,
        });
      }
      query.riderId = riderId;
    }
    const result = await deliveryService.listDeliveries(query);
    return res.status(200).json({
      success: true,
      message: 'Deliveries retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getDelivery(req, res, next) {
  try {
    const delivery = await deliveryService.getDelivery(req.params.id);
    if (req.user.role === ROLES.RIDER && !isAssignedToRider(delivery, getLinkedRiderId(req.user))) {
      return res.status(403).json({ success: false, message: 'This delivery is not assigned to your rider profile.', data: null });
    }
    return res.status(200).json({
      success: true,
      message: 'Delivery retrieved successfully.',
      data: delivery,
    });
  } catch (error) {
    next(error);
  }
}

async function updateDeliveryStatus(req, res, next) {
  try {
    const riderId = getLinkedRiderId(req.user);
    const delivery = await deliveryService.getDelivery(req.params.id);
    if (!isAssignedToRider(delivery, riderId)) {
      return res.status(403).json({ success: false, message: 'This delivery is not assigned to your rider profile.', data: null });
    }
    const status = req.body.status;
    if (!['Out for delivery', 'Delivered'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Riders can only set a delivery to Out for delivery or Delivered.', data: null });
    }
    const updated = await deliveryService.updateDelivery(req.params.id, { delivery_status: status });
    return res.status(200).json({ success: true, message: 'Delivery status updated.', data: updated });
  } catch (error) {
    next(error);
  }
}

async function updateDelivery(req, res, next) {
  try {
    const delivery = await deliveryService.updateDelivery(req.params.id, req.body, req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Delivery updated successfully.',
      data: delivery,
    });
  } catch (error) {
    next(error);
  }
}

async function assignRider(req, res, next) {
  try {
    const { rider_id } = req.body;
    const delivery = await deliveryService.assignRider(req.params.id, rider_id, req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Rider assigned successfully.',
      data: delivery,
    });
  } catch (error) {
    next(error);
  }
}

async function getDeliveryStats(req, res, next) {
  try {
    const stats = await deliveryService.getDeliveryStats();
    return res.status(200).json({
      success: true,
      message: 'Delivery statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createDelivery,
  listDeliveries,
  getDelivery,
  updateDelivery,
  updateDeliveryStatus,
  assignRider,
  getDeliveryStats,
};
