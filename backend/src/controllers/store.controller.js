const storeService = require('../services/store.service');

async function listStores(req, res, next) {
  try {
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : req.user?.lat ?? null;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : req.user?.lng ?? null;
    const stores = await storeService.listStores({ lat, lng });
    return res.status(200).json({ success: true, message: 'Stores retrieved.', data: stores });
  } catch (error) {
    next(error);
  }
}

async function getMyStore(req, res, next) {
  try {
    const store = await storeService.getMyStore(req.user.id || req.user._id);
    return res.status(200).json({ success: true, message: 'My store retrieved.', data: store });
  } catch (error) {
    next(error);
  }
}

async function createStore(req, res, next) {
  try {
    const store = await storeService.createStore({
      ...req.body,
      ownerUserId: req.user.id || req.user._id,
    });
    return res.status(201).json({ success: true, message: 'Store opened successfully!', data: store });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listStores,
  getMyStore,
  createStore,
};
