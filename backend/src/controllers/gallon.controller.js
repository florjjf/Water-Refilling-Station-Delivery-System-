const gallonService = require('../services/gallon.service');

async function createProduct(req, res, next) {
  try {
    const storeId = req.headers['x-store-id'] || req.query.store_id || req.body.store_id || null;
    const payload = { ...req.body };
    if (storeId && !String(storeId).startsWith('store-')) {
      payload.store_id = storeId;
    }
    const product = await gallonService.createProduct(payload);
    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

async function listProducts(req, res, next) {
  try {
    const storeId = req.headers['x-store-id'] || req.query.store_id || null;
    const result = await gallonService.listProducts({ ...req.query, store_id: storeId });
    return res.status(200).json({
      success: true,
      message: 'Products retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getProduct(req, res, next) {
  try {
    const product = await gallonService.getProduct(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Product retrieved successfully.',
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await gallonService.updateProduct(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

async function adjustStock(req, res, next) {
  try {
    const result = await gallonService.adjustStock(
      req.params.id,
      req.body.quantity,
      req.body.type,
      req.user._id,
      req.body.reference,
      req.body.notes
    );
    return res.status(200).json({
      success: true,
      message: 'Stock adjusted successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getStockMovements(req, res, next) {
  try {
    const result = await gallonService.getStockMovements(req.query);
    return res.status(200).json({
      success: true,
      message: 'Stock movements retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getStockStats(req, res, next) {
  try {
    const stats = await gallonService.getStockStats();
    return res.status(200).json({
      success: true,
      message: 'Stock statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  adjustStock,
  getStockMovements,
  getStockStats,
};
