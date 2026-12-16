const jwt = require('jsonwebtoken');
const { config } = require('../config');
const { User } = require('../models');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1].trim();
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Provide a Bearer token.',
        data: null,
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwtSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token has expired. Please log in again.',
          code: 'TOKEN_EXPIRED',
          data: null,
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.',
        code: 'TOKEN_INVALID',
        data: null,
      });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found.',
        data: null,
      });
    }

    req.user = { ...user, _id: user._id || user.id };
    next();
  } catch (error) {
    next(error);
  }
}

function authorize(...allowedRoles) {
  const roles = allowedRoles.flat();
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
        data: null,
      });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to ${roles.join(', ')} role(s).`,
        data: null,
      });
    }
    next();
  };
}

function authorizeStaffRole(...allowedStaffRoles) {
  const allowed = allowedStaffRoles.flat().map((r) => String(r).toLowerCase());
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.', data: null });
    }
    if (req.user.role === 'owner') return next();
    if (req.user.role !== 'staff') return next();
    const sr = (req.user.staff_role || '').toLowerCase();
    // Legacy staff without a sub-role retain standard access except auditor-only or owner-only routes
    if (!sr) return next();
    if (!allowed.includes(sr)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Staff role '${sr}' does not have permission for this action.`,
        data: null,
      });
    }
    next();
  };
}

module.exports = { authenticate, authorize, authorizeStaffRole };
