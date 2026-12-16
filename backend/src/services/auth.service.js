const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { signAccessToken } = require('../helpers/authHelper');
const { ROLES } = require('../config/constants');
const { getSupabase } = require('../config/db');
const { config } = require('../config');
const { createChallenge, verifyChallenge } = require('../helpers/humanChallenge');
const { sendPasswordResetCodeEmail } = require('../helpers/mailService');

function sanitizeUser(user) {
  const safeUser = {};
  ['id', '_id', 'full_name', 'username', 'email', 'role', 'staff_role', 'customer_id', 'rider_id', 'google_id', 'barangay', 'address', 'lat', 'lng', 'created_at']
    .forEach((field) => {
      if (user[field] !== undefined) safeUser[field] = user[field];
    });
  if (safeUser._id === undefined && safeUser.id !== undefined) safeUser._id = safeUser.id;
  return safeUser;
}

function assertHumanVerified(challengeToken, challengeAnswer) {
  if (!verifyChallenge(challengeToken, challengeAnswer)) {
    const err = new Error('Human verification failed or expired. Please solve the challenge again.');
    err.statusCode = 400;
    throw err;
  }
}

async function login({ email, username, password, challengeToken, challengeAnswer }) {
  if (challengeToken !== undefined || challengeAnswer !== undefined) {
    assertHumanVerified(challengeToken, challengeAnswer);
  }

  const identifier = String(email || username || '').trim().toLowerCase();
  let user = identifier ? await User.findByEmail(identifier) : null;
  if (!user && identifier) {
    const allUsers = await User.findAll();
    user = allUsers.find(
      (u) =>
        u.password_hash &&
        (u.email?.toLowerCase() === identifier || u.full_name?.toLowerCase() === identifier)
    ) || null;
  }
  if (!user || !user.password_hash || typeof password !== 'string' || !password) {
    const err = new Error('Invalid credentials.');
    err.statusCode = 401;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const err = new Error('Invalid credentials.');
    err.statusCode = 401;
    throw err;
  }

  const token = signAccessToken(user);
  return {
    user: sanitizeUser(user),
    token,
    expires_in: '15m',
  };
}

async function register({ full_name, email, password, contact_number, address, barangay, lat, lng }) {
  const created = await createUser({
    full_name,
    email,
    password,
    role: ROLES.CUSTOMER,
    contact_number,
    address,
    barangay,
    lat,
    lng,
  });

  const sb = getSupabase();
  const { data: fullUser } = await sb.from('users').select('*').eq('id', created.id).single();
  const token = signAccessToken(fullUser || created);
  return {
    user: sanitizeUser(fullUser || created),
    token,
    expires_in: '15m',
  };
}

async function googleLogin({ credential }) {
  if (!credential || typeof credential !== 'string') {
    const err = new Error('Google ID token credential is required.');
    err.statusCode = 400;
    throw err;
  }

  const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
  const res = await fetch(verifyUrl);
  if (!res.ok) {
    const err = new Error('Unable to verify Google Sign-In token.');
    err.statusCode = 401;
    throw err;
  }

  const payload = await res.json();
  if (config.googleClientId && payload.aud !== config.googleClientId) {
    const err = new Error('Google token audience does not match this application.');
    err.statusCode = 401;
    throw err;
  }
  if (payload.email_verified !== 'true' && payload.email_verified !== true) {
    const err = new Error('Your Google email address must be verified.');
    err.statusCode = 401;
    throw err;
  }

  const normalizedEmail = String(payload.email || '').trim().toLowerCase();
  if (!normalizedEmail) {
    const err = new Error('Google account did not provide an email address.');
    err.statusCode = 400;
    throw err;
  }

  const sb = getSupabase();
  let user = await User.findByEmail(normalizedEmail);
  if (!user) {
    const allUsers = await User.findAll();
    user = allUsers.find((u) => u.email?.toLowerCase() === normalizedEmail) || null;
  }

  if (!user) {
    const fullName = payload.name || normalizedEmail.split('@')[0];
    const { data: customer, error: cErr } = await sb
      .from('customers')
      .insert({ name: fullName, contact_number: '', address: '' })
      .select('customer_id')
      .single();
    if (cErr) throw cErr;

    const { data: created, error: uErr } = await sb
      .from('users')
      .insert({
        full_name: fullName,
        email: normalizedEmail,
        role: ROLES.CUSTOMER,
        customer_id: customer.customer_id,
        google_id: payload.sub || null,
      })
      .select()
      .single();
    if (uErr) throw uErr;
    user = created;
  } else {
    const updates = {};
    if (!user.google_id && payload.sub) updates.google_id = payload.sub;
    if (user.role === ROLES.CUSTOMER && !user.customer_id) {
      const { data: customer } = await sb
        .from('customers')
        .insert({ name: user.full_name || payload.name || normalizedEmail.split('@')[0], contact_number: '', address: '' })
        .select('customer_id')
        .single();
      if (customer) updates.customer_id = customer.customer_id;
    }
    if (Object.keys(updates).length > 0) {
      const { data: updated } = await sb
        .from('users')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single();
      if (updated) user = updated;
    }
  }

  const token = signAccessToken(user);
  return {
    user: sanitizeUser(user),
    token,
    expires_in: '15m',
  };
}

async function requestPasswordReset({ email }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) {
    const err = new Error('Email address is required.');
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findByEmail(normalizedEmail);
  if (!user) {
    const err = new Error('No account was found with that email address.');
    err.statusCode = 404;
    throw err;
  }

  const code = String(crypto.randomInt(1000, 10000));
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const sb = getSupabase();
  const { error } = await sb
    .from('users')
    .update({ reset_code_hash: codeHash, reset_code_expires_at: expiresAt })
    .eq('id', user.id);
  if (error) throw error;

  await sendPasswordResetCodeEmail({
    to: normalizedEmail,
    fullName: user.full_name,
    code,
  });

  return { sent: true, expiresInMinutes: 10 };
}

