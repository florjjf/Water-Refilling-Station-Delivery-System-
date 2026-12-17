const os = require('os');
const authService = require('../services/auth.service');

async function getNetworkInfo(req, res) {
  const interfaces = os.networkInterfaces();
  const lanIps = [];
  for (const list of Object.values(interfaces)) {
    for (const iface of list || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        lanIps.push(iface.address);
      }
    }
  }
  return res.status(200).json({
    success: true,
    message: 'Network info retrieved.',
    data: {
      lanIps,
      primaryIp: lanIps[0] || 'localhost',
    },
  });
}

async function getHumanChallenge(req, res) {
  const challenge = authService.getHumanChallenge();
  return res.status(200).json({
    success: true,
    message: 'Human verification challenge generated.',
    data: challenge,
  });
}

async function login(req, res, next) {
  try {
    const result = await authService.login({
      email: req.body.email || req.body.username,
      password: req.body.password,
      challengeToken: req.body.challengeToken,
      challengeAnswer: req.body.challengeAnswer,
    });
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function googleLogin(req, res, next) {
  try {
    const result = await authService.googleLogin(req.body);
    return res.status(200).json({
      success: true,
      message: 'Google Sign-In successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body);
    return res.status(200).json({
      success: true,
      message: '4-digit verification code sent to your email.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function verifyResetCode(req, res, next) {
  try {
    await authService.verifyResetCode(req.body);
    return res.status(200).json({
      success: true,
      message: 'Verification code confirmed.',
      data: { verified: true },
    });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body);
    return res.status(200).json({
      success: true,
      message: 'Password updated successfully. You can now sign in.',
      data: { reset: true },
    });
  } catch (error) {
    next(error);
  }
}

async function me(req, res) {
  return res.status(200).json({
    success: true,
    message: 'User profile retrieved.',
    data: authService.sanitizeUser(req.user),
  });
}

async function listUsers(req, res, next) {
  try {
    const users = await authService.listUsers();
    return res.status(200).json({
      success: true,
      message: 'Users retrieved successfully.',
      data: users,
    });
  } catch (error) {
    next(error);
  }
}

async function createUser(req, res, next) {
  try {
    const user = await authService.createUser(req.body);
    return res.status(201).json({
      success: true,
      message: 'User account created successfully.',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

async function linkUserProfile(req, res, next) {
  try {
    const user = await authService.linkUserProfile(req.params.userId, req.body);
    return res.status(200).json({
      success: true,
      message: 'User profile linked successfully.',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { userId } = req.params;
    const { role, staff_role } = req.body;
    const user = await authService.updateUserRole(userId, role, req.user._id, staff_role);
    return res.status(200).json({
      success: true,
      message: 'User role updated successfully.',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

async function toggleUserActive(req, res, next) {
  try {
    const { userId } = req.params;
    const { is_active } = req.body;
    const user = await authService.toggleUserActive(userId, is_active);
    return res.status(200).json({
      success: true,
      message: 'User status updated successfully.',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

async function switchRole(req, res, next) {
  try {
    const result = await authService.switchMyRole(req.user.id || req.user._id, req.body.role);
    return res.status(200).json({ success: true, message: 'Role switched successfully.', data: result });
  } catch (error) {
    next(error);
  }
}

async function testerLogin(req, res, next) {
  try {
    const result = await authService.testerLogin({ role: req.body?.role });
    return res.status(200).json({ success: true, message: 'Identity Tester signed in.', data: result });
  } catch (error) {
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    if (req.user?.role === 'rider' && req.user?.rider_id) {
      const sb = require('../config/db').getSupabase();
      await sb.from('riders').update({ is_active: false }).eq('rider_id', req.user.rider_id);
    }
    return res.status(200).json({ success: true, message: 'Logged out.', data: null });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getNetworkInfo,
  getHumanChallenge,
  login,
  register,
  googleLogin,
  forgotPassword,
  verifyResetCode,
  resetPassword,
  me,
  switchRole,
  testerLogin,
  logout,
  listUsers,
  createUser,
  linkUserProfile,
  updateUserRole,
  toggleUserActive,
};
