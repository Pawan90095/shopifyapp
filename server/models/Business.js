const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const businessSchema = new mongoose.Schema({
  // Shopify Store Information
  shopDomain: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  shopName: {
    type: String,
    required: true
  },
  shopEmail: {
    type: String,
    required: true
  },
  shopPlan: {
    type: String,
    enum: ['basic', 'shopify', 'advanced', 'plus'],
    default: 'basic'
  },
  
  // Business Information
  businessName: {
    type: String,
    required: true
  },
  businessEmail: {
    type: String,
    required: true
  },
  businessPhone: String,
  businessAddress: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String
  },
  
  // Subscription Details
  subscription: {
    plan: {
      type: String,
      enum: ['starter', 'professional', 'enterprise'],
      default: 'starter'
    },
    status: {
      type: String,
      enum: ['active', 'trial', 'suspended', 'cancelled', 'expired'],
      default: 'trial'
    },
    trialEndsAt: {
      type: Date,
      default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 days trial
    },
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    nextBillingDate: Date,
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false
    }
  },
  
  // Billing Information
  billing: {
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    paymentMethod: {
      type: String,
      enum: ['stripe', 'paypal', 'manual'],
      default: 'stripe'
    },
    billingEmail: String,
    billingAddress: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String
    },
    taxId: String,
    currency: {
      type: String,
      default: 'USD'
    }
  },
  
  // Usage Limits based on plan
  limits: {
    maxRefundsPerMonth: {
      type: Number,
      default: 100 // Starter plan
    },
    maxFraudChecksPerMonth: {
      type: Number,
      default: 1000 // Starter plan
    },
    maxUsers: {
      type: Number,
      default: 1 // Starter plan
    },
    maxStorageMB: {
      type: Number,
      default: 100 // Starter plan
    }
  },
  
  // Usage Tracking
  usage: {
    refundsProcessed: {
      type: Number,
      default: 0
    },
    fraudChecksPerformed: {
      type: Number,
      default: 0
    },
    totalAmountRefunded: {
      type: Number,
      default: 0
    },
    fraudPreventedAmount: {
      type: Number,
      default: 0
    },
    lastResetDate: {
      type: Date,
      default: Date.now
    }
  },
  
  // Configuration
  settings: {
    autoApprovalEnabled: {
      type: Boolean,
      default: true
    },
    fraudDetectionEnabled: {
      type: Boolean,
      default: true
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      webhook: {
        type: Boolean,
        default: false
      },
      dashboard: {
        type: Boolean,
        default: true
      }
    },
    businessHours: {
      enabled: {
        type: Boolean,
        default: true
      },
      timezone: {
        type: String,
        default: 'UTC'
      },
      workingDays: [{
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      }],
      startTime: {
        type: String,
        default: '09:00'
      },
      endTime: {
        type: String,
        default: '17:00'
      }
    },
    fraudThresholds: {
      autoApproval: {
        type: Number,
        default: 30
      },
      manualReview: {
        type: Number,
        default: 70
      }
    }
  },
  
  // Shopify API Credentials
  shopify: {
    apiKey: String,
    apiSecret: String,
    accessToken: String,
    scopes: [String],
    installedAt: Date,
    uninstalledAt: Date,
    isActive: {
      type: Boolean,
      default: true
    }
  },
  
  // Status and Verification
  status: {
    type: String,
    enum: ['active', 'suspended', 'cancelled', 'pending'],
    default: 'pending'
  },
  verificationStatus: {
    type: String,
    enum: ['unverified', 'pending', 'verified', 'rejected'],
    default: 'unverified'
  },
  
  // Metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    referralSource: String,
    campaignId: String
  }
}, {
  timestamps: true
});

// Indexes for performance
businessSchema.index({ shopDomain: 1 });
businessSchema.index({ 'subscription.status': 1 });
businessSchema.index({ 'subscription.plan': 1 });
businessSchema.index({ createdAt: 1 });
businessSchema.index({ 'subscription.trialEndsAt': 1 });

// Virtual for trial status
businessSchema.virtual('isTrialActive').get(function() {
  return this.subscription.status === 'trial' && this.subscription.trialEndsAt > new Date();
});

// Virtual for subscription days remaining
businessSchema.virtual('trialDaysRemaining').get(function() {
  if (this.subscription.status !== 'trial') return 0;
  const now = new Date();
  const trialEnd = new Date(this.subscription.trialEndsAt);
  const diffTime = trialEnd - now;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
});

// Method to check usage limits
businessSchema.methods.canProcessRefund = function() {
  if (this.subscription.status === 'trial') return true;
  if (this.subscription.status === 'suspended') return false;
  
  const currentMonth = new Date().getMonth();
  const lastResetMonth = new Date(this.usage.lastResetDate).getMonth();
  
  if (currentMonth !== lastResetMonth) {
    // Reset monthly usage
    this.usage.refundsProcessed = 0;
    this.usage.fraudChecksPerformed = 0;
    this.usage.lastResetDate = new Date();
  }
  
  return this.usage.refundsProcessed < this.limits.maxRefundsPerMonth;
};

// Method to increment usage
businessSchema.methods.incrementUsage = function(type, amount = 1) {
  if (type === 'refund') {
    this.usage.refundsProcessed += amount;
  } else if (type === 'fraud_check') {
    this.usage.fraudChecksPerformed += amount;
  }
};

// Method to update subscription
businessSchema.methods.updateSubscription = function(plan, status = 'active') {
  this.subscription.plan = plan;
  this.subscription.status = status;
  
  // Update limits based on plan
  const planLimits = {
    starter: { maxRefundsPerMonth: 100, maxFraudChecksPerMonth: 1000, maxUsers: 1, maxStorageMB: 100 },
    professional: { maxRefundsPerMonth: 1000, maxFraudChecksPerMonth: 10000, maxUsers: 5, maxStorageMB: 1000 },
    enterprise: { maxRefundsPerMonth: 10000, maxFraudChecksPerMonth: 100000, maxUsers: 50, maxStorageMB: 10000 }
  };
  
  if (planLimits[plan]) {
    this.limits = { ...this.limits, ...planLimits[plan] };
  }
};

module.exports = mongoose.model('Business', businessSchema);