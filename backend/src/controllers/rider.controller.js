const riderService = require('../services/rider.service');

async function createRider(req, res, next) {
  try {
    const rider = await riderService.createRider(req.body);
    return res.status(201).json({
      success: true,
      message: 'Rider created successfully.',
      data: rider,
    });
  } catch (error) {
    next(error);
  }
}

async function listRiders(req, res, next) {
  try {
    const result = await riderService.listRiders(req.query);
    return res.status(200).json({
      success: true,
      message: 'Riders retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getRider(req, res, next) {
  try {
    const rider = await riderService.getRider(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Rider retrieved successfully.',
      data: rider,
    });
  } catch (error) {
    next(error);
  }
}

async function updateRider(req, res, next) {
  try {
    const rider = await riderService.updateRider(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Rider updated successfully.',
      data: rider,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteRider(req, res, next) {
  try {
    await riderService.deleteRider(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Rider deleted successfully.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
}

async function getRiderStats(req, res, next) {
  try {
    const stats = await riderService.getRiderStats();
    return res.status(200).json({
      success: true,
      message: 'Rider statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createRider,
  listRiders,
  getRider,
  updateRider,
  deleteRider,
  getRiderStats,
};
