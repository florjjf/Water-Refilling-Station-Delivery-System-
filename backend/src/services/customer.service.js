const { Customer } = require('../models');

async function createCustomer(data) {
  return Customer.create(data);
}

async function listCustomers({ page = 1, limit = 10, search }) {
  return Customer.list({ page, limit, search });
}

async function getCustomer(customerId) {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    const err = new Error('Customer not found.');
    err.statusCode = 404;
    throw err;
  }
  return customer;
}

async function updateCustomer(customerId, data) {
  const customer = await Customer.updateById(customerId, data);
  if (!customer) {
    const err = new Error('Customer not found.');
    err.statusCode = 404;
    throw err;
  }
  return customer;
}

async function deleteCustomer(customerId) {
  const sb = require('../config/db').getSupabase();
  const { error } = await sb.from('customers').delete().eq('customer_id', customerId);
  if (error) throw error;
}

module.exports = { createCustomer, listCustomers, getCustomer, updateCustomer, deleteCustomer };
