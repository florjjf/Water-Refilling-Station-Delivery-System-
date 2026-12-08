const reportService = require('../services/report.service');

async function getDashboardStats(req, res, next) {
  try {
    const stats = await reportService.getDashboardStats();
    return res.status(200).json({
      success: true,
      message: 'Dashboard statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

async function getRecentOrders(req, res, next) {
  try {
    const limit = parseInt(req.query.limit, 10) || 5;
    const orders = await reportService.getRecentOrders(limit);
    return res.status(200).json({
      success: true,
      message: 'Recent orders retrieved.',
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}

async function getRecentDeliveries(req, res, next) {
  try {
    const limit = parseInt(req.query.limit, 10) || 5;
    const deliveries = await reportService.getRecentDeliveries(limit);
    return res.status(200).json({
      success: true,
      message: 'Recent deliveries retrieved.',
      data: deliveries,
    });
  } catch (error) {
    next(error);
  }
}

async function getOrdersByDateRange(req, res, next) {
  try {
    const { start, end } = req.query;
    const orders = await reportService.getOrdersByDateRange(start, end);
    return res.status(200).json({
      success: true,
      message: 'Orders by date range retrieved.',
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}

async function getDeliveriesByDateRange(req, res, next) {
  try {
    const { start, end } = req.query;
    const deliveries = await reportService.getDeliveriesByDateRange(start, end);
    return res.status(200).json({
      success: true,
      message: 'Deliveries by date range retrieved.',
      data: deliveries,
    });
  } catch (error) {
    next(error);
  }
}

async function getPaymentsByDateRange(req, res, next) {
  try {
    const { start, end } = req.query;
    const payments = await reportService.getPaymentsByDateRange(start, end);
    return res.status(200).json({
      success: true,
      message: 'Payments by date range retrieved.',
      data: payments,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboardStats,
  getRecentOrders,
  getRecentDeliveries,
  getOrdersByDateRange,
  getDeliveriesByDateRange,
  getPaymentsByDateRange,
};
