const http = require('http');
const app = require('./app');
const { connect: connectDB }    = require('./config/db');
const { connect: connectRedis } = require('./config/redis');
const socketServer              = require('./sockets/index');
const { port }                  = require('./config/env');
const logger                    = require('./utils/logger');

const start = async () => {
  await connectDB();
  await connectRedis();

  const httpServer = http.createServer(app);

  // attach Socket.IO to the same HTTP server
  socketServer.init(httpServer);

  httpServer.listen(port, () => {
    logger.info(`DeskFlow server running on port ${port}`);
  });

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down gracefully`);
    httpServer.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

start();
