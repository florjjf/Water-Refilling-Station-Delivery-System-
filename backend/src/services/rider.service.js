const { Rider } = require('../models');

async function createRider(data) {
  return Rider.create(data);
}

async function listRiders({ page = 1, limit = 10, search }) {
  return Rider.list({ page, limit, search });
}

async function getRider(riderId) {
  const rider = await Rider.findById(riderId);
  if (!rider) {
    const err = new Error('Rider not found.');
    err.statusCode = 404;
    throw err;
  }
  return rider;
}

async function updateRider(riderId, data) {
  const rider = await Rider.updateById(riderId, data);
  if (!rider) {
    const err = new Error('Rider not found.');
    err.statusCode = 404;
    throw err;
  }
  return rider;
}

async function deleteRider(riderId) {
  return Rider.deleteById(riderId);
}

async function getRiderStats() {
  const sb = require('../config/db').getSupabase();
  const [totalRes] = await Promise.all([
    sb.from('riders').select('*', { head: true, count: 'exact' }),
  ]);

  return { total: totalRes.count || 0, active: totalRes.count || 0, off_duty: 0 };
}

module.exports = { createRider, listRiders, getRider, updateRider, deleteRider, getRiderStats };
