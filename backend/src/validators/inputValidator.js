const { config } = require('../config');

function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validatePhone(phone) {
  if (!phone) return true;
  const re = /^[\d\s\+()-]+$/;
  return re.test(phone);
}

function validatePositiveNumber(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    const err = new Error(`${fieldName} must be a positive number.`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

function validateNonEmptyString(value, fieldName, maxLength = 500) {
  if (typeof value !== 'string' || !value.trim()) {
    const err = new Error(`${fieldName} is required and must be a non-empty string.`);
    err.statusCode = 400;
    throw err;
  }
  if (value.trim().length > maxLength) {
    const err = new Error(`${fieldName} cannot exceed ${maxLength} characters.`);
    err.statusCode = 400;
    throw err;
  }
  return value.trim();
}

module.exports = {
  validateEmail,
  validatePhone,
  validatePositiveNumber,
  validateNonEmptyString,
};
