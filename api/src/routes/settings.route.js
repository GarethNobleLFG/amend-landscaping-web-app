const express = require('express');
const router = express.Router();

const colorSettingController = require('../controllers/settings.controller');
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware');

router
  .route('/color')
  .get(colorSettingController.getPrimaryColorSetting)
  .put(authenticateToken, requireAdmin, colorSettingController.updatePrimaryColorSetting);

module.exports = router;
