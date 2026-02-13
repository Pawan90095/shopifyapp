const { LATEST_API_VERSION } = require('@shopify/shopify-api');
const { shopifyApp } = require('@shopify/shopify-app-express');
const { restResources } = require(`@shopify/shopify-api/rest/admin/${LATEST_API_VERSION}`);
const CustomSessionStorage = require('./utils/CustomSessionStorage');
require('dotenv').config();

const shopify = shopifyApp({
  api: {
    apiVersion: LATEST_API_VERSION,
    restResources,
    apiKey: process.env.SHOPIFY_API_KEY,
    apiSecretKey: process.env.SHOPIFY_API_SECRET,
    hostName: process.env.HOST_NAME,
    billing: {
      'Starter Plan': {
        amount: 0,
        currencyCode: 'USD',
        interval: 'EVERY_30_DAYS',
      },
      'Pro Plan': {
        amount: 19.0,
        currencyCode: 'USD',
        interval: 'EVERY_30_DAYS',
      },
      'Enterprise Plan': {
        amount: 49.0,
        currencyCode: 'USD',
        interval: 'EVERY_30_DAYS',
      },
    },
  },
  auth: {
    path: '/api/auth',
    callbackPath: '/api/auth/callback',
  },
  webhooks: {
    path: '/api/webhooks',
  },
  sessionStorage: new CustomSessionStorage(),
});

module.exports = shopify;
