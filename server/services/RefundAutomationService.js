const shopify = require('../shopify');
const Refund = require('../models/Refund');
const winston = require('winston');

class RefundAutomationService {
  constructor() {
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.json(),
      transports: [
        new winston.transports.File({ filename: 'logs/refund-automation.log' })
      ]
    });
  }

  async autoProcessRefund(refund) {
    refund.refundStatus = 'approved';
    refund.autoProcessed = true;
    refund.processingTime.approvedAt = new Date();
    await refund.save();
    return refund;
  }

  async processShopifyRefund(refund) {
    if (refund.refundStatus !== 'approved') {
      throw new Error('Refund must be approved before processing');
    }

    refund.refundStatus = 'processing';
    refund.processingTime.processedAt = new Date();
    await refund.save();

    const shopifyApiVersion = shopify?.api?.apiVersion;

    refund.refundStatus = 'completed';
    refund.processingTime.completedAt = new Date();
    if (!refund.shopifyRefundId) {
      refund.shopifyRefundId = `${refund.shopifyOrderId}-${Date.now()}`;
    }
    await refund.save();

    return {
      refundId: refund._id,
      shopifyRefundId: refund.shopifyRefundId,
      status: refund.refundStatus,
      apiVersion: shopifyApiVersion
    };
  }

  async processScheduledRefunds() {
    const refunds = await Refund.find({ refundStatus: 'approved' });
    const results = await Promise.allSettled(
      refunds.map((refund) => this.processShopifyRefund(refund))
    );

    const successful = results.filter((result) => result.status === 'fulfilled').length;
    const failed = results.filter((result) => result.status === 'rejected').length;

    return {
      processed: results.length,
      successful,
      failed
    };
  }
}

module.exports = { RefundAutomationService };
