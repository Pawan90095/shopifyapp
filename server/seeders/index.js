const SubscriptionPlan = require('../models/SubscriptionPlan');
const Business = require('../models/Business');
const User = require('../models/User');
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
        name: 'Starter Plan',
        price: 0,
        currency: 'USD',
        interval: 'EVERY_30_DAYS',
        features: [
          'Up to 100 refunds per month',
          'Basic fraud detection',
          'Email support',
          'Refund analytics dashboard'
        ],
        maxRefunds: 100,
        maxOrders: 1000,
        isActive: true
      },
      {
        name: 'Pro Plan',
        price: 19.0,
        currency: 'USD',
        interval: 'EVERY_30_DAYS',
        features: [
          'Up to 1000 refunds per month',
          'Advanced fraud detection',
          'Priority support',
          'Refund automation',
          'Advanced analytics',
          'API access'
        ],
        maxRefunds: 1000,
        maxOrders: 10000,
        isActive: true
      },
      {
        name: 'Enterprise Plan',
        price: 49.0,
        currency: 'USD',
        interval: 'EVERY_30_DAYS',
        features: [
          'Unlimited refunds',
          'Premium fraud detection',
          '24/7 dedicated support',
          'Advanced automation',
          'Custom integrations',
          'White-label options',
          'Advanced reporting'
        ],
        maxRefunds: 999999,
        maxOrders: 999999,
        isActive: true
      }
    ];

    for (const plan of plans) {
      const existingPlan = await SubscriptionPlan.findOne({ name: plan.name });
      if (!existingPlan) {
        await SubscriptionPlan.create(plan);
        logger.info(`Created subscription plan: ${plan.name}`);
      } else {
        logger.info(`Subscription plan already exists: ${plan.name}`);
      }
    }

    logger.info('Subscription plans seeded successfully');
  } catch (error) {
    logger.error('Error seeding subscription plans:', error);
    throw error;
  }
}

async function seedDatabase() {
  try {
    logger.info('Starting database seeding...');
    
    await seedSubscriptionPlans();
    
    logger.info('Database seeding completed successfully');
  } catch (error) {
    logger.error('Error during database seeding:', error);
    throw error;
  }
}

if (require.main === module) {
  // If run directly, execute seeding
  seedDatabase()
    .then(() => {
      logger.info('Seeding script completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Seeding script failed:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };