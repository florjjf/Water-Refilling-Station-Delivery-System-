const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { authenticate, authorize, authorizeStaffRole } = require('../middlewares/auth.middleware');
const { ROLES, STAFF_ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.RIDER, ROLES.CUSTOMER]), authorizeStaffRole(STAFF_ROLES.CASHIER, STAFF_ROLES.DISPATCHER), paymentController.createPayment);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.RIDER, ROLES.CUSTOMER]), paymentController.listPayments);
router.get('/stats', authorize([ROLES.OWNER, ROLES.STAFF]), paymentController.getPaymentStats);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.CUSTOMER]), paymentController.getPayment);

module.exports = router;
