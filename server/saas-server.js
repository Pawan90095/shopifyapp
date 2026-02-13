require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const winston = require('winston');
const crypto = require('crypto');
const path = require('path');
const shopify = require('./shopify');
const { startDatabase } = require('./database');
const Business = require('./models/Business');
const { startCronJobs } = require('./cron-jobs');
const { seedDatabase } = require('./seeders');

// Routes
const authRoutes = require('./routes/auth');
const onboardingRoutes = require('./routes/onboarding');
const subscriptionRoutes = require('./routes/subscriptions');
const refundRoutes = require('./routes/refunds');
const fraudDetectionRoutes = require('./routes/fraud-detection');
const analyticsRoutes = require('./routes/analytics');
const businessRoutes = require('./routes/business');
const shopRoutes = require('./routes/shop');
const gdprRoutes = require('./routes/gdpr');

const app = express();
const PORT = process.env.PORT || 3000;

// Enhanced logger setup
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error', maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.File({ filename: 'logs/combined.log', maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.shopify.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.shopify.com"],
      imgSrc: ["'self'", "data:", "https:", "https://cdn.shopify.com"],
      connectSrc: ["'self'", "https://api.stripe.com", "https://api.shopify.com"],
      frameSrc: ["'self'", "https://js.stripe.com"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameAncestors: ["'self'", "https://admin.shopify.com", "https://*.myshopify.com"]
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL ? [process.env.FRONTEND_URL, 'https://admin.shopify.com'] : ['http://localhost:3001', 'https://admin.shopify.com'],
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Shop-Domain', 'X-Requested-With']
}));

