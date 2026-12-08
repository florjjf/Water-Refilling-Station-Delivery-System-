const express = require('express');
const router = express.Router();
const authRoutes = require('./auth.routes');
const customerRoutes = require('./customer.routes');
const orderRoutes = require('./order.routes');
const deliveryRoutes = require('./delivery.routes');
const gallonRoutes = require('./gallon.routes');
const riderRoutes = require('./rider.routes');
const routeRoutes = require('./route.routes');
const depositRoutes = require('./deposit.routes');
const paymentRoutes = require('./payment.routes');
const settingRoutes = require('./setting.routes');
const reportRoutes = require('./report.routes');
const notificationRoutes = require('./notification.routes');

router.use('/auth', authRoutes);
router.use('/customers', customerRoutes);
router.use('/orders', orderRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/gallons', gallonRoutes);
router.use('/riders', riderRoutes);
router.use('/routes', routeRoutes);
router.use('/deposits', depositRoutes);
router.use('/payments', paymentRoutes);
router.use('/settings', settingRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);

module.exports = router;
