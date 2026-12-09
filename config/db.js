const mongoose = require('mongoose');

/** Connect to MongoDB before the HTTP server starts accepting requests. */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is missing. Add it to your .env file.');
  }

  mongoose.connection.on('connected', () => {
    console.log('MongoDB connection established.');
  });

  mongoose.connection.on('disconnected', () => {
    console.error('MongoDB connection lost. Mongoose will attempt to reconnect.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB connection restored.');
  });

  mongoose.connection.on('error', (error) => {
    console.error('MongoDB connection error:', error.message);
  });

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });
};

module.exports = connectDB;
