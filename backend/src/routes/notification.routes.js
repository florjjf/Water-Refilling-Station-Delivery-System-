const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notification.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.use(authenticate);
router.get('/', notificationController.listNotifications);
router.post('/special-order', notificationController.createSpecialOrderRequest);

module.exports = router;
