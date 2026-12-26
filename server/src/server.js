import { env } from './config/env.js';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './shared/database.js';

const app = createApp();
let server;

async function start() {
  await connectDatabase(env.MONGODB_URI);
  server = app.listen(env.PORT, () => {
    console.log(`JobSetu API listening on port ${env.PORT}`);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received; shutting down.`);
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
  await disconnectDatabase();
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

start().catch((error) => {
  console.error('Failed to start JobSetu API:', error.message);
  process.exitCode = 1;
});
