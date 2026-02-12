const SubscriptionPlan = require('./models/SubscriptionPlan');
const Business = require('./models/Business');
const User = require('./models/User');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

async function seedSubscriptionPlans() {
  try {
    logger.info('Seeding subscription plans...');

    const plans = [
      {
        name: 'starter',
        displayName: 'Starter',
        description: 'Perfect for small businesses just getting started',
        monthlyPrice: { amount: 29, currency: 'USD' },
        yearlyPrice: { amount: 290, currency: 'USD', discount: 17 },
        features: [
          { name: 'Basic Fraud Detection', description: 'AI-powered fraud scoring', included: true },
          { name: '100 Refunds/Month', description: 'Process up to 100 refunds monthly', included: true },
          { name: '1000 Fraud Checks', description: 'Up to 1000 fraud checks per month', included: true },
          { name: 'Basic Analytics', description: 'Essential refund analytics', included: true },
          { name: 'Email Support', description: 'Standard email support', included: true },
          { name: '1 User Account', description: 'Single user access', included: true },
          { name: '14-Day Free Trial', description: 'Try before you buy', included: true }
        ],
        limits: {
          maxRefundsPerMonth: 100,
          maxFraudChecksPerMonth: 1000,
          maxUsers: 1,
          maxStorageMB: 100,
          maxApiCallsPerMonth: 5000
        },
        featuresEnabled: {
          advancedFraudDetection: false,
          customRules: false,
          apiAccess: false,
          prioritySupport: false,
          whiteLabel: false,
          customIntegrations: false
        },
        trialDays: 14,
        displayOrder: 1
      },
      {
        name: 'professional',
        displayName: 'Professional',
        description: 'Ideal for growing businesses with higher volume',
        monthlyPrice: { amount: 99, currency: 'USD' },
        yearlyPrice: { amount: 990, currency: 'USD', discount: 17 },
        features: [
          { name: 'Advanced Fraud Detection', description: 'Enhanced AI with custom rules', included: true },
          { name: '1000 Refunds/Month', description: 'Process up to 1000 refunds monthly', included: true },
          { name: '10000 Fraud Checks', description: 'Up to 10000 fraud checks per month', included: true },
          { name: 'Advanced Analytics', description: 'Detailed analytics and reporting', included: true },
          { name: 'Priority Support', description: 'Priority email and chat support', included: true },
          { name: '5 User Accounts', description: 'Up to 5 team members', included: true },
          { name: 'API Access', description: 'REST API access for integrations', included: true },
          { name: 'Custom Rules', description: 'Create custom fraud detection rules', included: true },
          { name: '14-Day Free Trial', description: 'Try before you buy', included: true }
        ],
        limits: {
          maxRefundsPerMonth: 1000,
          maxFraudChecksPerMonth: 10000,
          maxUsers: 5,
          maxStorageMB: 1000,
          maxApiCallsPerMonth: 50000
        },
        featuresEnabled: {
          advancedFraudDetection: true,
          customRules: true,
          apiAccess: true,
          prioritySupport: true,
          whiteLabel: false,
          customIntegrations: false
        },
        trialDays: 14,
        displayOrder: 2
      },
      {
        name: 'enterprise',
        displayName: 'Enterprise',
        description: 'For large businesses with custom needs',
        monthlyPrice: { amount: 299, currency: 'USD' },
        yearlyPrice: { amount: 2990, currency: 'USD', discount: 17 },
        features: [
          { name: 'Enterprise Fraud Detection', description: 'ML-powered with custom ML models', included: true },
          { name: '10000 Refunds/Month', description: 'Process up to 10000 refunds monthly', included: true },
          { name: '100000 Fraud Checks', description: 'Up to 100000 fraud checks per month', included: true },
          { name: 'Enterprise Analytics', description: 'Advanced analytics with custom dashboards', included: true },
          { name: 'Dedicated Support', description: '24/7 dedicated support team', included: true },
          { name: '50 User Accounts', description: 'Up to 50 team members', included: true },
          { name: 'Full API Access', description: 'Complete API access with webhooks', included: true },
          { name: 'Custom Integrations', description: 'Custom integrations and features', included: true },
          { name: 'White Label', description: 'White label solution available', included: true },
          { name: 'Custom Training', description: 'Custom ML model training', included: true },
          { name: '14-Day Free Trial', description: 'Try before you buy', included: true }
        ],
        limits: {
          maxRefundsPerMonth: 10000,
          maxFraudChecksPerMonth: 100000,
          maxUsers: 50,
          maxStorageMB: 10000,
          maxApiCallsPerMonth: 500000
        },
        featuresEnabled: {
          advancedFraudDetection: true,
          customRules: true,
          apiAccess: true,
          prioritySupport: true,
          whiteLabel: true,
          customIntegrations: true
        },
        trialDays: 14,
        displayOrder: 3
      }
    ];

    // Clear existing plans
    await SubscriptionPlan.deleteMany({});
    
    // Insert new plans
    await SubscriptionPlan.insertMany(plans);
    
    logger.info('Subscription plans seeded successfully');
  } catch (error) {
    logger.error('Error seeding subscription plans', error);
    throw error;
  }
}

