const { LATEST_API_VERSION } = require('@shopify/shopify-api');
const { shopifyApp } = require('@shopify/shopify-app-express');
const { MongoDBSessionStorage } = require('@shopify/shopify-app-session-storage-mongodb');
const { restResources } = require('@shopify/shopify-api/rest/admin/2024-01'); // Match LATEST_API_VERSION if possible
require('dotenv').config();

const shopify = shopifyApp({
  api: {
    apiVersion: LATEST_API_VERSION,
    restResources,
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
  // Use MongoDB for session storage to persist shop data across restarts
  sessionStorage: new MongoDBSessionStorage(
    process.env.MONGODB_URI || 'mongodb://localhost:27017/shopify-app',
    'shopify-app'
  ),
});

module.exports = shopify;
