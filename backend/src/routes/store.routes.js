const express = require('express');
const router = express.Router();
const storeController = require('../controllers/store.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.use(authenticate);

router.get('/', storeController.listStores);
router.get('/mine', storeController.getMyStore);
router.post('/', storeController.createStore);

module.exports = router;
