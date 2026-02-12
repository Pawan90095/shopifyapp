const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const winston = require('winston');
const Business = require('../models/Business');
const SubscriptionPlan = require('../models/SubscriptionPlan');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

class BillingService {
  constructor() {
    this.stripe = stripe;
  }

  // Create Stripe customer for a business
  async createCustomer(business) {
    try {
      const customer = await this.stripe.customers.create({
        email: business.businessEmail,
        name: business.businessName,
        metadata: {
          businessId: business._id.toString(),
          shopDomain: business.shopDomain
        }
      });

      business.billing.stripeCustomerId = customer.id;
      await business.save();

      logger.info('Stripe customer created', {
        customerId: customer.id,
        businessId: business._id
      });

      return customer;
    } catch (error) {
      logger.error('Error creating Stripe customer', error);
      throw error;
    }
  }

  // Create subscription
  async createSubscription(businessId, planName, billingCycle = 'monthly') {
    try {
      const business = await Business.findById(businessId);
      if (!business) {
        throw new Error('Business not found');
      }

      const plan = await SubscriptionPlan.findOne({ name: planName, isActive: true });
      if (!plan) {
        throw new Error('Subscription plan not found');
      }

      // Create customer if not exists
      if (!business.billing.stripeCustomerId) {
        await this.createCustomer(business);
      }

      // Create subscription
      const priceId = billingCycle === 'yearly' ? plan.stripeYearlyPriceId : plan.stripeMonthlyPriceId;
      
      const subscription = await this.stripe.subscriptions.create({
        customer: business.billing.stripeCustomerId,
        items: [{ price: priceId }],
        metadata: {
          businessId: businessId.toString(),
          planName: planName,
          billingCycle: billingCycle
        }
      });

      // Update business subscription
      business.subscription.plan = planName;
      business.subscription.status = 'active';
      business.subscription.currentPeriodStart = new Date(subscription.current_period_start * 1000);
      business.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
      business.subscription.nextBillingDate = new Date(subscription.current_period_end * 1000);
      business.billing.stripeSubscriptionId = subscription.id;
      
      await business.save();

      logger.info('Subscription created', {
        subscriptionId: subscription.id,
        businessId: businessId,
        plan: planName
      });

      return {
        subscription,
        business
      };
    } catch (error) {
      logger.error('Error creating subscription', error);
      throw error;
    }
  }

  // Cancel subscription
  async cancelSubscription(businessId, cancelAtPeriodEnd = true) {
    try {
      const business = await Business.findById(businessId);
      if (!business || !business.billing.stripeSubscriptionId) {
        throw new Error('No active subscription found');
      }

      const subscription = await this.stripe.subscriptions.update(
        business.billing.stripeSubscriptionId,
        {
          cancel_at_period_end: cancelAtPeriodEnd
        }
      );

      business.subscription.cancelAtPeriodEnd = cancelAtPeriodEnd;
      await business.save();

      logger.info('Subscription cancelled', {
        subscriptionId: business.billing.stripeSubscriptionId,
        businessId: businessId,
        cancelAtPeriodEnd
      });

      return subscription;
    } catch (error) {
      logger.error('Error cancelling subscription', error);
      throw error;
    }
  }

  // Handle Stripe webhook events
  async handleWebhook(event) {
    try {
      logger.info('Processing Stripe webhook', {
        type: event.type,
        id: event.id
      });

      switch (event.type) {
        case 'customer.subscription.created':
          await this.handleSubscriptionCreated(event.data.object);
          break;
        case 'customer.subscription.updated':
          await this.handleSubscriptionUpdated(event.data.object);
          break;
        case 'customer.subscription.deleted':
          await this.handleSubscriptionDeleted(event.data.object);
          break;
        case 'invoice.payment_succeeded':
          await this.handlePaymentSucceeded(event.data.object);
          break;
        case 'invoice.payment_failed':
          await this.handlePaymentFailed(event.data.object);
          break;
        default:
          logger.info('Unhandled webhook event type', { type: event.type });
      }

      return { received: true };
    } catch (error) {
      logger.error('Error processing webhook', error);
      throw error;
    }
  }

  // Handle subscription created
  async handleSubscriptionCreated(subscription) {
    const businessId = subscription.metadata.businessId;
    const business = await Business.findById(businessId);
    
    if (business) {
      business.subscription.status = 'active';
      business.subscription.currentPeriodStart = new Date(subscription.current_period_start * 1000);
      business.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
      await business.save();
      
      logger.info('Subscription created webhook processed', {
        businessId,
        subscriptionId: subscription.id
      });
    }
  }

