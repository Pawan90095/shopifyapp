const Business = require('../models/Business');
const BusinessSettings = require('../models/BusinessSettings');

const appUninstalledHandler = async (topic, shop, body) => {
  try {
    console.log(`App uninstalled by ${shop}`);
    await Business.findOneAndUpdate(
      { shopDomain: shop },
      { 
        status: 'inactive',
        isActive: false,
        'subscription.status': 'cancelled',
        uninstalledAt: new Date()
      }
    );
    
    // Optional: Delete settings or mark as archived
    // await BusinessSettings.deleteOne({ shopDomain: shop });
  } catch (error) {
    console.error(`Failed to handle APP_UNINSTALLED webhook for ${shop}:`, error);
  }
};

module.exports = appUninstalledHandler;