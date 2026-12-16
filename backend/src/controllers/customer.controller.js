const customerService = require('../services/customer.service');

async function createCustomer(req, res, next) {
  try {
    const customer = await customerService.createCustomer({
      ...req.body,
      created_by: req.user.id || req.user._id,
    });
    return res.status(201).json({
      success: true,
      message: 'Customer created successfully.',
      data: customer,
    });
  } catch (error) {
    next(error);
  }
}

async function listCustomers(req, res, next) {
  try {
    const result = await customerService.listCustomers(req.query);
    return res.status(200).json({
      success: true,
      message: 'Customers retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getCustomer(req, res, next) {
  try {
    const customer = await customerService.getCustomer(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Customer retrieved successfully.',
      data: customer,
    });
  } catch (error) {
    next(error);
  }
}

async function updateCustomer(req, res, next) {
  try {
    const customer = await customerService.updateCustomer(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Customer updated successfully.',
      data: customer,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteCustomer(req, res, next) {
  try {
    await customerService.deleteCustomer(req.params.id, req.user.id || req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Customer deleted successfully.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createCustomer,
  listCustomers,
  getCustomer,
  updateCustomer,
  deleteCustomer,
};
