const routeService = require('../services/route.service');

async function createRoute(req, res, next) {
  try {
    const route = await routeService.createRoute(req.body);
    return res.status(201).json({
      success: true,
      message: 'Route created successfully.',
      data: route,
    });
  } catch (error) {
    next(error);
  }
}

async function listRoutes(req, res, next) {
  try {
    const result = await routeService.listRoutes(req.query);
    return res.status(200).json({
      success: true,
      message: 'Routes retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getRoute(req, res, next) {
  try {
    const route = await routeService.getRoute(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Route retrieved successfully.',
      data: route,
    });
  } catch (error) {
    next(error);
  }
}

async function updateRoute(req, res, next) {
  try {
    const route = await routeService.updateRoute(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Route updated successfully.',
      data: route,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteRoute(req, res, next) {
  try {
    await routeService.deleteRoute(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Route deleted successfully.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
}

async function assignRiderToRoute(req, res, next) {
  try {
    const { rider_id } = req.body;
    const route = await routeService.assignRiderToRoute(req.params.id, rider_id);
    return res.status(200).json({
      success: true,
      message: 'Rider assigned to route successfully.',
      data: route,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createRoute,
  listRoutes,
  getRoute,
  updateRoute,
  deleteRoute,
  assignRiderToRoute,
};
