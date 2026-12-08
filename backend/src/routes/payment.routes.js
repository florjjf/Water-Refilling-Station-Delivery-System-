const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF]), paymentController.createPayment);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF]), paymentController.listPayments);
router.get('/stats', authorize([ROLES.OWNER, ROLES.STAFF]), paymentController.getPaymentStats);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), paymentController.getPayment);

module.exports = router;
