import { AppError } from '../../shared/errors.js';

const publicFields = [
  'organization',
  'department',
  'title',
  'state',
  'vacancyCount',
  'qualifications',
  'ageLimit',
  'ageRelaxation',
  'salary',
  'applicationFee',
  'selectionProcess',
  'importantDates',
  'releaseDate',
  'applicationDeadline',
  'officialNotificationUrl',
  'applicationUrl',
  'guidance'
].join(' ');

function indiaDateKey(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(dateKey, count) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function getJobStatus(deadline, today = indiaDateKey(new Date())) {
  if (!deadline) return 'unknown';
  if (deadline < today) return 'closed';
  if (deadline <= addDays(today, 7)) return 'closing';
  return 'active';
}

function buildFilter(query, today) {
  const filter = {
    publicationStatus: 'published',
    verificationStatus: 'verified'
  };

  if (query.state) filter.state = query.state;
  if (query.department) filter.department = query.department;
  if (query.qualification) filter.qualifications = query.qualification;
  if (query.keyword) filter.$text = { $search: query.keyword };
  if (query.from || query.to) {
    filter.releaseDate = {};
    if (query.from) filter.releaseDate.$gte = query.from;
    if (query.to) filter.releaseDate.$lte = query.to;
  }
  if (query.status === 'closed') {
    filter.applicationDeadline = { $lt: today };
  } else if (query.status === 'closing') {
    filter.applicationDeadline = { $gte: today, $lte: addDays(today, 7) };
  } else if (query.status === 'active') {
    filter.applicationDeadline = { $gt: addDays(today, 7) };
  }

  return filter;
}

export async function listPublicJobs(JobModel, query, now = new Date()) {
  const today = indiaDateKey(now);
  const filter = buildFilter(query, today);
  const skip = (query.page - 1) * query.limit;
  const [jobs, total] = await Promise.all([
    JobModel.find(filter)
      .select(publicFields)
      .sort(query.sort === 'deadline' ? { applicationDeadline: 1, releaseDate: -1 } : { releaseDate: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    JobModel.countDocuments(filter)
  ]);

  return {
    data: jobs.map((job) => ({ ...job, status: getJobStatus(job.applicationDeadline, today) })),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit)
    }
  };
}

export async function getPublicJobById(JobModel, id) {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    throw new AppError(400, 'INVALID_JOB_ID', 'The job ID is invalid.');
  }

  const job = await JobModel.findOne({
    _id: id,
    publicationStatus: 'published',
    verificationStatus: 'verified'
  }).select(publicFields).lean();

  if (!job) throw new AppError(404, 'JOB_NOT_FOUND', 'The job was not found.');
  return { data: { ...job, status: getJobStatus(job.applicationDeadline) } };
}

export async function getPublicJobFacets(JobModel) {
  const facets = await JobModel.aggregate([
    { $match: { publicationStatus: 'published', verificationStatus: 'verified' } },
    {
      $group: {
        _id: null,
        states: { $addToSet: '$state' },
        departments: { $addToSet: '$department' }
      }
    },
    { $project: { _id: 0, states: 1, departments: 1 } }
  ]);

  const result = facets[0] || { states: [], departments: [] };
  return {
    data: {
      states: result.states.sort(),
      departments: result.departments.filter(Boolean).sort()
    }
  };
}
