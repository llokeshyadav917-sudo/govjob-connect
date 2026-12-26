import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { Job } from '../jobs/job.model.js';
import { SavedJob } from './saved-job.model.js';

export function createSavedJobsRouter(SavedJobModel = SavedJob, JobModel = Job) {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req, res) => {
    const saved = await SavedJobModel.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
    const jobIds = saved.map((item) => item.jobId);
    const jobs = await JobModel.find({
      _id: { $in: jobIds },
      publicationStatus: 'published',
      verificationStatus: 'verified'
    }).lean();
    res.json({ data: jobs });
  });

  router.put('/:jobId', async (req, res) => {
    if (!/^[a-f\d]{24}$/i.test(req.params.jobId)) {
      return res.status(400).json({ error: { code: 'INVALID_JOB_ID', message: 'The job ID is invalid.' } });
    }
    const job = await JobModel.findOne({
      _id: req.params.jobId,
      publicationStatus: 'published',
      verificationStatus: 'verified'
    }).select('_id');
    if (!job) return res.status(404).json({ error: { code: 'JOB_NOT_FOUND', message: 'The saved job was not found.' } });
    await SavedJobModel.updateOne(
      { userId: req.user.id, jobId: job._id },
      { $setOnInsert: { userId: req.user.id, jobId: job._id } },
      { upsert: true }
    );
    res.status(201).json({ data: { jobId: String(job._id), saved: true } });
  });

  router.delete('/:jobId', async (req, res) => {
    if (!/^[a-f\d]{24}$/i.test(req.params.jobId)) {
      return res.status(400).json({ error: { code: 'INVALID_JOB_ID', message: 'The job ID is invalid.' } });
    }
    await SavedJobModel.deleteOne({ userId: req.user.id, jobId: req.params.jobId });
    res.status(204).end();
  });
  return router;
}
