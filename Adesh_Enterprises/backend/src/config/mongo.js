const mongoose = require('mongoose');
require('dotenv').config();

async function connectMongoDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/adesh_enterprises';
  try {
    await mongoose.connect(uri);
    console.log('✅ MongoDB connected successfully');
  } catch (err) {
    console.error('⚠️ MongoDB connection warning:', err.message);
  }
}

module.exports = { connectMongoDB };
