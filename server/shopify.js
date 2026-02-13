const { LATEST_API_VERSION, DeliveryMethod } = require('@shopify/shopify-api');
const { shopifyApp } = require('@shopify/shopify-app-express');
const { restResources } = require(`@shopify/shopify-api/rest/admin/${LATEST_API_VERSION}`);
const CustomSessionStorage = require('./utils/CustomSessionStorage');
const appUninstalledHandler = require('./webhooks/app_uninstalled');
const ordersCreateHandler = require('./webhooks/orders_create');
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
  hooks: {
    afterAuth: async ({ session }) => {
      await shopify.api.webhooks.register({ session });
      
      try {
        const client = new shopify.api.clients.Rest({ session });
        const response = await client.get({ path: 'shop' });
        const { email, name } = response.body.shop;

        const Business = require('./models/Business');
        await Business.findOneAndUpdate(
          { shopDomain: session.shop },
          {
            shopDomain: session.shop,
            shopifyAccessToken: session.accessToken,
            businessName: name,
            ownerEmail: email,
            isActive: true,
          },
          { upsert: true, new: true }
        );
      } catch (error) {
        console.error('Error in afterAuth hook:', error);
      }
    },
  },
  sessionStorage: new CustomSessionStorage(),
});

shopify.api.webhooks.addHandlers({
  APP_UNINSTALLED: {
    deliveryMethod: DeliveryMethod.Http,
    callbackUrl: '/api/webhooks',
    callback: appUninstalledHandler,
  },
  ORDERS_CREATE: {
    deliveryMethod: DeliveryMethod.Http,
    callbackUrl: '/api/webhooks',
    callback: ordersCreateHandler,
  },
});

module.exports = shopify;
