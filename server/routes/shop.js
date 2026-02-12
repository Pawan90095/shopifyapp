const express = require('express');
const router = express.Router();

// Get current shop information
router.get('/', async (req, res) => {
  try {
    // This would typically come from the authenticated session
    const shop = {
      id: '123456789',
      name: 'Test Store',
      domain: 'test-store.myshopify.com',
      email: 'admin@test-store.com',
      plan: 'shopify_plus',
      country: 'US',
      currency: 'USD',
      timezone: 'America/New_York'
    };

    res.json(shop);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch shop information',
      message: error.message 
    });
  }
});

// Get shop settings
router.get('/settings', async (req, res) => {
  try {
    const settings = {
      fraudDetection: {
        enabled: true,
        autoApprovalThreshold: 30,
        manualReviewThreshold: 70
      },
      notifications: {
        email: true,
        dashboard: true,
        webhook: false
      },
      businessHours: {
        enabled: true,
        timezone: 'America/New_York',
        workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        startTime: '09:00',
        endTime: '17:00'
      }
    };

    res.json(settings);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch shop settings',
      message: error.message 
    });
  }
});

module.exports = router;