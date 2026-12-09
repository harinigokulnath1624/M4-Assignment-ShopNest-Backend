require('dotenv').config();

const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const mongoose = require('mongoose');

const PORT = Number(process.env.PORT) || 5000;
let server;
let shuttingDown = false;

const validateEnvironment = () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is missing. Add it to your .env file.');
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing. Add a secure secret to your .env file.');
  if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters in production.');
  }
  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
};

const startServer = async () => {
  try {
    validateEnvironment();
    await connectDB();

    server = http.createServer(app);
    server.requestTimeout = Number(process.env.REQUEST_TIMEOUT_MS) || 30000;
    server.headersTimeout = Math.min(server.requestTimeout, 15000);
    server.keepAliveTimeout = 5000;

    server.listen(PORT, () => {
      console.log(`ShopNest API server listening on port ${PORT}.`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });

    server.on('error', (error) => {
      console.error('HTTP server error:', error.message);
      if (error.code === 'EADDRINUSE') process.exitCode = 1;
    });
  } catch (error) {
    console.error('Unable to start ShopNest API:', error.message);
    process.exitCode = 1;
    await mongoose.connection.close().catch(() => {});
  }
};

const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received. Shutting down gracefully...`);

  const forceExit = setTimeout(() => {
    console.error('Graceful shutdown timed out; forcing process exit.');
    process.exit(1);
  }, 10000);
  forceExit.unref();

  const closeDatabase = async () => {
    try {
      await mongoose.connection.close();
      clearTimeout(forceExit);
      process.exit(0);
    } catch (error) {
      console.error('Error closing MongoDB connection:', error.message);
      clearTimeout(forceExit);
      process.exit(1);
    }
  };

  if (!server || !server.listening) {
    closeDatabase();
    return;
  }

  server.close(closeDatabase);
  // Stop accepting new connections and close idle keep-alive sockets.
  if (typeof server.closeIdleConnections === 'function') server.closeIdleConnections();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
