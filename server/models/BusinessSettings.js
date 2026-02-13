const mongoose = require('mongoose');

const businessSettingsSchema = new mongoose.Schema(
  {
    shopDomain: {
      type: String,
      required: true,
      unique: true,
    },
    autoApprovalThreshold: {
      type: Number,
      default: 30,
    },
    manualReviewThreshold: {
      type: Number,
      default: 70,
    },
    maxDailyRefunds: {
      type: Number,
      default: 100,
    },
    maxRefundAmount: {
      type: Number,
      default: 1000,
    },
    verificationRequired: {
      type: Boolean,
      default: true,
    },
    notificationSettings: {
      email: {
        type: Boolean,
        default: true,
      },
      dashboard: {
        type: Boolean,
        default: true,
      },
      webhook: {
        type: Boolean,
        default: false,
      },
    },
    businessHours: {
      enabled: {
        type: Boolean,
        default: true,
      },
      timezone: {
        type: String,
        default: 'UTC',
      },
      workingDays: {
        type: [String],
        default: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      },
      startTime: {
        type: String,
        default: '09:00',
      },
      endTime: {
        type: String,
        default: '17:00',
      },
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model('BusinessSettings', businessSettingsSchema);

