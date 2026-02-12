require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const winston = require('winston');
const { startDatabase, seedDatabase } = require('./database');
const { startCronJobs } = require('./cron-jobs');

const refundRoutes = require('./routes/refunds');
const fraudDetectionRoutes = require('./routes/fraud-detection');
const analyticsRoutes = require('./routes/analytics');
const businessRoutes = require('./routes/business');
const shopRoutes = require('./routes/shop');

const app = express();
const PORT = process.env.PORT || 3000;

// Logger setup
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true,
  optionsSuccessStatus: 200
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    error: 'Too many requests',
    message: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Stricter rate limiting for sensitive endpoints
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.STRICT_RATE_LIMIT_MAX_REQUESTS) || 20,
  message: {
    error: 'Too many requests',
    message: 'Too many requests for this action, please try again later.',
    retryAfter: '15 minutes'
  }
});

// Body parsing with size limits
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });
  next();
});

// Shopify App authentication simulation (for testing)
app.use('/api/*', (req, res, next) => {
  // Simulate Shopify authentication
  res.locals.shop = req.headers['x-shop-domain'] || 'test-store.myshopify.com';
  res.locals.shopId = '123456789';
  res.locals.accessToken = 'test_access_token';
  next();
});

// Routes
app.use('/api/shop', shopRoutes);
app.use('/api/refunds', refundRoutes);
app.use('/api/fraud-detection', fraudDetectionRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/business', businessRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    memory: process.memoryUsage(),
    mongodb: 'connected' // This will be updated after DB connection
  };
  
  res.status(200).json(health);
});

// API documentation endpoint
app.get('/api/docs', (req, res) => {
  res.json({
    name: 'Refund Guard API',
    version: '1.0.0',
    description: 'Automated refund management with fraud detection',
    endpoints: {
      refunds: {
        'GET /api/refunds': 'Get all refunds',
        'POST /api/refunds': 'Create new refund',
        'GET /api/refunds/:id': 'Get refund by ID',
        'PATCH /api/refunds/:id/status': 'Update refund status',
        'POST /api/refunds/:id/process': 'Process refund'
      },
      fraudDetection: {
        'GET /api/fraud-detection/stats': 'Get fraud statistics',
        'GET /api/fraud-detection/high-risk': 'Get high-risk refunds',
        'POST /api/fraud-detection/analyze': 'Analyze refund for fraud'
      },
      analytics: {
        'GET /api/analytics/dashboard': 'Get dashboard analytics',
        'GET /api/analytics/metrics': 'Get detailed metrics'
      }
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Application Error:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
    timestamp: new Date().toISOString()
  });
  
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ 
      error: 'Unauthorized access',
      message: 'Please authenticate to access this resource'
    });
  }
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({ 
      error: 'Validation error',
      message: err.message 
    });
  }
  
  if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
    return res.status(503).json({ 
      error: 'Service unavailable',
      message: 'External service is temporarily unavailable'
    });
  }
  
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
    requestId: req.id
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Not found',
    message: 'The requested resource was not found',
    path: req.originalUrl
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// Start server
const server = app.listen(PORT, async () => {
  logger.info(`🚀 Refund Guard server running on port ${PORT}`);
  logger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  
  try {
    // Start database
    await startDatabase();
    
    // Seed database with test data
    if (process.env.NODE_ENV === 'development') {
      await seedDatabase();
    }
    
    // Start cron jobs
    startCronJobs();
    logger.info('⏰ Cron jobs started');
    
    logger.info('✅ Server startup completed successfully');
    logger.info(`🌐 Health check: http://localhost:${PORT}/health`);
    logger.info(`📚 API docs: http://localhost:${PORT}/api/docs`);
    
  } catch (error) {
    logger.error('❌ Server startup failed:', error);
    process.exit(1);
  }
});

module.exports = app;