const riderService = require('../services/rider.service');

async function createRider(req, res, next) {
  try {
    const rider = await riderService.createRider(req.body);
    return res.status(201).json({
      success: true,
      message: 'Rider created successfully.',
      data: rider,
    });
  } catch (error) {
    next(error);
  }
}

async function listRiders(req, res, next) {
  try {
    const result = await riderService.listRiders(req.query);
    return res.status(200).json({
      success: true,
      message: 'Riders retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getRider(req, res, next) {
  try {
    const rider = await riderService.getRider(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Rider retrieved successfully.',
      data: rider,
    });
  } catch (error) {
    next(error);
  }
}

async function updateRider(req, res, next) {
  try {
    const rider = await riderService.updateRider(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Rider updated successfully.',
      data: rider,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteRider(req, res, next) {
  try {
    await riderService.deleteRider(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Rider deleted successfully.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
}

async function getRiderStats(req, res, next) {
  try {
    const stats = await riderService.getRiderStats();
    return res.status(200).json({
      success: true,
      message: 'Rider statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

async function updateMyLocation(req, res, next) {
  try {
    const riderId = req.user.rider_id;
    if (!riderId) {
      return res.status(400).json({ success: false, message: 'No rider profile linked to this account.', data: null });
    }
    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ success: false, message: 'Valid latitude and longitude are required.', data: null });
    }
    const sb = require('../config/db').getSupabase();
    const { data, error } = await sb
      .from('riders')
      .update({
        current_lat: lat,
        current_lng: lng,
        location_updated_at: new Date().toISOString(),
      })
      .eq('rider_id', riderId)
      .select()
      .single();
    if (error) throw error;
    return res.status(200).json({ success: true, message: 'Location updated.', data });
  } catch (error) {
    next(error);
  }
}

async function listLiveLocations(req, res, next) {
  try {
    const sb = require('../config/db').getSupabase();
    const { data, error } = await sb
      .from('riders')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return res.status(200).json({ success: true, message: 'Rider locations retrieved.', data: data || [] });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createRider,
  listRiders,
  getRider,
  updateRider,
  deleteRider,
  getRiderStats,
  updateMyLocation,
  listLiveLocations,
};
