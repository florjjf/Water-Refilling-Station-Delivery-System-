const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customer.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF]), customerController.createCustomer);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF]), customerController.listCustomers);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), customerController.getCustomer);
router.put('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), customerController.updateCustomer);
router.delete('/:id', authorize([ROLES.OWNER]), customerController.deleteCustomer);

module.exports = router;
