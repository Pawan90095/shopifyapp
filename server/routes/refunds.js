const express = require('express');
const router = express.Router();
const Refund = require('../models/Refund');
const { FraudDetectionService } = require('../services/FraudDetectionService');
const { RefundAutomationService } = require('../services/RefundAutomationService');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Get all refunds for a shop
router.get('/', async (req, res) => {
  try {
    const shop = res.locals.shop || req.query.shop || 
                (res.locals.shopify?.session?.shop) ||
                (req.headers['x-shop-domain']);

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const { 
      status, 
      page = 1, 
      limit = 50, 
      sortBy = 'processingTime.requestedAt',
      order = 'desc'
    } = req.query;

    const query = { shopDomain: shop };
    if (status) query.refundStatus = status;

    const refunds = await Refund.find(query)
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await Refund.countDocuments(query);

    res.json({
      refunds,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    logger.error('Error fetching refunds:', error);
    res.status(500).json({ 
      error: 'Failed to fetch refunds',
      message: error.message 
    });
  }
});

// Get refund by ID
router.get('/:id', async (req, res) => {
  try {
    const { shop } = res.locals;
    const refund = await Refund.findOne({ 
      _id: req.params.id, 
      shopDomain: shop 
    });

    if (!refund) {
      return res.status(404).json({ 
        error: 'Refund not found' 
      });
    }

    res.json(refund);
  } catch (error) {
    logger.error('Error fetching refund:', error);
    res.status(500).json({ 
      error: 'Failed to fetch refund',
      message: error.message 
    });
  }
});

// Create new refund request
router.post('/', async (req, res) => {
  try {
    const { shop } = res.locals;
    const refundData = {
      ...req.body,
      shopDomain: shop,
      refundStatus: 'pending'
    };

    // Fraud detection
    const fraudDetection = new FraudDetectionService();
    const fraudResult = await fraudDetection.analyzeRefund(refundData);
    
    refundData.fraudScore = fraudResult.score;
    refundData.fraudFlags = fraudResult.flags;

    const refund = new Refund(refundData);
    await refund.save();

    // Auto-process if low risk
    if (fraudResult.score < 30) {
      const automationService = new RefundAutomationService();
      await automationService.autoProcessRefund(refund);
    }

    res.status(201).json({
      refund,
      fraudAnalysis: fraudResult,
      message: fraudResult.score < 30 ? 'Refund auto-approved' : 'Refund under review'
    });
  } catch (error) {
    logger.error('Error creating refund:', error);
    res.status(400).json({ 
      error: 'Failed to create refund',
      message: error.message 
    });
  }
});

// Update refund status
router.patch('/:id/status', async (req, res) => {
  try {
    const { shop } = res.locals;
    const { status, notes } = req.body;

    const refund = await Refund.findOne({ 
      _id: req.params.id, 
      shopDomain: shop 
    });

    if (!refund) {
      return res.status(404).json({ 
        error: 'Refund not found' 
      });
    }

    refund.refundStatus = status;
    if (notes) refund.notes = notes;
    
    // Update processing timestamps
    if (status === 'approved') {
      refund.processingTime.approvedAt = new Date();
    } else if (status === 'completed') {
      refund.processingTime.completedAt = new Date();
    }

    await refund.save();

    res.json({
      refund,
      message: `Refund status updated to ${status}`
    });
  } catch (error) {
    logger.error('Error updating refund status:', error);
    res.status(400).json({ 
      error: 'Failed to update refund status',
      message: error.message 
    });
  }
});

// Process refund (initiate Shopify refund)
router.post('/:id/process', async (req, res) => {
  try {
    const { shop } = res.locals;
    const refund = await Refund.findOne({ 
      _id: req.params.id, 
      shopDomain: shop 
    });

    if (!refund) {
      return res.status(404).json({ 
        error: 'Refund not found' 
      });
    }

    if (refund.refundStatus !== 'approved') {
      return res.status(400).json({ 
        error: 'Refund must be approved before processing' 
      });
    }

    const automationService = new RefundAutomationService();
    const result = await automationService.processShopifyRefund(refund);

    res.json({
      result,
      message: 'Refund processed successfully'
    });
  } catch (error) {
    logger.error('Error processing refund:', error);
    res.status(500).json({ 
      error: 'Failed to process refund',
      message: error.message 
    });
  }
});

// Bulk refund operations
router.post('/bulk/process', async (req, res) => {
  try {
    const { shop } = res.locals;
    const { refundIds } = req.body;

    const refunds = await Refund.find({
      _id: { $in: refundIds },
      shopDomain: shop,
      refundStatus: 'approved'
    });

    const automationService = new RefundAutomationService();
    const results = await Promise.allSettled(
      refunds.map(refund => automationService.processShopifyRefund(refund))
    );

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    res.json({
      processed: results.length,
      successful,
      failed,
      results
    });
  } catch (error) {
    logger.error('Error processing bulk refunds:', error);
    res.status(500).json({ 
      error: 'Failed to process bulk refunds',
      message: error.message 
    });
  }
});

module.exports = router;