const { shopifyApi } = require('@shopify/shopify-api');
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
    try {
      this.logger.info('Starting auto-processing for refund', {
        refundId: refund._id,
        orderId: refund.shopifyOrderId,
        fraudScore: refund.fraudScore
      });

      // Update refund status
      refund.refundStatus = 'processing';
      refund.autoProcessed = true;
      refund.processedBy = 'system';
      refund.processingTime.approvedAt = new Date();
      
      await refund.save();

      // Process Shopify refund
      const result = await this.processShopifyRefund(refund);

      if (result.success) {
        refund.refundStatus = 'completed';
        refund.shopifyRefundId = result.refundId;
        refund.processingTime.completedAt = new Date();
        
        await refund.save();

        this.logger.info('Refund auto-processed successfully', {
          refundId: refund._id,
          shopifyRefundId: result.refundId
        });
      } else {
        refund.refundStatus = 'failed';
        refund.notes = `Auto-processing failed: ${result.error}`;
        await refund.save();

        this.logger.error('Refund auto-processing failed', {
          refundId: refund._id,
          error: result.error
        });
      }

      return result;
    } catch (error) {
      this.logger.error('Error in auto-processing refund', error);
      refund.refundStatus = 'failed';
      refund.notes = 'System error during auto-processing';
      await refund.save();
      throw error;
    }
  }

  async processShopifyRefund(refund) {
    try {
      // Initialize Shopify API client
      const shopify = shopifyApi({
        apiKey: process.env.SHOPIFY_API_KEY,
        apiSecretKey: process.env.SHOPIFY_API_SECRET,
        scopes: process.env.SHOPIFY_SCOPES?.split(',') || [],
        hostName: process.env.HOST?.replace(/https?:\/\//, ''),
        apiVersion: '2024-01'
      });

      // Create session for the shop
      const session = shopify.session.customAppSession(refund.shopDomain);
      
      // Build refund data for Shopify API
      const refundData = {
        refund: {
          order_id: refund.shopifyOrderId,
          note: refund.refundReason,
          notify: true,
          refund_line_items: refund.orderDetails.items.map(item => ({
            line_item_id: item.variantId,
            quantity: item.quantity,
            restock_type: 'return'
          })),
          transactions: [{
            kind: 'refund',
            gateway: 'shopify_payments', // This should be dynamic based on actual gateway
            amount: refund.refundAmount,
            currency: refund.currency
          }]
        }
      };

      // Make API call to create refund
      const response = await shopify.rest.Refund.save({
        session,
        body: refundData
      });

      this.logger.info('Shopify refund created', {
        refundId: refund._id,
        shopifyRefundId: response.body.refund.id
      });

      return {
        success: true,
        refundId: response.body.refund.id,
        response: response.body
      };
    } catch (error) {
      this.logger.error('Failed to create Shopify refund', {
        refundId: refund._id,
        error: error.message
      });

      return {
        success: false,
        error: error.message
      };
    }
  }

  async scheduleRefundProcessing(refundId, delayMinutes = 60) {
    try {
      const refund = await Refund.findById(refundId);
      if (!refund) {
        throw new Error('Refund not found');
      }

      // Schedule the refund for future processing
      const scheduleTime = new Date();
      scheduleTime.setMinutes(scheduleTime.getMinutes() + delayMinutes);

      refund.processingTime.scheduledFor = scheduleTime;
      await refund.save();

      this.logger.info('Refund scheduled for processing', {
        refundId: refundId,
        scheduledFor: scheduleTime
      });

      return { success: true, scheduledFor: scheduleTime };
    } catch (error) {
      this.logger.error('Failed to schedule refund', error);
      throw error;
    }
  }

  async processScheduledRefunds() {
    try {
      const now = new Date();
      const scheduledRefunds = await Refund.find({
        refundStatus: 'pending',
        'processingTime.scheduledFor': { $lte: now }
      });

      this.logger.info(`Processing ${scheduledRefunds.length} scheduled refunds`);

      const results = await Promise.allSettled(
        scheduledRefunds.map(refund => this.autoProcessRefund(refund))
      );

      const successful = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      this.logger.info('Scheduled refund processing completed', {
        total: scheduledRefunds.length,
        successful,
        failed
      });

      return { total: scheduledRefunds.length, successful, failed };
    } catch (error) {
      this.logger.error('Error processing scheduled refunds', error);
      throw error;
    }
  }

  async getAutomationStats(shopDomain, timeRange = '30d') {
    try {
      const dateFilter = this.getDateFilter(timeRange);

      const stats = await Refund.aggregate([
        {
          $match: {
            shopDomain: shopDomain,
            autoProcessed: true,
            'processingTime.requestedAt': { $gte: dateFilter }
          }
        },
        {
          $group: {
            _id: null,
            totalAutoProcessed: { $sum: 1 },
            successfulAutoProcessed: {
              $sum: { $cond: [{ $eq: ['$refundStatus', 'completed'] }, 1, 0] }
            },
            failedAutoProcessed: {
              $sum: { $cond: [{ $eq: ['$refundStatus', 'failed'] }, 1, 0] }
            },
            avgProcessingTime: {
              $avg: {
                $subtract: [
                  '$processingTime.completedAt',
                  '$processingTime.requestedAt'
                ]
              }
            },
            totalAmount: { $sum: '$refundAmount' }
          }
        }
      ]);

      return stats[0] || {
        totalAutoProcessed: 0,
        successfulAutoProcessed: 0,
        failedAutoProcessed: 0,
        avgProcessingTime: 0,
        totalAmount: 0
      };
    } catch (error) {
      this.logger.error('Failed to get automation stats', error);
      throw error;
    }
  }

  getDateFilter(timeRange) {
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
}

module.exports = { RefundAutomationService };