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
    const result = await storeService.createStore({
      ...req.body,
      ownerUserId: req.user.id || req.user._id,
    });
    return res.status(201).json({ success: true, message: 'Store opened successfully!', data: result });
  } catch (error) {
    next(error);
  }
}

async function verifyStoreCode(req, res, next) {
  try {
    const result = await storeService.verifyStoreCode(
      req.params.id,
      req.body.code,
      req.user,
      req.body.targetRole || null
    );
    return res.status(200).json({ success: true, message: 'Store access code verified.', data: result });
  } catch (error) {
    next(error);
  }
}

async function updateStore(req, res, next) {
  try {
    const store = await storeService.updateStore(req.params.id, req.body);
    return res.status(200).json({ success: true, message: 'Store updated successfully.', data: store });
  } catch (error) {
    next(error);
  }
}

async function deleteStore(req, res, next) {
  try {
    await storeService.deleteStore(req.params.id);
    return res.status(200).json({ success: true, message: 'Store removed.', data: null });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listStores,
  getMyStore,
  createStore,
  verifyStoreCode,
  updateStore,
  deleteStore,
};
