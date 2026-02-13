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

async function startDatabase() {
  try {
    const mongoUri =
      process.env.MONGODB_URI ||
      process.env.MONGODB_CONNECTION_STRING ||
      process.env.MONGO_URL ||
      process.env.MONGO_URI;
    const isRailway = !!process.env.RAILWAY_ENVIRONMENT;

    if (mongoUri) {
      logger.info('Connecting to MongoDB with provided URI');
      await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
      logger.info('Connected to MongoDB successfully');
    } else if (isRailway) {
      const error = new Error(
        'MongoDB connection string is not configured. Set MONGODB_URI or MONGO_URL in Railway variables.'
      );
      logger.error('Database connection failed:', error);
      throw error;
    } else {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      const uri = mongod.getUri();

      logger.info('Starting MongoDB Memory Server for local development');
      await mongoose.connect(uri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
      logger.info('Connected to MongoDB Memory Server');
    }
    
    // Connection events
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    logger.error('Database connection failed:', error);
    throw error;
  }
}

module.exports = { startDatabase };
