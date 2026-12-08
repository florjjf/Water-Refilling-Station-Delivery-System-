const { Product } = require('../models');

async function createProduct(data) {
  return Product.create(data);
}

async function listProducts({ page = 1, limit = 10, search }) {
  return Product.list({ page, limit, search });
}

async function getProduct(productId) {
  const product = await Product.findById(productId);
  if (!product) {
    const err = new Error('Product not found.');
    err.statusCode = 404;
    throw err;
  }
  return product;
}

async function updateProduct(productId, data) {
  const product = await Product.updateById(productId, data);
  if (!product) {
    const err = new Error('Product not found.');
    err.statusCode = 404;
    throw err;
  }
  return product;
}

async function adjustStock(productId, quantity, type, performedBy, reference, notes) {
  const sb = require('../config/db').getSupabase();
  const { data: product, error: pErr } = await sb.from('gallons').select('*').eq('gallon_id', productId).single();
  if (pErr) throw pErr;

  const newStock = (product.stock_quantity || 0) + quantity;
  if (newStock < 0) {
    const err = new Error('Stock cannot go below zero.');
    err.statusCode = 400;
    throw err;
  }

  const { data: updatedProduct, error: uErr } = await sb.from('gallons').update({ stock_quantity: newStock }).eq('gallon_id', productId).select().single();
  if (uErr) throw uErr;

  return { product: updatedProduct };
}

async function getStockMovements({ page = 1, limit = 10, productId }) {
  // No stock_movements table exists; return empty
  return { movements: [], pagination: { total: 0, page: 1, limit, total_pages: 1 } };
}

async function getStockStats() {
  return Product.getStats();
}

module.exports = { createProduct, listProducts, getProduct, updateProduct, adjustStock, getStockMovements, getStockStats };
