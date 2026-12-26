import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './shared/database.js';
import { deliverPendingNotifications, queueJobAlerts } from './modules/alerts/alerts.service.js';

async function start() {
  await connectDatabase(env.MONGODB_URI);
  console.log('JobSetu worker connected.');
  const intervalMinutes = Number.parseInt(process.env.ALERT_WORKER_INTERVAL_MINUTES || '60', 10);
  const intervalMs = Math.max(5, intervalMinutes) * 60 * 1000;
  const run = async () => {
    try {
      await queueJobAlerts();
      await deliverPendingNotifications();
    } catch (error) {
      console.error('Alert worker cycle failed:', error.message);
    }
  };
  await run();
  setInterval(run, intervalMs).unref();
}

async function shutdown(signal) {
  console.log(`${signal} received; stopping worker.`);
  await disconnectDatabase();
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

start().catch((error) => {
  console.error('Failed to start JobSetu worker:', error.message);
  process.exitCode = 1;
});
