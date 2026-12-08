const express = require('express');
const router = express.Router();
const routeController = require('../controllers/route.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER]), routeController.createRoute);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF]), routeController.listRoutes);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), routeController.getRoute);
router.put('/:id', authorize([ROLES.OWNER]), routeController.updateRoute);
router.delete('/:id', authorize([ROLES.OWNER]), routeController.deleteRoute);
router.post('/:id/assign-rider', authorize([ROLES.OWNER]), routeController.assignRiderToRoute);

module.exports = router;
