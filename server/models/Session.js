const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  content: { type: String, required: true },
  shop: { type: String, required: true },
});

module.exports = mongoose.model('Session', SessionSchema);