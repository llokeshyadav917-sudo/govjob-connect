import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin } from '../../middleware/admin-auth.js';
import { createAuthRateLimiter } from '../../middleware/rate-limit.js';
import { Job } from '../jobs/job.model.js';
import { AuditLog } from './audit-log.model.js';
import { Source } from '../sources/source.model.js';
import { ImportRun } from '../imports/import-run.model.js';
import { runSourceCheck } from '../../integrations/import.service.js';
import { createSourceAdapter } from '../../integrations/registry.js';
import { adminActionSchema, jobMutationSchema } from './admin.validation.js';

function sendValidation(res, parsed) {
  return res.status(400).json({
    error: {
      code: 'INVALID_REQUEST',
      message: 'One or more fields are invalid.',
      details: z.flattenError(parsed.error).fieldErrors
    }
  });
}

export function createAdminJobsRouter(JobModel = Job, AuditModel = AuditLog) {
  const router = Router();
  router.use(requireAdmin);
  router.use(createAuthRateLimiter());

  async function writeAudit(req, action, job, before = null) {
    await AuditModel.create({
      actorId: req.admin.id,
      action,
      targetType: 'Job',
      targetId: job._id,
      before,
      after: job.toObject(),
      requestId: req.id
    });
  }

  router.get('/jobs', async (req, res) => {
    const status = req.query.status;
    const allowed = ['draft', 'pending_review', 'published', 'rejected', 'expired'];
    const filter = status && allowed.includes(status) ? { publicationStatus: status } : {};
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const [jobs, total] = await Promise.all([
      JobModel.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      JobModel.countDocuments(filter)
    ]);
    res.json({ data: jobs, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  });

  router.post('/jobs', async (req, res) => {
    const parsed = jobMutationSchema.safeParse(req.body);
    if (!parsed.success) return sendValidation(res, parsed);
    const job = await JobModel.create({
      ...parsed.data,
      publicationStatus: 'draft',
      verificationStatus: 'unverified'
    });
    await writeAudit(req, 'job.created', job);
    res.status(201).json({ data: job });
  });

  router.patch('/jobs/:jobId', async (req, res) => {
    const parsed = jobMutationSchema.safeParse(req.body);
    if (!parsed.success) return sendValidation(res, parsed);
    const before = await JobModel.findById(req.params.jobId);
    if (!before) return res.status(404).json({ error: { code: 'JOB_NOT_FOUND', message: 'The job was not found.' } });
    const after = await JobModel.findByIdAndUpdate(req.params.jobId, parsed.data, {
      new: true,
      runValidators: true
    });
    await writeAudit(req, 'job.updated', after, before.toObject());
    res.json({ data: after });
  });

  router.delete('/jobs/:jobId', async (req, res) => {
    const before = await JobModel.findById(req.params.jobId);
    if (!before) return res.status(404).json({ error: { code: 'JOB_NOT_FOUND', message: 'The job was not found.' } });
    before.archivedAt = new Date();
    before.publicationStatus = 'expired';
    await before.save();
    await writeAudit(req, 'job.archived', before);
    res.status(204).end();
  });

  router.post('/jobs/:jobId/verify', async (req, res) => {
    const parsed = adminActionSchema.safeParse(req.body);
    if (!parsed.success) return sendValidation(res, parsed);
    const before = await JobModel.findById(req.params.jobId);
    if (!before) return res.status(404).json({ error: { code: 'JOB_NOT_FOUND', message: 'The job was not found.' } });
    const previous = before.toObject();
    before.verificationStatus = 'verified';
    before.publicationStatus = 'pending_review';
    before.verification = {
      reviewedBy: req.admin.id,
      reviewedAt: new Date(),
      note: parsed.data.note
    };
    await before.save();
    await writeAudit(req, 'job.verified', before, previous);
    res.json({ data: before });
  });

  router.post('/jobs/:jobId/publish', async (req, res) => {
    const parsed = adminActionSchema.safeParse(req.body);
    if (!parsed.success) return sendValidation(res, parsed);
    const before = await JobModel.findById(req.params.jobId);
    if (!before) return res.status(404).json({ error: { code: 'JOB_NOT_FOUND', message: 'The job was not found.' } });
    if (before.verificationStatus !== 'verified') {
      return res.status(409).json({ error: { code: 'JOB_NOT_VERIFIED', message: 'The job must be verified before publication.' } });
    }
    const previous = before.toObject();
    before.publicationStatus = 'published';
    before.publishedAt = new Date();
    await before.save();
    await writeAudit(req, 'job.published', before, previous);
    res.json({ data: before });
  });

  router.post('/jobs/:jobId/reject', async (req, res) => {
    const parsed = adminActionSchema.safeParse(req.body);
    if (!parsed.success) return sendValidation(res, parsed);
    const before = await JobModel.findById(req.params.jobId);
    if (!before) return res.status(404).json({ error: { code: 'JOB_NOT_FOUND', message: 'The job was not found.' } });
    const previous = before.toObject();
    before.publicationStatus = 'rejected';
    before.rejectedAt = new Date();
    await before.save();
    await writeAudit(req, 'job.rejected', before, previous);
    res.json({ data: before });
  });

  router.get('/sources', async (_req, res) => {
    res.json({ data: await Source.find().sort({ name: 1 }).lean() });
  });

  router.patch('/sources/:sourceId', async (req, res) => {
    const allowed = ['name', 'jurisdiction', 'officialHost', 'accessMode', 'termsUrl', 'documentationUrl', 'feedUrl', 'apiKeyEnvName', 'cadenceMinutes', 'enabled', 'rateLimitPerHour'];
    const update = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) update[key] = req.body[key];
    }
    const source = await Source.findByIdAndUpdate(req.params.sourceId, update, { new: true, runValidators: true });
    if (!source) return res.status(404).json({ error: { code: 'SOURCE_NOT_FOUND', message: 'The source was not found.' } });
    res.json({ data: source });
  });

  router.get('/import-runs', async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const filter = req.query.source ? { source: req.query.source } : {};
    const [runs, total] = await Promise.all([
      ImportRun.find(filter).sort({ startedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ImportRun.countDocuments(filter)
    ]);
    res.json({ data: runs, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  });

  router.post('/sources/:sourceId/check', async (req, res) => {
    const result = await runSourceCheck(req.params.sourceId, createSourceAdapter);
    if (result.error === 'SOURCE_NOT_FOUND') {
      return res.status(404).json({ error: { code: 'SOURCE_NOT_FOUND', message: 'The source was not found.' } });
    }
    if (result.error === 'SOURCE_DISABLED') {
      return res.status(409).json({ error: { code: 'SOURCE_DISABLED', message: 'Enable the source before running a check.' } });
    }
    if (result.error) {
      return res.status(502).json({ error: { code: 'IMPORT_FAILED', message: 'The source check failed.', details: result.error } });
    }
    res.status(202).json({ data: result.run });
  });

  return router;
}
