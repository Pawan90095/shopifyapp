const express = require('express');
const router = express.Router();
const Refund = require('../models/Refund');
const { FraudDetectionService } = require('../services/FraudDetectionService');

// Get business verification requirements
router.get('/verification-requirements', async (req, res) => {
  try {
    const { shop } = res.locals;
    
    // Default verification requirements based on refund amount and risk
    const requirements = {
      standard: [
        'order_confirmation',
        'customer_identity_verification'
      ],
      highValue: [
        'order_confirmation',
        'customer_identity_verification',
        'purchase_proof',
        'shipping_documentation'
      ],
      highRisk: [
        'order_confirmation',
        'customer_identity_verification',
        'purchase_proof',
        'shipping_documentation',
        'additional_contact_verification'
      ]
    };

    res.json(requirements);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch verification requirements',
      message: error.message 
    });
  }
});

// Submit verification documents
router.post('/:refundId/verify', async (req, res) => {
  try {
    const { shop } = res.locals;
    const { refundId } = req.params;
    const { documents, verificationMethod } = req.body;

    const refund = await Refund.findOne({ 
      _id: refundId, 
      shopDomain: shop 
    });

    if (!refund) {
      return res.status(404).json({ 
        error: 'Refund not found' 
      });
    }

    // Update verification data
    refund.verificationData = {
      customerVerified: true,
      verificationMethod: verificationMethod,
      verificationDate: new Date(),
      documentsProvided: documents || []
    };

    await refund.save();

    // Re-analyze fraud risk after verification
    const fraudDetection = new FraudDetectionService();
    const reAnalysis = await fraudDetection.analyzeRefund(refund.toObject());

    // If verification reduces fraud score significantly, auto-approve
    if (reAnalysis.score < 30 && refund.fraudScore >= 40) {
      refund.refundStatus = 'approved';
      refund.notes = 'Auto-approved after successful verification';
      await refund.save();
    }

    res.json({
      refund,
      newFraudAnalysis: reAnalysis,
      message: 'Verification submitted successfully'
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to submit verification',
      message: error.message 
    });
  }
});

// Get business settings
router.get('/settings', async (req, res) => {
  try {
    const { shop } = res.locals;
    
    // Default business settings
    const settings = {
      autoApprovalThreshold: 30, // Fraud score below this gets auto-approved
      manualReviewThreshold: 70, // Fraud score above this requires manual review
      maxDailyRefunds: 100,
      maxRefundAmount: 1000,
      verificationRequired: true,
      notificationSettings: {
        email: true,
        dashboard: true,
        webhook: false
      },
      businessHours: {
        enabled: true,
        timezone: 'UTC',
        workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        startTime: '09:00',
        endTime: '17:00'
      }
    };

    res.json(settings);
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch business settings',
      message: error.message 
    });
  }
});

// Update business settings
router.put('/settings', async (req, res) => {
  try {
    const { shop } = res.locals;
    const settings = req.body;

    // Validate settings
    if (settings.autoApprovalThreshold >= settings.manualReviewThreshold) {
      return res.status(400).json({ 
        error: 'Auto-approval threshold must be less than manual review threshold' 
      });
    }

    if (settings.maxRefundAmount <= 0) {
      return res.status(400).json({ 
        error: 'Maximum refund amount must be greater than 0' 
      });
    }

    // Store settings (in a real app, this would be saved to a BusinessSettings model)
    // For now, we'll just return the updated settings

    res.json({
      settings,
      message: 'Business settings updated successfully'
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to update business settings',
      message: error.message 
    });
  }
});

// Get business insights
router.get('/insights', async (req, res) => {
  try {
    const { shop } = res.locals;
    const { timeRange = '30d' } = req.query;

    const dateFilter = getDateFilter(timeRange);

    // Customer insights
    const customerInsights = await Refund.aggregate([
      {
        $match: {
          shopDomain: shop,
          'processingTime.requestedAt': { $gte: dateFilter }
        }
      },
      {
        $group: {
          _id: '$customerEmail',
          refundCount: { $sum: 1 },
          totalAmount: { $sum: '$refundAmount' },
          avgFraudScore: { $avg: '$fraudScore' },
          lastRefundDate: { $max: '$processingTime.requestedAt' }
        }
      },
      {
        $match: {
          refundCount: { $gte: 2 } // Only customers with multiple refunds
        }
      },
      {
        $sort: { refundCount: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Product insights
    const productInsights = await Refund.aggregate([
      {
        $match: {
          shopDomain: shop,
          'processingTime.requestedAt': { $gte: dateFilter }
        }
      },
      {
        $unwind: '$orderDetails.items'
      },
      {
        $group: {
          _id: '$orderDetails.items.productId',
          productTitle: { $first: '$orderDetails.items.title' },
          refundCount: { $sum: 1 },
          totalQuantity: { $sum: '$orderDetails.items.quantity' },
          avgFraudScore: { $avg: '$fraudScore' }
        }
      },
      {
        $sort: { refundCount: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Time-based insights
    const timeInsights = await Refund.aggregate([
      {
        $match: {
          shopDomain: shop,
          'processingTime.requestedAt': { $gte: dateFilter }
        }
      },
      {
        $group: {
          _id: {
            dayOfWeek: { $dayOfWeek: '$processingTime.requestedAt' },
            hour: { $hour: '$processingTime.requestedAt' }
          },
          refundCount: { $sum: 1 },
          avgFraudScore: { $avg: '$fraudScore' }
        }
      },
      {
        $sort: { '_id.dayOfWeek': 1, '_id.hour': 1 }
      }
    ]);

    res.json({
      customerInsights,
      productInsights,
      timeInsights
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch business insights',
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