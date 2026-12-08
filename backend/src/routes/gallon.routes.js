const express = require('express');
const router = express.Router();
const gallonController = require('../controllers/gallon.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF]), gallonController.createProduct);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF, ROLES.CUSTOMER]), gallonController.listProducts);
router.get('/stats', authorize([ROLES.OWNER, ROLES.STAFF]), gallonController.getStockStats);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), gallonController.getProduct);
router.put('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), gallonController.updateProduct);
router.post('/:id/adjust-stock', authorize([ROLES.OWNER, ROLES.STAFF]), gallonController.adjustStock);
router.get('/:id/movements', gallonController.getStockMovements);

module.exports = router;
