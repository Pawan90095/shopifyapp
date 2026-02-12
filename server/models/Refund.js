const mongoose = require('mongoose');

const refundSchema = new mongoose.Schema({
  shopifyOrderId: {
    type: String,
    required: true,
    index: true
  },
  shopifyRefundId: {
    type: String,
    unique: true,
    sparse: true
  },
  shopDomain: {
    type: String,
    required: true,
    index: true
  },
  customerId: {
    type: String,
    required: true
  },
  customerEmail: {
    type: String,
    required: true
  },
  customerName: {
    type: String,
    required: true
  },
  refundAmount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    required: true,
    default: 'USD'
  },
  refundReason: {
    type: String,
    required: true
  },
  refundStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  fraudScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  fraudRisk: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'low'
  },
  fraudFlags: [{
    type: String,
    enum: [
      'multiple_refunds_same_day',
      'high_value_refund',
      'new_customer',
      'suspicious_email',
      'different_shipping_address',
      'rapid_refund_request',
      'unusual_refund_pattern',
      'chargeback_history'
    ]
  }],
  orderDetails: {
    orderDate: Date,
    totalAmount: Number,
    items: [{
      productId: String,
      variantId: String,
      title: String,
      quantity: Number,
      price: Number
    }]
  },
  verificationData: {
    customerVerified: {
      type: Boolean,
      default: false
    },
    verificationMethod: String,
    verificationDate: Date,
    documentsProvided: [String]
  },
  processingTime: {
    requestedAt: {
      type: Date,
      default: Date.now
    },
    approvedAt: Date,
    processedAt: Date,
    completedAt: Date
  },
  notes: String,
  autoProcessed: {
    type: Boolean,
    default: false
  },
  processedBy: {
    type: String,
    default: 'system'
  }
}, {
  timestamps: true
});

// Indexes for performance
refundSchema.index({ shopDomain: 1, refundStatus: 1 });
refundSchema.index({ customerEmail: 1, refundStatus: 1 });
refundSchema.index({ fraudScore: -1 });
refundSchema.index({ 'processingTime.requestedAt': -1 });

// Virtual for processing duration
refundSchema.virtual('processingDuration').get(function() {
  if (this.processingTime.completedAt && this.processingTime.requestedAt) {
    return this.processingTime.completedAt - this.processingTime.requestedAt;
  }
  return null;
});

// Pre-save middleware to calculate fraud risk
refundSchema.pre('save', function(next) {
  if (this.isModified('fraudScore')) {
    if (this.fraudScore >= 70) {
      this.fraudRisk = 'high';
    } else if (this.fraudScore >= 40) {
      this.fraudRisk = 'medium';
    } else {
      this.fraudRisk = 'low';
    }
  }
  next();
});

module.exports = mongoose.model('Refund', refundSchema);