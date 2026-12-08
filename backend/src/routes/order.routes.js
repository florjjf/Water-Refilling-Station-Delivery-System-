const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.CUSTOMER]), orderController.createOrder);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.CUSTOMER]), orderController.listOrders);
router.get('/qr/:token', authorize([ROLES.RIDER]), orderController.getOrderByQr);
router.post('/verify-qr', authorize([ROLES.RIDER]), orderController.verifyOrderQr);
router.get('/stats', authorize([ROLES.OWNER, ROLES.STAFF]), orderController.getOrderStats);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.CUSTOMER]), orderController.getOrder);
router.put('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), orderController.updateOrder);
router.post('/:id/cancel', authorize([ROLES.OWNER, ROLES.STAFF]), orderController.cancelOrder);

module.exports = router;
