import { createHash } from 'node:crypto';
import { NotificationOutbox } from './notification-outbox.model.js';
import { Job } from '../jobs/job.model.js';
import { User } from '../users/user.model.js';
import { DevelopmentEmailAdapter } from '../../integrations/email.adapter.js';

export function createEventKey(type, userId, jobId) {
  return createHash('sha256').update(`${type}:${userId}:${jobId}`).digest('hex');
}

export async function queueJobAlerts() {
  const users = await User.find({
    status: 'active',
    $or: [
      { 'alertPreferences.newJobs': true },
      { 'alertPreferences.deadlines': true }
    ]
  }).select('_id alertPreferences');

  const published = await Job.find({
    publicationStatus: 'published',
    verificationStatus: 'verified'
  }).select('_id title state applicationDeadline createdAt');

  let queued = 0;
  for (const user of users) {
    const states = user.alertPreferences.states || [];
    for (const job of published) {
      if (states.length && !states.includes(job.state)) continue;
      if (user.alertPreferences.newJobs) {
        const eventKey = createEventKey('new_job', user._id, job._id);
        const result = await NotificationOutbox.updateOne(
          { eventKey },
          { $setOnInsert: { eventKey, userId: user._id, jobId: job._id, type: 'new_job', dueAt: job.createdAt || new Date(), status: 'pending' } },
          { upsert: true }
        );
        queued += result.upsertedCount || 0;
      }
      if (user.alertPreferences.deadlines && job.applicationDeadline) {
        const eventKey = createEventKey('deadline', user._id, job._id);
        const result = await NotificationOutbox.updateOne(
          { eventKey },
          { $setOnInsert: { eventKey, userId: user._id, jobId: job._id, type: 'deadline', dueAt: new Date(`${job.applicationDeadline}T00:00:00.000Z`), status: 'pending' } },
          { upsert: true }
        );
        queued += result.upsertedCount || 0;
      }
    }
  }
  return queued;
}

export async function deliverPendingNotifications(adapter = new DevelopmentEmailAdapter()) {
  const pending = await NotificationOutbox.find({
    status: 'pending',
    dueAt: { $lte: new Date() }
  }).limit(100);

  let delivered = 0;
  for (const notification of pending) {
    notification.attempts += 1;
    try {
      const [user, job] = await Promise.all([
        User.findById(notification.userId).select('email'),
        Job.findById(notification.jobId).select('title officialNotificationUrl')
      ]);
      if (!user) throw new Error('Alert recipient no longer exists.');
      await adapter.send({
        to: user.email,
        subject: notification.type === 'deadline'
          ? `Application deadline: ${job?.title || 'Government job'}`
          : `New government job: ${job?.title || 'Government job'}`,
        text: job?.officialNotificationUrl
          ? `View the official notice: ${job.officialNotificationUrl}`
          : 'This notification is associated with an official recruitment notice.'
      });
      notification.status = 'sent';
      notification.sentAt = new Date();
      notification.lastError = undefined;
      delivered += 1;
    } catch (error) {
      notification.status = 'failed';
      notification.lastError = error.message.slice(0, 2000);
    }
    await notification.save();
  }
  return delivered;
}
