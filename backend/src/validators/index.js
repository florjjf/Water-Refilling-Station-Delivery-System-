const { validateEmail, validatePhone, validatePositiveNumber, validateNonEmptyString } = require('./inputValidator');

function validateRegister(data) {
  const errors = {};
  if (!validateNonEmptyString(data.username, 'Username', 50)) errors.username = 'Invalid username.';
  if (!validateEmail(data.email)) errors.email = 'Invalid email address.';
  if (typeof data.password !== 'string' || data.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (!validateNonEmptyString(data.full_name, 'Full name', 100)) errors.full_name = 'Invalid full name.';
  if (data.role && !['owner', 'staff', 'rider', 'customer'].includes(data.role)) {
    errors.role = 'Invalid role.';
  }
  if (data.phone && !validatePhone(data.phone)) errors.phone = 'Invalid phone number.';
  return { errors, isValid: Object.keys(errors).length === 0 };
}

function validateLogin(data) {
  const errors = {};
  if (!data.username || !data.username.trim()) errors.username = 'Username or email is required.';
  if (!data.password || data.password.length < 1) errors.password = 'Password is required.';
  return { errors, isValid: Object.keys(errors).length === 0 };
}

function validateOrder(data) {
  const errors = {};
  if (!data.customer_id) errors.customer_id = 'Customer is required.';
  if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
    errors.items = 'At least one order item is required.';
  } else {
    data.items.forEach((item, i) => {
      if (!item.gallon_type) errors[`items[${i}].gallon_type`] = 'Gallon type is required.';
      if (!item.quantity || item.quantity < 1) errors[`items[${i}].quantity`] = 'Quantity must be at least 1.';
      if (!item.unit_price || item.unit_price < 0) errors[`items[${i}].unit_price`] = 'Valid unit price is required.';
    });
  }
  if (data.notes && data.notes.length > 1000) errors.notes = 'Notes cannot exceed 1000 characters.';
  return { errors, isValid: Object.keys(errors).length === 0 };
}

function validateDelivery(data) {
  const errors = {};
  if (!data.order_id) errors.order_id = 'Order is required.';
  if (!data.customer_id) errors.customer_id = 'Customer is required.';
  if (!validateNonEmptyString(data.destination, 'Destination', 200)) errors.destination = 'Invalid destination.';
  return { errors, isValid: Object.keys(errors).length === 0 };
}

function validateDeposit(data) {
  const errors = {};
  if (!data.customer_id) errors.customer_id = 'Customer is required.';
  const containers = validatePositiveNumber(data.containers, 'Containers');
  if (containers < 1) errors.containers = 'At least 1 container is required.';
  if (!data.rate_per_container || data.rate_per_container < 0) {
    errors.rate_per_container = 'Valid rate per container is required.';
  }
  return { errors, isValid: Object.keys(errors).length === 0 };
}

function validatePayment(data) {
  const errors = {};
  if (!data.order_id) errors.order_id = 'Order is required.';
  const amount = validatePositiveNumber(data.amount, 'Amount');
  if (amount <= 0) errors.amount = 'Amount must be greater than 0.';
  return { errors, isValid: Object.keys(errors).length === 0 };
}

function validateProduct(data) {
  const errors = {};
  if (!validateNonEmptyString(data.name, 'Product name', 100)) errors.name = 'Product name is required.';
  if (!data.code) errors.code = 'Product code is required.';
  if (!data.price || data.price < 0) errors.price = 'Valid price is required.';
  if (!data.stock || data.stock < 0) errors.stock = 'Valid stock quantity is required.';
  return { errors, isValid: Object.keys(errors).length === 0 };
}

module.exports = {
  validateRegister,
  validateLogin,
  validateOrder,
  validateDelivery,
  validateDeposit,
  validatePayment,
  validateProduct,
};
