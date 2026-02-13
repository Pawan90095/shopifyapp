const express = require('express');
const router = express.Router();
const shopify = require('../shopify');

// Shopify app-based billing
router.post('/subscribe', async (req, res) => {
  try {
    const { planName } = req.body;
    let session = res.locals.shopify?.session;
    const shop = res.locals.shop || req.query.shop || (session?.shop) || (req.headers['x-shop-domain']);
    
    if (!session && shop) {
      const sessionId = shopify.api.session.getOfflineId(shop);
      session = await shopify.config.sessionStorage.loadSession(sessionId);
    }

    if (!session) {
      if (shop) {
        return res.status(401).json({ 
          error: 'Authentication required',
          message: 'Session expired. Please re-authenticate.',
          authUrl: `/api/auth?shop=${shop}`
        });
      }
      return res.status(403).json({ error: 'No active session found' });
    }
    
    // Check if plan exists in shopify.js config
    const plans = shopify.config.api.billing;
    if (!plans[planName]) {
      return res.status(400).json({ error: 'Invalid plan selected' });
    }

    const hasPayment = await shopify.billing.check({
      session,
      plans: [planName],
      isTest: process.env.NODE_ENV !== 'production',
    });

    if (hasPayment) {
      return res.json({ status: 'active', message: 'Already subscribed' });
    }

    const confirmationUrl = await shopify.billing.request({
      session,
      plan: planName,
      isTest: process.env.NODE_ENV !== 'production',
    });

    res.json({ confirmationUrl });
  } catch (error) {
    console.error('Billing error:', error);
    res.status(500).json({ error: 'Failed to create subscription' });
  }
});

router.get('/check', async (req, res) => {
  try {
    let session = res.locals.shopify?.session;
    const shop = res.locals.shop || req.query.shop || (session?.shop) || (req.headers['x-shop-domain']);
    
    if (!session && shop) {
      const sessionId = shopify.api.session.getOfflineId(shop);
      session = await shopify.config.sessionStorage.loadSession(sessionId);
    }

    if (!session) {
      // If no session but we have shop, we assume not active instead of erroring
      if (shop) {
        return res.json({ hasPayment: false });
      }
      return res.status(403).json({ error: 'No active session found' });
    }

    const plans = Object.keys(shopify.config.api.billing);
    
    const hasPayment = await shopify.billing.check({
      session,
      plans,
      isTest: process.env.NODE_ENV !== 'production',
    });

    res.json({ hasPayment });
  } catch (error) {
    res.status(500).json({ error: 'Failed to check subscription status' });
  }
});

module.exports = router;
