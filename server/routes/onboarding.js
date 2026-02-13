const express = require('express');
const { body, validationResult } = require('express-validator');
const crypto = require('crypto');
const Business = require('../models/Business');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const winston = require('winston');
const shopify = require('../shopify');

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

router.post(
  '/install-url',
  [body('shop').trim().isLength({ min: 1 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { shop } = req.body;
    const host = process.env.HOST_NAME || `localhost:${process.env.PORT || 3000}`;
    const installUrl = `https://${host}/api/auth?shop=${encodeURIComponent(shop)}`;

    res.json({ installUrl });
  }
);

router.get('/shopify/callback', (req, res) => {
  res.json({ message: 'Shopify OAuth handled by /api/auth/callback' });
});

router.post('/complete', async (req, res) => {
  res.json({ message: 'Onboarding completed' });
});

module.exports = router;
