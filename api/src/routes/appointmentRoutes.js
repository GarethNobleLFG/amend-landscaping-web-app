const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');

// Create a new appointment (Public - no auth required)
router.post('/', appointmentController.create);

module.exports = router;
