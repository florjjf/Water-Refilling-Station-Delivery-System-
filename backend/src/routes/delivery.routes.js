const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/delivery.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF]), deliveryController.createDelivery);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.RIDER]), deliveryController.listDeliveries);
router.get('/stats', authorize([ROLES.OWNER, ROLES.STAFF]), deliveryController.getDeliveryStats);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.RIDER]), deliveryController.getDelivery);
router.patch('/:id/status', authorize([ROLES.RIDER]), deliveryController.updateDeliveryStatus);
router.put('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), deliveryController.updateDelivery);
router.post('/:id/assign-rider', authorize([ROLES.OWNER, ROLES.STAFF]), deliveryController.assignRider);

module.exports = router;
