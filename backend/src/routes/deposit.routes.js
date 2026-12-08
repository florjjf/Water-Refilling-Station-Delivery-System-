const express = require('express');
const router = express.Router();
const depositController = require('../controllers/deposit.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF]), depositController.createDeposit);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF]), depositController.listDeposits);
router.get('/stats', authorize([ROLES.OWNER, ROLES.STAFF]), depositController.getDepositStats);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), depositController.getDeposit);
router.post('/:id/return', authorize([ROLES.OWNER, ROLES.STAFF]), depositController.returnDeposit);

module.exports = router;
