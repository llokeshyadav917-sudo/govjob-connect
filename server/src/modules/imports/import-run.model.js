import mongoose from 'mongoose';

const importRunSchema = new mongoose.Schema({
  source: { type: mongoose.Schema.Types.ObjectId, ref: 'Source', required: true },
  status: { type: String, enum: ['running', 'completed', 'failed'], required: true },
  startedAt: { type: Date, required: true, default: Date.now },
  endedAt: { type: Date },
  counts: {
    found: { type: Number, default: 0 },
    created: { type: Number, default: 0 },
    updated: { type: Number, default: 0 },
    skipped: { type: Number, default: 0 },
    invalid: { type: Number, default: 0 }
  },
  errorSummary: { type: String, trim: true, maxlength: 4000 },
  correlationId: { type: String, required: true, trim: true }
}, { timestamps: true });

importRunSchema.index({ source: 1, startedAt: -1 });

export const ImportRun = mongoose.models.ImportRun || mongoose.model('ImportRun', importRunSchema);
