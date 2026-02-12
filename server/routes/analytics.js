const express = require('express');
const router = express.Router();
const MockDataService = require('../services/MockDataService');

// Get fraud statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await MockDataService.getFraudStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch fraud statistics',
      message: error.message 
    });
  }
});

// Get high-risk refunds
router.get('/high-risk', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const data = await MockDataService.getHighRiskRefunds();
    res.json(data);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch high-risk refunds',
      message: error.message 
    });
  }
});

// Get analytics dashboard data
router.get('/dashboard', async (req, res) => {
  try {
    const analytics = await MockDataService.getAnalytics();
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch analytics',
      message: error.message 
    });
  }
});

module.exports = router;