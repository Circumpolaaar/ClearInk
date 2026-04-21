import { buildApp } from './app.js';
import { config } from './config.js';
import { prisma } from './db.js';

const port = config.port;
const host = '0.0.0.0';

const app = buildApp();

const start = async () => {
  try {
    await app.listen({ port, host });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

start();

const shutdown = async () => {
  await app.close();
  await prisma.$disconnect();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
