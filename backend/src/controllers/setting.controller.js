const settingService = require('../services/setting.service');

async function getAllSettings(req, res, next) {
  try {
    const settings = await settingService.getAllSettings();
    return res.status(200).json({
      success: true,
      message: 'Settings retrieved successfully.',
      data: settings,
    });
  } catch (error) {
    next(error);
  }
}

async function getSetting(req, res, next) {
  try {
    const setting = await settingService.getSetting(req.params.key);
    return res.status(200).json({
      success: true,
      message: 'Setting retrieved successfully.',
      data: setting,
    });
  } catch (error) {
    next(error);
  }
}

async function updateSetting(req, res, next) {
  try {
    const { key } = req.params;
    const setting = await settingService.updateSetting(key, req.body.value, req.body);
    return res.status(200).json({
      success: true,
      message: 'Setting updated successfully.',
      data: setting,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteSetting(req, res, next) {
  try {
    await settingService.deleteSetting(req.params.key);
    return res.status(200).json({
      success: true,
      message: 'Setting deleted successfully.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAllSettings,
  getSetting,
  updateSetting,
  deleteSetting,
};
