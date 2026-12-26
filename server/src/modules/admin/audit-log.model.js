import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  actorId: { type: String, required: true, trim: true },
  action: { type: String, required: true, trim: true },
  targetType: { type: String, enum: ['Job', 'Source', 'ImportRun'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  before: { type: mongoose.Schema.Types.Mixed },
  after: { type: mongoose.Schema.Types.Mixed },
  requestId: { type: String, trim: true },
  occurredAt: { type: Date, required: true, default: Date.now }
}, { timestamps: false });

auditLogSchema.index({ targetType: 1, targetId: 1, occurredAt: -1 });
auditLogSchema.index({ actorId: 1, occurredAt: -1 });

export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