async function seedAdminUser() {
  try {
    logger.info('Seeding admin user...');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ email: 'admin@refundguard.com' });
    if (existingAdmin) {
      logger.info('Admin user already exists');
      return;
    }

    // Create admin business
    const adminBusiness = new Business({
      shopDomain: 'admin.refundguard.com',
      shopName: 'Refund Guard Admin',
      shopEmail: 'admin@refundguard.com',
      businessName: 'Refund Guard Admin',
      businessEmail: 'admin@refundguard.com',
      subscription: {
        plan: 'enterprise',
        status: 'active'
      },
      status: 'active',
      verificationStatus: 'verified'
    });

    await adminBusiness.save();

    // Create admin user
    const adminUser = new User({
      email: 'admin@refundguard.com',
      password: 'Admin@123456', // Change this in production
      firstName: 'Admin',
      lastName: 'User',
      businessId: adminBusiness._id,
      role: 'owner',
      permissions: ['view_refunds', 'process_refunds', 'manage_settings', 'view_analytics', 'manage_billing', 'manage_users', 'admin_access'],
      isActive: true,
      isEmailVerified: true
    });

    await adminUser.save();

    logger.info('Admin user seeded successfully');
  } catch (error) {
    logger.error('Error seeding admin user', error);
    throw error;
  }
}

async function seedSampleBusinesses() {
  try {
    logger.info('Seeding sample businesses...');

    const businesses = [
      {
        shopDomain: 'fashion-store.myshopify.com',
        shopName: 'Fashion Store',
        shopEmail: 'owner@fashionstore.com',
        businessName: 'Fashion Store LLC',
        businessEmail: 'owner@fashionstore.com',
        businessPhone: '+1-555-0123',
        subscription: {
          plan: 'professional',
          status: 'active'
        },
        status: 'active',
        verificationStatus: 'verified',
        usage: {
          refundsProcessed: 234,
          fraudChecksPerformed: 1250,
          totalAmountRefunded: 12500.50,
          fraudPreventedAmount: 3500.00
        }
      },
      {
        shopDomain: 'electronics-hub.myshopify.com',
        shopName: 'Electronics Hub',
        shopEmail: 'admin@electronicshub.com',
        businessName: 'Electronics Hub Inc',
        businessEmail: 'admin@electronicshub.com',
        businessPhone: '+1-555-0456',
        subscription: {
          plan: 'starter',
          status: 'trial',
          trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days remaining
        },
        status: 'active',
        verificationStatus: 'verified',
        usage: {
          refundsProcessed: 45,
          fraudChecksPerformed: 234,
          totalAmountRefunded: 2100.00,
          fraudPreventedAmount: 850.00
        }
      },
      {
        shopDomain: 'beauty-products.myshopify.com',
        shopName: 'Beauty Products Co',
        shopEmail: 'manager@beautyproducts.com',
        businessName: 'Beauty Products Company',
        businessEmail: 'manager@beautyproducts.com',
        businessPhone: '+1-555-0789',
        subscription: {
          plan: 'enterprise',
          status: 'active'
        },
        status: 'active',
        verificationStatus: 'verified',
        usage: {
          refundsProcessed: 1250,
          fraudChecksPerformed: 8500,
          totalAmountRefunded: 65000.00,
          fraudPreventedAmount: 18500.00
        }
      }
    ];

    for (const businessData of businesses) {
      const existingBusiness = await Business.findOne({ shopDomain: businessData.shopDomain });
      if (!existingBusiness) {
        const business = new Business(businessData);
        await business.save();

        // Create sample users for each business
        const users = [
          {
            email: `owner@${businessData.shopDomain}`,
            password: 'Owner@123456',
            firstName: 'Store',
            lastName: 'Owner',
            businessId: business._id,
            role: 'owner',
            permissions: ['view_refunds', 'process_refunds', 'manage_settings', 'view_analytics', 'manage_billing', 'manage_users', 'admin_access'],
            isActive: true,
            isEmailVerified: true
          },
          {
            email: `manager@${businessData.shopDomain}`,
            password: 'Manager@123456',
            firstName: 'Store',
            lastName: 'Manager',
            businessId: business._id,
            role: 'manager',
            permissions: ['view_refunds', 'process_refunds', 'view_analytics'],
            isActive: true,
            isEmailVerified: true
          }
        ];

        for (const userData of users) {
          const existingUser = await User.findOne({ email: userData.email });
          if (!existingUser) {
            const user = new User(userData);
            await user.save();
          }
        }
      }
    }

    logger.info('Sample businesses seeded successfully');
  } catch (error) {
    logger.error('Error seeding sample businesses', error);
    throw error;
  }
}

async function seedDatabase() {
  try {
    logger.info('Starting database seeding...');
    
    await seedSubscriptionPlans();
    await seedAdminUser();
    await seedSampleBusinesses();
    
    logger.info('Database seeding completed successfully');
  } catch (error) {
    logger.error('Error seeding database', error);
    throw error;
  }
}

module.exports = { seedDatabase };