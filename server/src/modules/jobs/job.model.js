import mongoose from 'mongoose';

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

const evidenceSchema = new mongoose.Schema({
  fieldPath: { type: String, required: true, trim: true },
  sourceUrl: { type: String, required: true, trim: true },
  citation: { type: String, trim: true, maxlength: 1000 },
  capturedAt: { type: Date, required: true, default: Date.now },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date }
}, { _id: false });

const jobSchema = new mongoose.Schema({
  organization: { type: String, required: true, trim: true },
  department: { type: String, trim: true },
  title: { type: String, required: true, trim: true },
  state: { type: String, enum: ['TS', 'AP'], required: true },
  vacancyCount: { type: Number, min: 0 },
  qualifications: [{ type: String, trim: true }],
  ageLimit: {
    minimum: { type: Number, min: 0 },
    maximum: { type: Number, min: 0 }
  },
  ageRelaxation: { type: String, trim: true },
  salary: { type: String, trim: true },
  applicationFee: [{
    category: { type: String, trim: true },
    amount: { type: String, trim: true },
    notes: { type: String, trim: true }
  }],
  selectionProcess: [{ type: String, trim: true }],
  importantDates: [{
    label: { type: String, trim: true },
    date: { type: String, match: dateOnlyPattern }
  }],
  releaseDate: { type: String, match: dateOnlyPattern },
  applicationDeadline: { type: String, match: dateOnlyPattern },
  officialNotificationUrl: { type: String, required: true },
  applicationUrl: { type: String },
  guidance: {
    eligibility: [{ type: String, trim: true }],
    requiredDocuments: [{ type: String, trim: true }],
    steps: [{ type: String, trim: true }]
  },
  publicationStatus: {
    type: String,
    enum: ['draft', 'pending_review', 'published', 'rejected', 'expired'],
    default: 'draft'
  },
  verificationStatus: {
    type: String,
    enum: ['unverified', 'verified'],
    default: 'unverified'
  },
  sourceReferences: [{
    sourceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Source' },
    sourceUrl: { type: String, required: true, trim: true },
    sourceHost: { type: String, trim: true },
    notificationId: { type: String, trim: true }
  }],
  importIdentity: { type: String, trim: true, sparse: true, unique: true },
  evidence: [evidenceSchema],
  verification: {
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    note: { type: String, trim: true, maxlength: 2000 }
  },
  publishedAt: { type: Date },
  rejectedAt: { type: Date },
  archivedAt: { type: Date }
}, { timestamps: true });

jobSchema.index({ publicationStatus: 1, verificationStatus: 1, releaseDate: -1 });
jobSchema.index({ title: 'text', organization: 'text', department: 'text' });

export const Job = mongoose.models.Job || mongoose.model('Job', jobSchema);
