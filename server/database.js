const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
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

let mongod;

async function startDatabase() {
  try {
    // Start MongoDB Memory Server
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    
    logger.info('Starting MongoDB Memory Server...');
    
    // Connect to the in-memory database
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    logger.info('Connected to MongoDB Memory Server');
    logger.info(`Database URI: ${uri}`);
    
    return uri;
  } catch (error) {
    logger.error('Failed to start database:', error);
    throw error;
  }
}

async function stopDatabase() {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      logger.info('Disconnected from MongoDB');
    }
    
    if (mongod) {
      await mongod.stop();
      logger.info('MongoDB Memory Server stopped');
    }
  } catch (error) {
    logger.error('Error stopping database:', error);
    throw error;
  }
}

async function seedDatabase() {
  try {
    logger.info('Seeding database with test data...');
    
    const Refund = require('./models/Refund');
    
    // Clear existing data
    await Refund.deleteMany({});
    
    // Create test refunds
    const testRefunds = [
      {
        shopifyOrderId: 'order_123',
        shopifyRefundId: 'refund_456',
        shopDomain: 'test-store.myshopify.com',
        customerId: 'customer_789',
        customerEmail: 'john.doe@example.com',
        customerName: 'John Doe',
        refundAmount: 99.99,
        currency: 'USD',
        refundReason: 'Product not as described',
        refundStatus: 'pending',
        fraudScore: 25,
        fraudRisk: 'low',
        fraudFlags: [],
        orderDetails: {
          orderDate: new Date('2024-02-01T10:00:00Z'),
          totalAmount: 99.99,
          items: [{
            productId: 'prod_123',
            variantId: 'var_456',
            title: 'Test Product',
            quantity: 1,
            price: 99.99
          }]
        },
        processingTime: {
          requestedAt: new Date('2024-02-11T10:00:00Z'),
          approvedAt: null,
          processedAt: null,
          completedAt: null
        },
        autoProcessed: false,
        processedBy: 'system'
      },
      {
        shopifyOrderId: 'order_124',
        shopDomain: 'test-store.myshopify.com',
        customerId: 'customer_790',
        customerEmail: 'jane.smith@gmail.com',
        customerName: 'Jane Smith',
        refundAmount: 149.99,
        currency: 'USD',
        refundReason: 'Defective product',
        refundStatus: 'approved',
        fraudScore: 15,
        fraudRisk: 'low',
        fraudFlags: [],
        orderDetails: {
          orderDate: new Date('2024-02-02T14:30:00Z'),
          totalAmount: 149.99,
          items: [{
            productId: 'prod_124',
            variantId: 'var_457',
            title: 'Premium Product',
            quantity: 1,
            price: 149.99
          }]
        },
        processingTime: {
          requestedAt: new Date('2024-02-11T11:30:00Z'),
          approvedAt: new Date('2024-02-11T12:00:00Z'),
          processedAt: null,
          completedAt: null
        },
        autoProcessed: true,
        processedBy: 'system'
      },
      {
        shopifyOrderId: 'order_125',
        shopDomain: 'test-store.myshopify.com',
        customerId: 'customer_791',
        customerEmail: 'tempuser@tempmail.com',
        customerName: 'Suspicious User',
        refundAmount: 299.99,
        currency: 'USD',
        refundReason: 'Changed my mind',
        refundStatus: 'pending',
        fraudScore: 85,
        fraudRisk: 'high',
        fraudFlags: ['suspicious_email', 'high_value_refund', 'new_customer'],
        orderDetails: {
          orderDate: new Date('2024-02-10T09:15:00Z'),
          totalAmount: 299.99,
          items: [{
            productId: 'prod_125',
            variantId: 'var_458',
            title: 'Expensive Product',
            quantity: 1,
            price: 299.99
          }]
        },
        processingTime: {
          requestedAt: new Date('2024-02-11T13:45:00Z'),
          approvedAt: null,
          processedAt: null,
          completedAt: null
        },
        autoProcessed: false,
        processedBy: 'system'
      }
    ];
    
    await Refund.insertMany(testRefunds);
    logger.info('Database seeded successfully with test data');
    
  } catch (error) {
    logger.error('Error seeding database:', error);
    throw error;
  }
}

module.exports = {
  startDatabase,
  stopDatabase,
  seedDatabase
};