// Rate limiting with different tiers
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  message: {
    error: 'Too many requests',
    message: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: {
    error: 'Too many authentication attempts',
    message: 'Too many authentication attempts, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  message: {
    error: 'Too many API requests',
    message: 'Too many API requests, please try again later.',
    retryAfter: '1 minute'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(generalLimiter);

// Shopify Authentication & Webhooks
app.get(shopify.config.auth.path, shopify.auth.begin());
app.get(
  shopify.config.auth.callbackPath,
  shopify.auth.callback(),
  shopify.redirectToShopifyOrAppRoot()
);
app.post(
  shopify.config.webhooks.path,
  shopify.processWebhooks({ webhookHandlers: {} })
);

// Body parsing with size limits
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Everything under /api/* requires a valid Shopify session
// We exclude /api/subscriptions/check and /subscribe to allow manual handling of missing sessions
// We exclude /api/gdpr/* because they are webhooks with their own verification
app.use("/api/*", (req, res, next) => {
  if (req.originalUrl.includes('/api/subscriptions/check') || 
      req.originalUrl.includes('/api/subscriptions/subscribe') ||
      req.originalUrl.includes('/api/gdpr')) {
    return next();
  }
  return shopify.validateAuthenticatedSession()(req, res, next);
});

// Middleware to inject shop into res.locals for routes
app.use("/api/*", (req, res, next) => {
  if (res.locals.shopify && res.locals.shopify.session) {
    res.locals.shop = res.locals.shopify.session.shop;
  }
  next();
});

// Usage tracking middleware
app.use('/api/*', async (req, res, next) => {
  try {
    const shop = res.locals.shop;
    if (shop) {
      const business = await Business.findOne({ shopDomain: shop });
      if (business && business.subscription.status === 'active') {
        res.locals.business = business;
        // Check usage limits
        const canProceed = business.canProcessRefund();
        if (!canProceed && req.path.includes('/refunds') && req.method === 'POST') {
          return res.status(403).json({ 
            error: 'Usage limit exceeded',
            message: 'Monthly refund limit exceeded. Please upgrade your plan.'
          });
        }
      }
    }
    next();
  } catch (error) {
    logger.error('Error in usage tracking middleware', error);
    next();
  }
});

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/gdpr', gdprRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/subscriptions', apiLimiter, subscriptionRoutes);
app.use('/api/refunds', apiLimiter, refundRoutes);
app.use('/api/fraud-detection', apiLimiter, fraudDetectionRoutes);
app.use('/api/analytics', apiLimiter, analyticsRoutes);
app.use('/api/business', apiLimiter, businessRoutes);
app.use('/api/shop', apiLimiter, shopRoutes);

const frontendDir = path.join(__dirname, '../web/dist');
app.use(express.static(frontendDir));

app.get('/', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    memory: process.memoryUsage(),
    platform: process.platform,
    nodeVersion: process.version,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    businesses: res.locals.business ? 'authenticated' : 'anonymous'
  };
  
  res.status(200).json(health);
});

// API documentation endpoint
app.get('/api/docs', (req, res) => {
  res.json({
    name: 'Refund Guard SaaS API',
    version: '2.0.0',
    description: 'Multi-tenant refund management with fraud detection',
    features: [
      'Multi-business support',
      'Subscription billing',
      'Advanced fraud detection',
      'Automated refund processing',
      'Usage tracking and limits',
      'Role-based access control',
      'Comprehensive analytics',
      'Shopify integration'
    ],
    endpoints: {
      authentication: {
        'POST /api/auth/register': 'Register new user and business',
        'POST /api/auth/login': 'User login',
        'GET /api/auth/me': 'Get current user profile'
      },
      onboarding: {
        'POST /api/onboarding/install-url': 'Generate Shopify install URL',
        'GET /api/onboarding/shopify/callback': 'Handle Shopify OAuth callback',
        'POST /api/onboarding/complete': 'Complete business onboarding'
      },
      subscriptions: {
        'GET /api/subscriptions/plans': 'Get all subscription plans',
        'GET /api/subscriptions/current': 'Get current business subscription',
        'POST /api/subscriptions/subscribe': 'Create/update subscription',
        'POST /api/subscriptions/cancel': 'Cancel subscription'
      },
      refunds: {
        'GET /api/refunds': 'Get all refunds for business',
        'POST /api/refunds': 'Create new refund request',
        'GET /api/refunds/:id': 'Get refund details',
        'PATCH /api/refunds/:id/status': 'Update refund status'
      },
      fraudDetection: {
        'GET /api/fraud-detection/stats': 'Get fraud statistics',
        'GET /api/fraud-detection/high-risk': 'Get high-risk refunds',
        'POST /api/fraud-detection/analyze': 'Analyze refund for fraud'
      },
      analytics: {
        'GET /api/analytics/dashboard': 'Get dashboard analytics',
        'GET /api/analytics/metrics': 'Get detailed metrics',
        'GET /api/analytics/export': 'Export analytics data'
      }
    },
    pricing: {
      starter: '$29/month - Up to 100 refunds/month',
      professional: '$99/month - Up to 1000 refunds/month', 
      enterprise: '$299/month - Up to 10000 refunds/month'
    }
  });
});

// Stripe webhook endpoint
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
  
  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    const billingService = new BillingService();
    await billingService.handleWebhook(event);
    res.json({ received: true });
  } catch (error) {
    logger.error('Stripe webhook error', error);
    res.status(400).json({ error: 'Webhook error' });
  }
});

// Shopify webhook endpoint
app.post('/api/webhooks', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const topic = req.headers['x-shopify-topic'];
    const shopDomain = req.headers['x-shopify-shop-domain'];
    
    // Webhook processing is already handled by shopify.processWebhooks
    // This is a fallback or for custom logging
    logger.info('Shopify webhook received', { topic, shopDomain });
    
    res.status(200).send();
  } catch (error) {
    logger.error('Shopify webhook error', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Application Error:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
    businessId: res.locals.businessId,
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

app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Not found',
    message: 'The requested resource was not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('🛑 SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  logger.info('🛑 SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('✅ Server closed');
    process.exit(0);
  });
});

// Start server
const server = app.listen(PORT, async () => {
  logger.info(`🚀 Refund Guard SaaS server running on port ${PORT}`);
  logger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`💰 Multi-tenant billing enabled`);
  logger.info(`🛡️ Advanced fraud detection active`);
  
  try {
    // Start database
    await startDatabase();
    
    // Seed database with plans and sample data
    await seedDatabase();
    
    // Start cron jobs
    startCronJobs();
    logger.info('⏰ Cron jobs started');
    
    logger.info('✅ Server startup completed successfully');
    logger.info(`🌐 Health check: http://localhost:${PORT}/health`);
    logger.info(`📚 API docs: http://localhost:${PORT}/api/docs`);
    logger.info(`🎯 Ready for multi-business SaaS deployment!`);
    
  } catch (error) {
    logger.error('❌ Server startup failed:', error);
    process.exit(1);
  }
});

module.exports = app;
