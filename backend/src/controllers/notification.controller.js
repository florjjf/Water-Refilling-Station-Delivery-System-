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

module.exports = { listNotifications };
