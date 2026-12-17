const notificationService = require('../services/notification.service');

async function listNotifications(req, res, next) {
  try {
    const notifications = await notificationService.getNotificationsForUser(req.user);
    return res.status(200).json({
      success: true,
      message: 'Notifications retrieved.',
      data: { notifications },
    });
  } catch (error) {
    next(error);
  }
}

async function createSpecialOrderRequest(req, res, next) {
  try {
    const item = await notificationService.createSpecialOrderRequest({
      user: req.user,
      store_id: req.body.store_id,
      store_name: req.body.store_name,
      message: req.body.message,
      customer_address: req.body.customer_address,
    });
    return res.status(201).json({
      success: true,
      message: 'Special order request sent to the seller!',
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { listNotifications, createSpecialOrderRequest };
