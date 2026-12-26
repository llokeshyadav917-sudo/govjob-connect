import mongoose from 'mongoose';

const sourceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  jurisdiction: { type: String, enum: ['TS', 'AP', 'IN'], required: true },
  officialHost: { type: String, required: true, trim: true, lowercase: true },
  accessMode: { type: String, enum: ['manual', 'api', 'feed'], default: 'manual' },
  termsUrl: { type: String, trim: true },
  documentationUrl: { type: String, trim: true },
  feedUrl: { type: String, trim: true },
  apiKeyEnvName: { type: String, trim: true },
  cadenceMinutes: { type: Number, min: 5 },
  enabled: { type: Boolean, default: false },
  rateLimitPerHour: { type: Number, min: 1, default: 60 },
  lastSuccessfulCheckAt: { type: Date },
  lastError: { type: String, trim: true, maxlength: 2000 }
}, { timestamps: true });

sourceSchema.index({ officialHost: 1 });

export const Source = mongoose.models.Source || mongoose.model('Source', sourceSchema);
