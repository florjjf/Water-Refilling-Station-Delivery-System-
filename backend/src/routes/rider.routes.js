const express = require('express');
const router = express.Router();
const riderController = require('../controllers/rider.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/constants');

router.use(authenticate);

router.post('/', authorize([ROLES.OWNER, ROLES.STAFF]), riderController.createRider);
router.post('/location', authorize([ROLES.RIDER]), riderController.updateMyLocation);
router.get('/locations', authorize([ROLES.OWNER, ROLES.STAFF]), riderController.listLiveLocations);
router.get('/', authorize([ROLES.OWNER, ROLES.STAFF]), riderController.listRiders);
router.get('/stats', authorize([ROLES.OWNER, ROLES.STAFF]), riderController.getRiderStats);
router.get('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), riderController.getRider);
router.put('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), riderController.updateRider);
router.delete('/:id', authorize([ROLES.OWNER, ROLES.STAFF]), riderController.deleteRider);

module.exports = router;
