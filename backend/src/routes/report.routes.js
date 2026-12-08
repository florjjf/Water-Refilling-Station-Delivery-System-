const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.use(authorize([ROLES.OWNER, ROLES.STAFF]));

router.get('/dashboard-stats', reportController.getDashboardStats);
router.get('/recent-orders', reportController.getRecentOrders);
router.get('/recent-deliveries', reportController.getRecentDeliveries);
router.get('/orders/date-range', reportController.getOrdersByDateRange);
router.get('/deliveries/date-range', reportController.getDeliveriesByDateRange);
router.get('/payments/date-range', reportController.getPaymentsByDateRange);

module.exports = router;
