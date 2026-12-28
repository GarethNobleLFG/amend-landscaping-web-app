const colorSettingService = require('../services/settings.service');

const getPrimaryColorSetting = async (req, res) => {
  try {
    const setting = await colorSettingService.getPrimaryColorSetting();
    if (!setting) return res.status(404).json({ error: 'Primary color setting not found' });
    res.status(200).json(setting);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updatePrimaryColorSetting = async (req, res) => {
  try {
    const { value, description } = req.body;
    const setting = await colorSettingService.updatePrimaryColorSetting(value, description);
    if (!setting) return res.status(404).json({ error: 'Primary color setting not found' });
    res.status(200).json(setting);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  getPrimaryColorSetting,
  updatePrimaryColorSetting,
};