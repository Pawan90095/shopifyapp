const express = require('express');
const router = express.Router();
const crypto = require('crypto');

const verifyWebhook = (req, res, next) => {
  try {
    const hmac = req.get('X-Shopify-Hmac-Sha256');
    if (!hmac || !req.rawBody) {
       return res.status(401).send('Unauthorized');
    }
    const digest = crypto
      .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
      .update(req.rawBody)
      .digest('base64');

    if (hmac === digest) {
      next();
    } else {
      console.error('GDPR Webhook HMAC validation failed');
      res.status(401).send('HMAC validation failed');
    }
  } catch (error) {
    console.error('Error verifying GDPR webhook:', error);
    res.status(500).send('Internal Server Error');
  }
};

router.post('/customers/data_request', verifyWebhook, async (req, res) => {
  // Return all data for a customer
  // TODO: Implement actual data retrieval
  console.log('GDPR Customer Data Request', req.body);
  res.status(200).send();
});

router.post('/customers/redact', verifyWebhook, async (req, res) => {
  // Delete customer data
  // TODO: Implement actual data redaction
  console.log('GDPR Customer Redact Request', req.body);
  res.status(200).send();
});

router.post('/shop/redact', verifyWebhook, async (req, res) => {
  // Delete shop data (usually 48 hours after uninstall)
  // TODO: Implement actual shop data redaction
  console.log('GDPR Shop Redact Request', req.body);
  res.status(200).send();
});

module.exports = router;