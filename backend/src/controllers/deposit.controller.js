const depositService = require('../services/deposit.service');

async function createDeposit(req, res, next) {
  try {
    const deposit = await depositService.createDeposit({
      ...req.body,
      recorded_by: req.user.id || req.user._id,
    });
    return res.status(201).json({
      success: true,
      message: 'Deposit recorded successfully.',
      data: deposit,
    });
  } catch (error) {
    next(error);
  }
}

async function listDeposits(req, res, next) {
  try {
    const result = await depositService.listDeposits(req.query);
    return res.status(200).json({
      success: true,
      message: 'Deposits retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getDeposit(req, res, next) {
  try {
    const deposit = await depositService.getDeposit(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Deposit retrieved successfully.',
      data: deposit,
    });
  } catch (error) {
    next(error);
  }
}

async function returnDeposit(req, res, next) {
  try {
    const { containers } = req.body;
    const result = await depositService.returnDeposit(req.params.id, containers, req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Deposit returned successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getDepositStats(req, res, next) {
  try {
    const stats = await depositService.getDepositStats();
    return res.status(200).json({
      success: true,
      message: 'Deposit statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createDeposit,
  listDeposits,
  getDeposit,
  returnDeposit,
  getDepositStats,
};
