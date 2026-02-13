const express = require('express');
const router = express.Router();
const Refund = require('../models/Refund');
const { FraudDetectionService } = require('../services/FraudDetectionService');

// Analyze refund for fraud
router.post('/analyze', async (req, res) => {
  try {
    const shop = res.locals.shop || req.query.shop || 
                (res.locals.shopify?.session?.shop) ||
                (req.headers['x-shop-domain']);

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const refundData = {
      ...req.body,
      shopDomain: shop
    };

    const fraudDetection = new FraudDetectionService();
    const analysis = await fraudDetection.analyzeRefund(refundData);

    res.json(analysis);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to analyze refund',
      message: error.message 
    });
  }
});

// Get fraud patterns for a shop
router.get('/patterns', async (req, res) => {
  try {
    const shop = res.locals.shop || req.query.shop || 
                (res.locals.shopify?.session?.shop) ||
                (req.headers['x-shop-domain']);

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const { timeRange = '30d' } = req.query;

    const dateFilter = getDateFilter(timeRange);
    
    const patterns = await Refund.aggregate([
      {
        $match: {
          shopDomain: shop,
          'processingTime.requestedAt': { $gte: dateFilter },
          fraudScore: { $gte: 40 }
        }
      },
      {
        $group: {
          _id: {
            flag: { $first: '$fraudFlags' },
            risk: '$fraudRisk'
          },
          count: { $sum: 1 },
          avgFraudScore: { $avg: '$fraudScore' },
          totalAmount: { $sum: '$refundAmount' }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    res.json(patterns);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch fraud patterns',
      message: error.message 
    });
  }
});

// Get high-risk refunds
router.get('/high-risk', async (req, res) => {
  try {
    const { shop } = res.locals;
    const { page = 1, limit = 20 } = req.query;

    const refunds = await Refund.find({
      shopDomain: shop,
      fraudRisk: 'high'
    })
    .sort({ fraudScore: -1, 'processingTime.requestedAt': -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .lean();

    const total = await Refund.countDocuments({
      shopDomain: shop,
      fraudRisk: 'high'
    });

    res.json({
      refunds,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch high-risk refunds',
      message: error.message 
    });
  }
});

// Get fraud statistics
router.get('/stats', async (req, res) => {
  try {
    const { shop } = res.locals;
    const { timeRange = '30d' } = req.query;

    const dateFilter = getDateFilter(timeRange);

    const stats = await Refund.aggregate([
      {
        $match: {
          shopDomain: shop,
          'processingTime.requestedAt': { $gte: dateFilter }
        }
      },
      {
        $group: {
          _id: null,
          totalRefunds: { $sum: 1 },
          totalAmount: { $sum: '$refundAmount' },
          highRiskCount: {
            $sum: { $cond: [{ $eq: ['$fraudRisk', 'high'] }, 1, 0] }
          },
          mediumRiskCount: {
            $sum: { $cond: [{ $eq: ['$fraudRisk', 'medium'] }, 1, 0] }
          },
          lowRiskCount: {
            $sum: { $cond: [{ $eq: ['$fraudRisk', 'low'] }, 1, 0] }
          },
          avgFraudScore: { $avg: '$fraudScore' },
          maxFraudScore: { $max: '$fraudScore' }
        }
      }
    ]);

    res.json(stats[0] || {
      totalRefunds: 0,
      totalAmount: 0,
      highRiskCount: 0,
      mediumRiskCount: 0,
      lowRiskCount: 0,
      avgFraudScore: 0,
      maxFraudScore: 0
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch fraud statistics',
      message: error.message 
    });
  }
});

// Update fraud rules (admin only)
router.put('/rules', async (req, res) => {
  try {
    const { shop } = res.locals;
    const { rules } = req.body;

    const fraudDetection = new FraudDetectionService();
    await fraudDetection.updateRules(shop, rules);

    res.json({ message: 'Fraud rules updated successfully' });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to update fraud rules',
      message: error.message 
    });
  }
});

// Helper function to get date filter
function getDateFilter(timeRange) {
  const now = new Date();
  const dateFilter = new Date();
  
  switch (timeRange) {
    case '7d':
      dateFilter.setDate(now.getDate() - 7);
      break;
    case '30d':
      dateFilter.setDate(now.getDate() - 30);
      break;
    case '90d':
      dateFilter.setDate(now.getDate() - 90);
      break;
    case '1y':
      dateFilter.setFullYear(now.getFullYear() - 1);
      break;
    default:
      dateFilter.setDate(now.getDate() - 30);
  }
  
  return dateFilter;
}

module.exports = router;