  // Handle subscription updated
  async handleSubscriptionUpdated(subscription) {
    const businessId = subscription.metadata.businessId;
    const business = await Business.findById(businessId);
    
    if (business) {
      business.subscription.currentPeriodStart = new Date(subscription.current_period_start * 1000);
      business.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
      business.subscription.nextBillingDate = new Date(subscription.current_period_end * 1000);
      business.subscription.cancelAtPeriodEnd = subscription.cancel_at_period_end;
      
      if (subscription.status === 'past_due') {
        business.subscription.status = 'past_due';
      }
      
      await business.save();
      
      logger.info('Subscription updated webhook processed', {
        businessId,
        subscriptionId: subscription.id
      });
    }
  }

  // Handle subscription deleted
  async handleSubscriptionDeleted(subscription) {
    const businessId = subscription.metadata.businessId;
    const business = await Business.findById(businessId);
    
    if (business) {
      business.subscription.status = 'cancelled';
      business.subscription.cancelAtPeriodEnd = false;
      business.billing.stripeSubscriptionId = null;
      await business.save();
      
      logger.info('Subscription deleted webhook processed', {
        businessId,
        subscriptionId: subscription.id
      });
    }
  }

  // Handle payment succeeded
  async handlePaymentSucceeded(invoice) {
    const businessId = invoice.metadata?.businessId;
    if (businessId) {
      logger.info('Payment succeeded', {
        businessId,
        invoiceId: invoice.id,
        amount: invoice.amount_paid
      });
    }
  }

  // Handle payment failed
  async handlePaymentFailed(invoice) {
    const businessId = invoice.metadata?.businessId;
    if (businessId) {
      const business = await Business.findById(businessId);
      if (business) {
        business.subscription.status = 'past_due';
        await business.save();
      }
      
      logger.warn('Payment failed', {
        businessId,
        invoiceId: invoice.id,
        amount: invoice.amount_due
      });
    }
  }

  // Get billing history
  async getBillingHistory(businessId) {
    try {
      const business = await Business.findById(businessId);
      if (!business || !business.billing.stripeCustomerId) {
        return [];
      }

      const invoices = await this.stripe.invoices.list({
        customer: business.billing.stripeCustomerId,
        limit: 50
      });

      return invoices.data.map(invoice => ({
        id: invoice.id,
        amount: invoice.amount_paid,
        currency: invoice.currency,
        status: invoice.status,
        created: new Date(invoice.created * 1000),
        periodStart: new Date(invoice.period_start * 1000),
        periodEnd: new Date(invoice.period_end * 1000),
        pdfUrl: invoice.invoice_pdf
      }));
    } catch (error) {
      logger.error('Error getting billing history', error);
      throw error;
    }
  }

  // Get upcoming invoice
  async getUpcomingInvoice(businessId) {
    try {
      const business = await Business.findById(businessId);
      if (!business || !business.billing.stripeCustomerId) {
        return null;
      }

      const invoice = await this.stripe.invoices.retrieveUpcoming({
        customer: business.billing.stripeCustomerId
      });

      return {
        id: invoice.id,
        amount: invoice.amount_due,
        currency: invoice.currency,
        nextPaymentAttempt: new Date(invoice.next_payment_attempt * 1000),
        periodStart: new Date(invoice.period_start * 1000),
        periodEnd: new Date(invoice.period_end * 1000)
      };
    } catch (error) {
      logger.error('Error getting upcoming invoice', error);
      throw error;
    }
  }

  // Calculate prorated charges for plan upgrade/downgrade
  async calculateProratedCharges(businessId, newPlanName, billingCycle) {
    try {
      const business = await Business.findById(businessId);
      if (!business || !business.billing.stripeSubscriptionId) {
        return null;
      }

      const newPlan = await SubscriptionPlan.findOne({ name: newPlanName, isActive: true });
      if (!newPlan) {
        throw new Error('New plan not found');
      }

      const priceId = billingCycle === 'yearly' ? newPlan.stripeYearlyPriceId : newPlan.stripeMonthlyPriceId;
      
      // Create preview invoice
      const preview = await this.stripe.invoices.retrieveUpcoming({
        customer: business.billing.stripeCustomerId,
        subscription: business.billing.stripeSubscriptionId,
        subscription_items: [{
          id: business.billing.stripeSubscriptionId,
          price: priceId
        }]
      });

      return {
        amount: preview.amount_due,
        currency: preview.currency,
        nextBillingDate: new Date(preview.next_payment_attempt * 1000)
      };
    } catch (error) {
      logger.error('Error calculating prorated charges', error);
      throw error;
    }
  }
}

module.exports = { BillingService };