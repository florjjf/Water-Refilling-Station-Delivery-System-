const { Route } = require('../models');

async function createRoute(data) {
  return Route.create(data);
}

async function listRoutes({ page = 1, limit = 10, search }) {
  return Route.list({ page, limit, search });
}

async function getRoute(routeId) {
  const route = await Route.findById(routeId);
  if (!route) {
    const err = new Error('Route not found.');
    err.statusCode = 404;
    throw err;
  }
  return route;
}

async function updateRoute(routeId, data) {
  const route = await Route.updateById(routeId, data);
  if (!route) {
    const err = new Error('Route not found.');
    err.statusCode = 404;
    throw err;
  }
  return route;
}

async function deleteRoute(routeId) {
  return Route.deleteById(routeId);
}

async function assignRiderToRoute(routeId, riderId) {
  const sb = require('../config/db').getSupabase();
  const { data: route, error } = await sb.from('routers').update({ rider_id: riderId || null }).eq('route_id', routeId).select().single();
  if (error) throw error;
  return route;
}

module.exports = { createRoute, listRoutes, getRoute, updateRoute, deleteRoute, assignRiderToRoute };
