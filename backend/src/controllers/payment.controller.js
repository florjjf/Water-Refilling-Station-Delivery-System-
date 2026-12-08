const paymentService = require('../services/payment.service');

async function createPayment(req, res, next) {
  try {
    const payment = await paymentService.createPayment({
      ...req.body,
      recorded_by: req.user.id || req.user._id,
    });
    return res.status(201).json({
      success: true,
      message: 'Payment recorded successfully.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
}

async function listPayments(req, res, next) {
  try {
    const result = await paymentService.listPayments(req.query);
    return res.status(200).json({
      success: true,
      message: 'Payments retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getPayment(req, res, next) {
  try {
    const payment = await paymentService.getPayment(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Payment retrieved successfully.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
}

async function getPaymentStats(req, res, next) {
  try {
    const stats = await paymentService.getPaymentStats();
    return res.status(200).json({
      success: true,
      message: 'Payment statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPayment,
  listPayments,
  getPayment,
  getPaymentStats,
};