async function verifyResetCode({ email, code }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();
  if (!normalizedEmail || !/^\d{4}$/.test(cleanCode)) {
    const err = new Error('Enter your email and the 4-digit verification code.');
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findByEmail(normalizedEmail);
  if (!user || !user.reset_code_hash || !user.reset_code_expires_at) {
    const err = new Error('No active reset request found. Please request a new code.');
    err.statusCode = 400;
    throw err;
  }

  if (Date.now() > new Date(user.reset_code_expires_at).getTime()) {
    const err = new Error('Verification code has expired. Please request a new one.');
    err.statusCode = 400;
    throw err;
  }

  const valid = await bcrypt.compare(cleanCode, user.reset_code_hash);
  if (!valid) {
    const err = new Error('Invalid 4-digit verification code.');
    err.statusCode = 400;
    throw err;
  }

  return { verified: true, user };
}

async function resetPassword({ email, code, newPassword }) {
  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
    const err = new Error('New password must be at least 6 characters.');
    err.statusCode = 400;
    throw err;
  }

  const { user } = await verifyResetCode({ email, code });
  const passwordHash = await bcrypt.hash(newPassword, config.saltRounds);

  const sb = getSupabase();
  const { error } = await sb
    .from('users')
    .update({
      password_hash: passwordHash,
      reset_code_hash: null,
      reset_code_expires_at: null,
    })
    .eq('id', user.id);
  if (error) throw error;

  return { reset: true };
}

async function getUserById(userId) {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }
  return user;
}

async function createUser({ full_name, email, password, role, contact_number, address }) {
  const sb = getSupabase();
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!full_name || !normalizedEmail || !password || password.length < 6) {
    const err = new Error('Full name, valid email, and password (min 6 chars) are required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Object.values(ROLES).includes(role)) {
    const err = new Error('Invalid user role.');
    err.statusCode = 400;
    throw err;
  }

  const existing = await User.findByEmail(normalizedEmail);
  if (existing) {
    const err = new Error('An account with that email already exists.');
    err.statusCode = 409;
    throw err;
  }

  let customerId = null;
  let riderId = null;

  if (role === ROLES.CUSTOMER) {
    const { data: customer, error: cErr } = await sb
      .from('customers')
      .insert({
        name: full_name.trim(),
        contact_number: contact_number || '',
        address: address || '',
      })
      .select('customer_id')
      .single();
    if (cErr) throw cErr;
    customerId = customer.customer_id;
  } else if (role === ROLES.RIDER) {
    const { data: rider, error: rErr } = await sb
      .from('riders')
      .insert({
        name: full_name.trim(),
        contact_number: contact_number || '',
        is_active: true,
      })
      .select('rider_id')
      .single();
    if (rErr) throw rErr;
    riderId = rider.rider_id;
  }

  const passwordHash = await bcrypt.hash(password, config.saltRounds);

  const extraArgs = arguments[0] || {};
  let { data: created, error } = await sb
    .from('users')
    .insert({
      full_name: full_name.trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
      role,
      staff_role: role === ROLES.STAFF ? (extraArgs.staff_role || 'cashier') : null,
      customer_id: customerId,
      rider_id: riderId,
      barangay: extraArgs.barangay || null,
      address: address || null,
      lat: extraArgs.lat ?? null,
      lng: extraArgs.lng ?? null,
    })
    .select()
    .single();
  if (error && error.code === '42703') {
    ({ data: created, error } = await sb
      .from('users')
      .insert({
        full_name: full_name.trim(),
        email: normalizedEmail,
        password_hash: passwordHash,
        role,
        customer_id: customerId,
        rider_id: riderId,
      })
      .select()
      .single());
  }
  if (error) throw error;
  return sanitizeUser(created);
}

async function linkUserProfile(userId, { customer_id, rider_id }) {
  const sb = getSupabase();
  const updates = {};
  if (customer_id !== undefined) updates.customer_id = customer_id || null;
  if (rider_id !== undefined) updates.rider_id = rider_id || null;
  const { data: user, error } = await sb
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return sanitizeUser(user);
}

async function listUsers() {
  return (await User.findAll()).map(sanitizeUser);
}

async function updateUserRole(userId, role, actorId, staffRole = undefined) {
  if (!Object.values(ROLES).includes(role)) {
    const err = new Error('Invalid user role.');
    err.statusCode = 400;
    throw err;
  }
  if (String(userId) === String(actorId)) {
    const err = new Error('You cannot change your own account role.');
    err.statusCode = 400;
    throw err;
  }
  const sb = getSupabase();
  const updates = { role };
  if (role === ROLES.STAFF) {
    updates.staff_role = staffRole || 'cashier';
  } else {
    updates.staff_role = null;
  }
  let { data: user, error } = await sb.from('users').update(updates).eq('id', userId).select().single();
  if (error && error.code === '42703') {
    ({ data: user, error } = await sb.from('users').update({ role }).eq('id', userId).select().single());
  }
  if (error) throw error;
  return sanitizeUser(user);
}

async function toggleUserActive(userId, isActive) {
  return { id: userId, is_active: isActive };
}

module.exports = {
  getHumanChallenge: createChallenge,
  login,
  register,
  googleLogin,
  requestPasswordReset,
  verifyResetCode,
  resetPassword,
  getUserById,
  listUsers,
  createUser,
  linkUserProfile,
  updateUserRole,
  toggleUserActive,
  sanitizeUser,
};
