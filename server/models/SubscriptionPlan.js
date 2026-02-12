const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    enum: ['starter', 'professional', 'enterprise']
  },
  displayName: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  
  // Pricing
  monthlyPrice: {
    amount: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  yearlyPrice: {
    amount: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      default: 'USD'
    },
    discount: {
      type: Number,
      default: 0
    }
  },
  
  // Features
  features: [{
    name: String,
    description: String,
    included: {
      type: Boolean,
      default: true
    }
  }],
  
  // Limits
  limits: {
    maxRefundsPerMonth: {
      type: Number,
      required: true
    },
    maxFraudChecksPerMonth: {
      type: Number,
      required: true
    },
    maxUsers: {
      type: Number,
      required: true
    },
    maxStorageMB: {
      type: Number,
      required: true
    },
    maxApiCallsPerMonth: {
      type: Number,
      required: true
    }
  },
  
  // Trial
  trialDays: {
    type: Number,
    default: 14
  },
  
  // Features enabled
  featuresEnabled: {
    advancedFraudDetection: {
      type: Boolean,
      default: false
    },
    customRules: {
      type: Boolean,
      default: false
    },
    apiAccess: {
      type: Boolean,
      default: false
    },
    prioritySupport: {
      type: Boolean,
      default: false
    },
    whiteLabel: {
      type: Boolean,
      default: false
    },
    customIntegrations: {
      type: Boolean,
      default: false
    }
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  
  // Display order
  displayOrder: {
    type: Number,
    default: 0
  },
  
  // Metadata
  stripePriceId: String,
  stripeProductId: String,
  paypalPlanId: String
}, {
  timestamps: true
});

// Static method to get all active plans
subscriptionPlanSchema.statics.getActivePlans = function() {
  return this.find({ isActive: true, isPublic: true }).sort({ displayOrder: 1 });
};

// Method to check if a feature is included
subscriptionPlanSchema.methods.hasFeature = function(featureName) {
  return this.featuresEnabled[featureName] || false;
};

// Method to calculate yearly savings
subscriptionPlanSchema.methods.calculateYearlySavings = function() {
  const monthlyTotal = this.monthlyPrice.amount * 12;
  const yearlyTotal = this.yearlyPrice.amount;
  const savings = monthlyTotal - yearlyTotal;
  const savingsPercentage = (savings / monthlyTotal) * 100;
  
  return {
    savings,
    savingsPercentage: Math.round(savingsPercentage),
    monthlyTotal,
    yearlyTotal
  };
};

module.exports = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);