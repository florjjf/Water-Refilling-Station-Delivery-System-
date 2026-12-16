const payrollService = require('../services/payroll.service');
const { ROLES } = require('../config/constants');

async function getMyPayroll(req, res, next) {
  try {
    const riderId = req.user.rider_id;
    if (!riderId) {
      return res.status(400).json({ success: false, message: 'No rider profile linked to this account.', data: null });
    }
    const period = req.query.period === 'monthly' ? 'monthly' : 'weekly';
    const [payroll, shift] = await Promise.all([
      payrollService.computeRiderPayroll({ riderId, period }),
      payrollService.getRiderShift(riderId),
    ]);
    return res.status(200).json({
      success: true,
      message: 'Rider earnings and shift retrieved.',
      data: { ...payroll, shift },
    });
  } catch (error) {
    next(error);
  }
}

async function listAllPayroll(req, res, next) {
  try {
    const period = req.query.period === 'monthly' ? 'monthly' : 'weekly';
    const data = await payrollService.listAllRidersPayroll({ period });
    return res.status(200).json({ success: true, message: 'Payroll summary retrieved.', data });
  } catch (error) {
    next(error);
  }
}

async function verifyPayroll(req, res, next) {
  try {
    const record = await payrollService.verifyPayrollRecord({
      ...req.body,
      actorId: req.user.id || req.user._id,
    });
    return res.status(201).json({ success: true, message: 'Payroll record verified.', data: record });
  } catch (error) {
    next(error);
  }
}

async function listShifts(req, res, next) {
  try {
    if (req.user.role === ROLES.RIDER && req.user.rider_id) {
      const shift = await payrollService.getRiderShift(req.user.rider_id);
      return res.status(200).json({ success: true, message: 'Shift retrieved.', data: shift });
    }
    const shifts = await payrollService.listShifts();
    return res.status(200).json({ success: true, message: 'Shifts retrieved.', data: shifts });
  } catch (error) {
    next(error);
  }
}

async function setStartingMoney(req, res, next) {
  try {
    const shift = await payrollService.setStartingMoney({
      ...req.body,
      actorId: req.user.id || req.user._id,
    });
    return res.status(200).json({ success: true, message: 'Starting money saved.', data: shift });
  } catch (error) {
    next(error);
  }
}

async function listAuditLogs(req, res, next) {
  try {
    const logs = await payrollService.listAuditLogs({ limit: req.query.limit });
    return res.status(200).json({ success: true, message: 'Audit logs retrieved.', data: logs });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMyPayroll,
  listAllPayroll,
  verifyPayroll,
  listShifts,
  setStartingMoney,
  listAuditLogs,
};
