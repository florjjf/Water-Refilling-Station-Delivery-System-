const express = require('express');
const router = express.Router();
const settingController = require('../controllers/setting.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.get('/', authorize([ROLES.OWNER, ROLES.STAFF]), settingController.getAllSettings);
router.get('/:key', authorize([ROLES.OWNER, ROLES.STAFF]), settingController.getSetting);
router.put('/:key', authorize([ROLES.OWNER]), settingController.updateSetting);
router.delete('/:key', authorize([ROLES.OWNER]), settingController.deleteSetting);

module.exports = router;
