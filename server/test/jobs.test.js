import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getJobStatus, listPublicJobs } from '../src/modules/jobs/jobs.service.js';
import { listJobsQuery } from '../src/modules/jobs/jobs.validation.js';

test('deadline status uses calendar dates and identifies missing deadlines', () => {
  assert.equal(getJobStatus('2026-12-24', '2026-12-25'), 'closed');
  assert.equal(getJobStatus('2026-12-31', '2026-12-25'), 'closing');
  assert.equal(getJobStatus('2027-01-05', '2026-12-25'), 'active');
  assert.equal(getJobStatus(undefined, '2026-12-25'), 'unknown');
});

test('job list query rejects invalid ranges and excessive page sizes', () => {
  assert.equal(listJobsQuery.safeParse({ from: '2026-02-30' }).success, false);
  assert.equal(listJobsQuery.safeParse({ from: '2026-12-20', to: '2026-12-19' }).success, false);
  assert.equal(listJobsQuery.safeParse({ limit: '101' }).success, false);
});

test('public job listing applies publication filters and bounded pagination', async () => {
  let capturedFilter;
  let capturedSkip;
  let capturedLimit;
  const query = {
    select() { return this; },
    sort() { return this; },
    skip(value) { capturedSkip = value; return this; },
    limit(value) { capturedLimit = value; return this; },
    lean: async () => [{
      _id: 'job-id',
      applicationDeadline: '2027-01-05',
      title: 'Public notice'
    }]
  };
  const JobModel = {
    find(filter) {
      capturedFilter = filter;
      return query;
    },
    countDocuments: async () => 1
  };

  const result = await listPublicJobs(JobModel, {
    page: 2,
    limit: 5,
    state: 'TS',
    sort: 'newest'
  }, new Date('2026-12-25T00:00:00.000Z'));

  assert.equal(capturedFilter.publicationStatus, 'published');
  assert.equal(capturedFilter.verificationStatus, 'verified');
  assert.equal(capturedFilter.state, 'TS');
  assert.equal(capturedSkip, 5);
  assert.equal(capturedLimit, 5);
  assert.equal(result.data[0].status, 'active');
  assert.deepEqual(result.meta, { page: 2, limit: 5, total: 1, pages: 1 });
});
