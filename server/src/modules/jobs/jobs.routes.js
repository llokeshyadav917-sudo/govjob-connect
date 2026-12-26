import { Router } from 'express';
import { z } from 'zod';
import { Job } from './job.model.js';
import { listJobsQuery } from './jobs.validation.js';
import { getPublicJobById, getPublicJobFacets, listPublicJobs } from './jobs.service.js';

export function createJobsRouter(JobModel = Job) {
  const router = Router();

  router.get('/facets', async (_req, res) => {
    res.json(await getPublicJobFacets(JobModel));
  });

  router.get('/', async (req, res) => {
    const parsed = listJobsQuery.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_QUERY',
          message: 'One or more query parameters are invalid.',
          details: z.flattenError(parsed.error).fieldErrors
        }
      });
    }
    res.json(await listPublicJobs(JobModel, parsed.data));
  });

  router.get('/:jobId', async (req, res) => {
    res.json(await getPublicJobById(JobModel, req.params.jobId));
  });

  return router;
}
