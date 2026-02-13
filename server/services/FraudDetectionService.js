const winston = require('winston');

class FraudDetectionService {
  constructor() {
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.json(),
      transports: [
        new winston.transports.File({ filename: 'logs/fraud-detection.log' })
      ]
    });
  }

  async analyzeRefund(refundData) {
    try {
      const flags = [];
      let score = 0;

      // Check multiple refunds from same customer (mock data)
      if (refundData.customerEmail === 'test@tempmail.com') {
        flags.push('suspicious_email');
        score += 30;
      }

      // Check high value refund
      if (refundData.refundAmount > 300) {
        flags.push('high_value_refund');
        score += 15;
      }

      // Check new customer (first order within 7 days)
      const orderDate = new Date(refundData.orderDetails?.orderDate);
      const daysSinceOrder = (Date.now() - orderDate.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceOrder < 7) {
        flags.push('new_customer');
        score += 25;
      }

      // Check suspicious email patterns
      if (this.isSuspiciousEmail(refundData.customerEmail)) {
        flags.push('suspicious_email');
        score += 30;
      }

      // Check rapid refund request (within 24 hours of order)
      const hoursDiff = (Date.now() - orderDate.getTime()) / (1000 * 60 * 60);
      if (hoursDiff < 24) {
        flags.push('rapid_refund_request');
        score += 10;
      }

      // Calculate final risk assessment
      const risk = this.calculateRiskLevel(score);

      const analysis = {
        score: Math.min(score, 100),
        flags,
        risk,
        recommendations: this.getRecommendations(score, flags),
        confidence: this.calculateConfidence(flags.length),
        timestamp: new Date()
      };

      this.logger.info('Fraud analysis completed', {
        shopDomain: refundData.shopDomain,
        orderId: refundData.shopifyOrderId,
        score: analysis.score,
        risk: analysis.risk,
        flags: analysis.flags
      });

      return analysis;
    } catch (error) {
      this.logger.error('Fraud analysis failed', error);
      throw error;
    }
  }

  async analyzeOrder(orderData) {
    try {
      const flags = [];
      let score = 0;

      if (parseFloat(orderData.total_price) > 500) {
         flags.push('high_value_order');
         score += 20;
      }
      
      if (this.isSuspiciousEmail(orderData.email)) {
         flags.push('suspicious_email');
         score += 30;
      }

      if (orderData.shipping_address && orderData.billing_address) {
         if (orderData.shipping_address.country_code !== orderData.billing_address.country_code) {
             flags.push('address_mismatch');
             score += 40;
         }
      }

      const risk = this.calculateRiskLevel(score);
      
      return {
        score: Math.min(score, 100),
        flags,
        risk,
        timestamp: new Date()
      };
    } catch (error) {
       this.logger.error('Order analysis failed', error);
       throw error;
    }
  }

  isSuspiciousEmail(email) {
    const suspiciousPatterns = [
      /temp[0-9]*@/i,
      /throwaway[0-9]*@/i,
      /fake[0-9]*@/i,
      /test[0-9]*@/i,
      /.*@.*temp.*/i,
      /.*@.*fake.*/i,
      /.*@.*mailinator.*/i,
      /.*@.*guerrillamail.*/i,
      /.*@.*10minutemail.*/i
    ];

    return suspiciousPatterns.some(pattern => pattern.test(email));
  }

  calculateRiskLevel(score) {
    if (score >= 70) return 'high';
    if (score >= 40) return 'medium';
    return 'low';
  }

  getRecommendations(score, flags) {
    const recommendations = [];

    if (score >= 70) {
      recommendations.push('Manual review required - High fraud risk');
      recommendations.push('Consider requesting additional verification');
      recommendations.push('Hold refund until further investigation');
    } else if (score >= 40) {
      recommendations.push('Review customer history carefully');
      recommendations.push('Consider partial refund instead of full refund');
      recommendations.push('Verify order details with customer');
    } else {
      recommendations.push('Proceed with standard refund process');
      recommendations.push('Monitor for future patterns');
    }

    if (flags.includes('suspicious_email')) {
      recommendations.push('Verify customer email address');
    }

    if (flags.includes('high_value_refund')) {
      recommendations.push('Consider manager approval for high-value refunds');
    }

    return recommendations;
  }

  calculateConfidence(flagCount) {
    // More flags generally mean higher confidence in the assessment
    if (flagCount >= 4) return 0.9;
    if (flagCount >= 2) return 0.7;
    return 0.5;
  }

  async updateRules(shopDomain, rules) {
    // Store custom fraud rules for the shop
    // For now, we'll just return the updated settings
    this.logger.info('Fraud rules updated', { shopDomain, rules });
  }
}

module.exports = { FraudDetectionService };