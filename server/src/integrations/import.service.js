import { createHash, randomUUID } from 'node:crypto';
import { ImportRun } from '../modules/imports/import-run.model.js';
import { Job } from '../modules/jobs/job.model.js';
import { Source } from '../modules/sources/source.model.js';

export function createImportIdentity(sourceId, notificationId) {
  return createHash('sha256')
    .update(`${sourceId}:${notificationId}`)
    .digest('hex');
}

export async function runSourceCheck(sourceId, adapterFactory) {
  const source = await Source.findById(sourceId);
  if (!source) return { error: 'SOURCE_NOT_FOUND' };
  if (!source.enabled) return { error: 'SOURCE_DISABLED' };

  const correlationId = randomUUID();
  const run = await ImportRun.create({
    source: source._id,
    status: 'running',
    correlationId
  });

  try {
    const records = await adapterFactory(source).check();
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let invalid = 0;

    for (const record of records) {
      if (!record.notificationId || !record.title || !record.organization || !record.officialNotificationUrl) {
        invalid += 1;
        continue;
      }

      const identity = createImportIdentity(source._id, record.notificationId);
      const existing = await Job.findOne({ importIdentity: identity });
      if (existing) {
        skipped += 1;
        continue;
      }

      await Job.create({
        ...record,
        importIdentity: identity,
        sourceReferences: [{
          sourceId: source._id,
          sourceUrl: record.officialNotificationUrl,
          sourceHost: source.officialHost,
          notificationId: record.notificationId
        }],
        publicationStatus: 'pending_review',
        verificationStatus: 'unverified'
      });
      created += 1;
    }

    run.status = 'completed';
    run.endedAt = new Date();
    run.counts = { found: records.length, created, updated, skipped, invalid };
    await run.save();
    source.lastSuccessfulCheckAt = new Date();
    source.lastError = undefined;
    await source.save();
    return { run, counts: run.counts };
  } catch (error) {
    run.status = 'failed';
    run.endedAt = new Date();
    run.errorSummary = error.message.slice(0, 4000);
    await run.save();
    source.lastError = run.errorSummary;
    await source.save();
    return { run, error: run.errorSummary };
  }
}
