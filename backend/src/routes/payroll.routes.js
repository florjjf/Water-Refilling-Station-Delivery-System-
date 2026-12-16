const express = require('express');
const router = express.Router();
const payrollController = require('../controllers/payroll.controller');
const { authenticate, authorize, authorizeStaffRole } = require('../middlewares/auth.middleware');
const { ROLES, STAFF_ROLES } = require('../config/constants');

router.use(authenticate);

router.get('/me', authorize([ROLES.RIDER]), payrollController.getMyPayroll);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF]), payrollController.listAllPayroll);
router.post('/verify', authorize([ROLES.OWNER, ROLES.STAFF]), authorizeStaffRole(STAFF_ROLES.AUDITOR), payrollController.verifyPayroll);
router.get('/shifts', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.RIDER]), payrollController.listShifts);
router.post('/shifts/starting-money', authorize([ROLES.OWNER]), payrollController.setStartingMoney);
router.get('/audit-logs', authorize([ROLES.OWNER, ROLES.STAFF]), authorizeStaffRole(STAFF_ROLES.AUDITOR), payrollController.listAuditLogs);

module.exports = router;
