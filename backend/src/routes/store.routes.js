const express = require('express');
const router = express.Router();
const storeController = require('../controllers/store.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.get('/', storeController.listStores);
router.get('/mine', storeController.getMyStore);
router.post('/', storeController.createStore);
router.post('/:id/verify-code', storeController.verifyStoreCode);
router.put('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), storeController.updateStore);
router.delete('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), storeController.deleteStore);

module.exports = router;
