import mongoose from 'mongoose';

const notificationOutboxSchema = new mongoose.Schema({
  eventKey: { type: String, required: true, unique: true, trim: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  type: { type: String, enum: ['new_job', 'deadline'], required: true },
  dueAt: { type: Date, required: true },
  status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
  attempts: { type: Number, default: 0 },
  lastError: { type: String, trim: true, maxlength: 2000 },
  sentAt: { type: Date }
}, { timestamps: true });

notificationOutboxSchema.index({ status: 1, dueAt: 1 });

export const NotificationOutbox = mongoose.models.NotificationOutbox ||
  mongoose.model('NotificationOutbox', notificationOutboxSchema);
