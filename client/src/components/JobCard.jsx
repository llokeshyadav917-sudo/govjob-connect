import { Link } from 'react-router-dom';
import { formatDate, formatState } from '../lib/api.js';

const statusLabel = {
  active: 'Open',
  closing: 'Closing Soon',
  closed: 'Closed',
  unknown: 'Deadline not stated'
};

export default function JobCard({ job }) {
  const stateClass = job.state === 'TS' ? 'state-tag-ts' : job.state === 'AP' ? 'state-tag-ap' : '';
  const deadlineLabel = job.status === 'closing'
    ? 'Closing soon'
    : job.status === 'closed'
      ? 'Closed'
      : job.status === 'active'
        ? 'Open'
        : 'Deadline not stated';

  return (
    <article className="job-card">
      <div className="job-card-topline">
        <span className={`state-tag ${stateClass}`}>{formatState(job.state)}</span>
        <span className={`status-tag status-${job.status || 'unknown'}`}>{statusLabel[job.status] || statusLabel.unknown}</span>
      </div>
      <h2><Link to={`/jobs/${job._id}`}>{job.title}</Link></h2>
      <p className="job-organization">{job.organization}{job.department ? ` · ${job.department}` : ''}</p>
      <dl className="job-meta">
        {job.vacancyCount != null && <div><dt>Vacancies</dt><dd>{job.vacancyCount}</dd></div>}
        {job.releaseDate && <div><dt>Released</dt><dd>{formatDate(job.releaseDate)}</dd></div>}
        <div className={`job-deadline${job.status === 'closing' ? ' job-deadline-closing' : ''}`}>
          <dt>Application deadline</dt>
          <dd>{formatDate(job.applicationDeadline)}</dd>
          <span className={`deadline-status status-${job.status || 'unknown'}`}>{deadlineLabel}</span>
        </div>
      </dl>
      <div className="job-card-footer">
        <span className="verified-badge"><span aria-hidden="true">✓</span> Verified</span>
        <Link className="text-link" to={`/jobs/${job._id}`}>View details <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}
