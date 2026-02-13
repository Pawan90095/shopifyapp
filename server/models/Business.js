const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema({
  shopifyDomain: {
    type: String,
    required: true,
    unique: true
  },
  shopifyAccessToken: {
    type: String,
    required: true
  },
  businessName: {
    type: String,
    required: true
  },
  ownerEmail: {
    type: String,
    required: true
  },
  subscriptionPlan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SubscriptionPlan',
    default: null
  },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'inactive', 'cancelled', 'pending'],
    default: 'pending'
  },
  subscriptionEndDate: {
    type: Date,
    default: null
  },
  totalRefundsProcessed: {
    type: Number,
    default: 0
  },
  totalOrdersAnalyzed: {
    type: Number,
    default: 0
  },
  fraudAlerts: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Business', businessSchema);