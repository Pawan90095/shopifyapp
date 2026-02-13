const { Session } = require('@shopify/shopify-api');
const SessionModel = require('../models/Session');

class CustomSessionStorage {
  async storeSession(session) {
    try {
      await SessionModel.findOneAndUpdate(
        { id: session.id },
        {
          id: session.id,
          content: JSON.stringify(session),
          shop: session.shop,
        },
        { upsert: true, new: true }
      );
      return true;
    } catch (error) {
      console.error('Error storing session:', error);
      return false;
    }
  }

  async loadSession(id) {
    try {
      const doc = await SessionModel.findOne({ id });
      if (!doc) return undefined;
      const sessionData = JSON.parse(doc.content);
      return new Session(sessionData);
    } catch (error) {
      console.error('Error loading session:', error);
      return undefined;
    }
  }

  async deleteSession(id) {
    try {
      await SessionModel.deleteOne({ id });
      return true;
    } catch (error) {
      console.error('Error deleting session:', error);
      return false;
    }
  }

  async deleteSessions(ids) {
    try {
      await SessionModel.deleteMany({ id: { $in: ids } });
      return true;
    } catch (error) {
      console.error('Error deleting sessions:', error);
      return false;
    }
  }

  async findSessionsByShop(shop) {
    try {
      const docs = await SessionModel.find({ shop });
      return docs.map((doc) => new Session(JSON.parse(doc.content)));
    } catch (error) {
      console.error('Error finding sessions by shop:', error);
      return [];
    }
  }
}

module.exports = CustomSessionStorage;