const express = require('express');
const { shopifyApi } = require('@shopify/shopify-api');
const { body, validationResult } = require('express-validator');
const crypto = require('crypto');
const Business = require('../models/Business');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const winston = require('winston');

const router = express.Router();

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Initialize Shopify API
const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET,
  scopes: process.env.SHOPIFY_SCOPES?.split(',') || [
    'read_orders',
    'write_orders',
    'read_customers',
    'write_customers',
    'read_products',
    'write_products',
    'read_analytics'
  ],
  hostName: process.env.HOST?.replace(/https?:\/\//, ''),
  hostScheme: process.env.HOST?.startsWith('https') ? 'https' : 'http',
  apiVersion: '2024-01'
});

// Generate install URL for Shopify store
router.post('/install-url', [
  body('shop').isURL({ require_protocol: false }).withMessage('Valid shop domain required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { shop } = req.body;
    const cleanShop = shop.replace(/^https?:\/\//, '').replace(/\/$/, '');

    // Check if business already exists
    const existingBusiness = await Business.findOne({ shopDomain: cleanShop });
    if (existingBusiness) {
      return res.status(400).json({ 
        error: 'Store already registered',
        message: 'This Shopify store is already registered with Refund Guard'
      });
    }

    // Generate install URL
    const installUrl = await shopify.auth.getEmbeddedAppUrl({
      shop: cleanShop,
      host: Buffer.from(cleanShop + '/admin').toString('base64')
    });

    logger.info('Install URL generated', { shop: cleanShop });

    res.json({
      installUrl,
      shop: cleanShop,
      message: 'Install URL generated successfully'
    });

  } catch (error) {
    logger.error('Error generating install URL', error);
    res.status(500).json({ error: 'Failed to generate install URL', message: error.message });
  }
});

// Handle Shopify OAuth callback
router.get('/shopify/callback', async (req, res) => {
  try {
    const { shop, code, host } = req.query;

    if (!shop || !code) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Validate the request from Shopify
    const cleanShop = shop.replace(/^https?:\/\//, '').replace(/\/$/, '');

    // Exchange code for access token
    const session = await shopify.auth.callback({
      rawRequest: req,
      rawResponse: res
    });

    // Get shop details from Shopify
    const client = new shopify.clients.Rest({
      session: session,
      apiVersion: '2024-01'
    });

    const shopData = await client.get({
      path: 'shop'
    });

    // Check if business already exists
    let business = await Business.findOne({ shopDomain: cleanShop });
    let isNewBusiness = false;

    if (!business) {
      // Create new business
      business = new Business({
        shopDomain: cleanShop,
        shopName: shopData.body.shop.name,
        shopEmail: shopData.body.shop.email,
        shopPlan: shopData.body.shop.plan_name,
        businessName: shopData.body.shop.name,
        businessEmail: shopData.body.shop.email,
        shopify: {
          apiKey: process.env.SHOPIFY_API_KEY,
          apiSecret: process.env.SHOPIFY_API_SECRET,
          accessToken: session.accessToken,
          scopes: session.scope.split(','),
          installedAt: new Date()
        },
        subscription: {
          plan: 'starter',
          status: 'trial',
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 days trial
        }
      });
      isNewBusiness = true;
    } else {
      // Update existing business
      business.shopify.accessToken = session.accessToken;
      business.shopify.scopes = session.scope.split(',');
      business.shopify.installedAt = new Date();
      business.shopify.isActive = true;
      business.status = 'active';
    }

    await business.save();

    // Create or update user
    let user = await User.findOne({ email: shopData.body.shop.email, businessId: business._id });
    
    if (!user) {
      user = new User({
        email: shopData.body.shop.email,
        firstName: shopData.body.shop.shop_owner || 'Store',
        lastName: 'Owner',
        businessId: business._id,
        role: 'owner',
        permissions: ['view_refunds', 'process_refunds', 'manage_settings', 'view_analytics', 'manage_billing', 'manage_users', 'admin_access'],
        isEmailVerified: true // Auto-verify for Shopify stores
      });
      await user.save();
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id, 
        email: user.email,
        businessId: business._id,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    logger.info('Shopify store connected successfully', {
      shop: cleanShop,
      businessId: business._id,
      userId: user._id,
      isNew: isNewBusiness
    });

    // Redirect to app with token
    const redirectUrl = `${process.env.FRONTEND_URL}/auth/callback?token=${token}&shop=${cleanShop}&isNew=${isNewBusiness}`;
    res.redirect(redirectUrl);

  } catch (error) {
    logger.error('Error in Shopify OAuth callback', error);
    res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=${encodeURIComponent(error.message)}`);
  }
});

// Complete onboarding process
router.post('/complete', async (req, res) => {
  try {
    const { token, businessDetails } = req.body;

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const business = await Business.findById(decoded.businessId);
    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Update business details
    if (businessDetails) {
      business.businessName = businessDetails.businessName || business.businessName;
      business.businessEmail = businessDetails.businessEmail || business.businessEmail;
      business.businessPhone = businessDetails.businessPhone || business.businessPhone;
      
      if (businessDetails.businessAddress) {
        business.businessAddress = {
          ...business.businessAddress,
          ...businessDetails.businessAddress
        };
      }

      // Update settings
      if (businessDetails.settings) {
        business.settings = {
          ...business.settings,
          ...businessDetails.settings
        };
      }
    }

    // Mark onboarding as complete
    business.verificationStatus = 'verified';
    await business.save();

    logger.info('Onboarding completed successfully', {
      businessId: business._id,
      userId: decoded.userId
    });

    res.json({
      message: 'Onboarding completed successfully',
      business: {
        id: business._id,
        shopDomain: business.shopDomain,
        businessName: business.businessName,
        subscription: business.subscription
      }
    });

  } catch (error) {
    logger.error('Error completing onboarding', error);
    res.status(500).json({ error: 'Failed to complete onboarding', message: error.message });
  }
});

// Check onboarding status
router.get('/status', async (req, res) => {
  try {
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).json({ error: 'Shop domain required' });
    }

    const cleanShop = shop.replace(/^https?:\/\//, '').replace(/\/$/, '');
    
    const business = await Business.findOne({ shopDomain: cleanShop });
    
    if (!business) {
      return res.json({
        isInstalled: false,
        message: 'Store not found'
      });
    }

    res.json({
      isInstalled: true,
      business: {
        id: business._id,
        shopDomain: business.shopDomain,
        shopName: business.shopName,
        verificationStatus: business.verificationStatus,
        subscription: business.subscription,
        isTrialActive: business.isTrialActive,
        trialDaysRemaining: business.trialDaysRemaining
      },
      message: 'Store status retrieved successfully'
    });

  } catch (error) {
    logger.error('Error checking onboarding status', error);
    res.status(500).json({ error: 'Failed to check status', message: error.message });
  }
});

// Uninstall app from Shopify store
router.post('/uninstall', async (req, res) => {
  try {
    const { shop_domain } = req.body; // Shopify sends this in webhook
    
    if (!shop_domain) {
      return res.status(400).json({ error: 'Shop domain required' });
    }

    const business = await Business.findOne({ shopDomain: shop_domain });
    if (!business) {
      return res.status(404).json({ error: 'Store not found' });
    }

    // Deactivate business
    business.shopify.isActive = false;
    business.shopify.uninstalledAt = new Date();
    business.status = 'cancelled';
    business.subscription.status = 'cancelled';
    
    await business.save();

    logger.info('App uninstalled from store', {
      shop: shop_domain,
      businessId: business._id
    });

    res.json({ message: 'App uninstalled successfully' });

  } catch (error) {
    logger.error('Error processing uninstall', error);
    res.status(500).json({ error: 'Failed to process uninstall', message: error.message });
  }
});

module.exports = router;