const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customer.controller');
const { authenticate, authorize, authorizeStaffRole } = require('../middlewares/auth.middleware');
const { ROLES, STAFF_ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF]), authorizeStaffRole(STAFF_ROLES.CASHIER, STAFF_ROLES.DISPATCHER), customerController.createCustomer);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF]), customerController.listCustomers);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), customerController.getCustomer);
router.put('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), authorizeStaffRole(STAFF_ROLES.CASHIER, STAFF_ROLES.DISPATCHER), customerController.updateCustomer);
router.delete('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), authorizeStaffRole(STAFF_ROLES.CASHIER, STAFF_ROLES.DISPATCHER), customerController.deleteCustomer);

module.exports = router;
