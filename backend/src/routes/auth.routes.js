const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.get('/network-info', authController.getNetworkInfo);
router.get('/human-challenge', authController.getHumanChallenge);
router.post('/login', authController.login);
router.post('/tester-login', authController.testerLogin);
router.post('/register', authController.register);
router.post('/google', authController.googleLogin);
router.post('/forgot-password', authController.forgotPassword);
router.post('/verify-reset-code', authController.verifyResetCode);
router.post('/reset-password', authController.resetPassword);

router.get('/me', authenticate, authController.me);
router.post('/switch-role', authenticate, authController.switchRole);
router.post('/logout', authenticate, authController.logout);
router.get('/users', authenticate, authorize([ROLES.OWNER]), authController.listUsers);
router.post('/users', authenticate, authorize([ROLES.OWNER]), authController.createUser);
router.patch('/users/:userId/role', authenticate, authorize([ROLES.OWNER]), authController.updateUserRole);
router.patch('/users/:userId/profile', authenticate, authorize([ROLES.OWNER]), authController.linkUserProfile);

module.exports = router;
