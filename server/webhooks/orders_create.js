const { FraudDetectionService } = require('../services/FraudDetectionService');

const ordersCreateHandler = async (topic, shop, body) => {
  try {
    const order = JSON.parse(body);
    const service = new FraudDetectionService();
    const analysis = await service.analyzeOrder(order);
    
    console.log(`Order ${order.id} analyzed for ${shop}: Risk ${analysis.risk} (Score: ${analysis.score})`);
    
    // TODO: Save order analysis to database when Order model is implemented
  } catch (error) {
    console.error(`Failed to handle ORDERS_CREATE webhook for ${shop}:`, error);
  }
};

module.exports = ordersCreateHandler;