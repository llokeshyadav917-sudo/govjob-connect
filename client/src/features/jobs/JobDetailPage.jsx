import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorState from '../../components/ErrorState.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import { formatDate, formatState, getJson } from '../../lib/api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { authRequest } from '../auth/authApi.js';

function DetailSection({ title, children }) {
  return <section className="detail-section"><h2>{title}</h2>{children}</section>;
}

function DetailListSection({ title, items }) {
  if (!items?.length) return null;
  return <DetailSection title={title}><ul>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></DetailSection>;
}

function DetailRow({ label, value }) {
  if (value == null || value === '') return null;
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

export default function JobDetailPage() {
  const { jobId } = useParams();
  const { accessToken } = useAuth();
  const [job, setJob] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setJob(null);
    setError('');
    getJson(`/jobs/${encodeURIComponent(jobId)}`, { signal: controller.signal })
      .then((result) => setJob(result.data))
      .catch((loadError) => {
        if (loadError.name !== 'AbortError') setError(loadError.message);
      });
    return () => controller.abort();
  }, [jobId, reloadKey]);

  if (error) {
    return <section className="content-section"><ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} /><Link className="text-link" to="/">Back to notifications</Link></section>;
  }
  if (!job) return <LoadingState label="Loading job details..." />;

  const saveJob = async () => {
    if (!accessToken) {
      setSaveMessage('Sign in to save this job.');
      return;
    }
    try {
      const response = await fetch(`/api/v1/users/me/saved-jobs/${encodeURIComponent(jobId)}`, {
        method: 'PUT',
        headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` }
      });
      if (!response.ok) throw new Error('Unable to save this job.');
      setSaveMessage('Job saved to your dashboard.');
    } catch (saveError) {
      setSaveMessage(saveError.message);
    }
  };

  const age = job.ageLimit?.minimum != null || job.ageLimit?.maximum != null
    ? `${job.ageLimit.minimum ?? '—'}–${job.ageLimit.maximum ?? '—'} years`
    : null;
  const applicationFees = job.applicationFee?.filter((fee) => fee.category || fee.amount || fee.notes) || [];
  const importantDates = job.importantDates?.filter((item) => item.label || item.date) || [];
  const hasOverview = job.vacancyCount != null || job.releaseDate || job.applicationDeadline ||
    age || job.ageRelaxation || job.salary;

  return (
    <article className="content-section job-detail">
      <Link className="back-link" to="/">← All notifications</Link>
      <p className={`eyebrow job-detail-state ${job.state === 'TS' ? 'state-text-ts' : job.state === 'AP' ? 'state-text-ap' : ''}`}>
        {formatState(job.state)}{job.department ? ` · ${job.department}` : ''}
      </p>
      <h1>{job.title}</h1>
      <p className="job-organization">{job.organization}</p>
      <p className="verification-note"><span className="verified-badge"><span aria-hidden="true">✓</span> Verified</span> Details are verified against the official notice. Confirm final requirements and dates with the recruiting authority.</p>
      <div className="official-links">
        <a className="button button-primary" href={job.officialNotificationUrl} target="_blank" rel="noopener noreferrer">Official notification</a>
        {job.applicationUrl && <a className="button button-secondary" href={job.applicationUrl} target="_blank" rel="noopener noreferrer">Official application site</a>}
        <button className="button button-secondary" type="button" onClick={saveJob}>Save job</button>
      </div>
      {saveMessage && <p className="verification-note" role="status">{saveMessage}</p>}

      <div className="detail-grid">
        {hasOverview && (
          <DetailSection title="Recruitment overview">
            <dl className="detail-list">
              <DetailRow label="Vacancies" value={job.vacancyCount} />
              <DetailRow label="Released" value={job.releaseDate ? formatDate(job.releaseDate) : null} />
              <DetailRow label="Application deadline" value={job.applicationDeadline ? formatDate(job.applicationDeadline) : null} />
              <DetailRow label="Age limit" value={age} />
              <DetailRow label="Age relaxation" value={job.ageRelaxation} />
              <DetailRow label="Salary / pay scale" value={job.salary} />
            </dl>
          </DetailSection>
        )}
        <DetailListSection title="Educational qualifications" items={job.qualifications} />
        {applicationFees.length > 0 && (
          <DetailSection title="Application fee">
            <ul>{applicationFees.map((fee, index) => <li key={`${fee.category}-${index}`}>{[fee.category, fee.amount, fee.notes].filter(Boolean).join(' — ')}</li>)}</ul>
          </DetailSection>
        )}
        <DetailListSection title="Selection process" items={job.selectionProcess} />
        {importantDates.length > 0 && (
          <DetailSection title="Important dates">
            <ul>{importantDates.map((item, index) => <li key={`${item.label}-${index}`}>{[item.label, item.date ? formatDate(item.date) : null].filter(Boolean).join(': ')}</li>)}</ul>
          </DetailSection>
        )}
        {(job.guidance?.eligibility?.length || job.guidance?.requiredDocuments?.length || job.guidance?.steps?.length) ? (
          <DetailSection title="Eligibility and application guidance">
            {job.guidance?.eligibility?.length > 0 && <><h3>Eligibility</h3><ul>{job.guidance.eligibility.map((item, index) => <li key={`eligibility-${index}`}>{item}</li>)}</ul></>}
            {job.guidance?.requiredDocuments?.length > 0 && <><h3>Required documents</h3><ul>{job.guidance.requiredDocuments.map((item, index) => <li key={`document-${index}`}>{item}</li>)}</ul></>}
            {job.guidance?.steps?.length > 0 && <><h3>Application steps</h3><ul>{job.guidance.steps.map((item, index) => <li key={`step-${index}`}>{item}</li>)}</ul></>}
          </DetailSection>
        ) : null}
      </div>
    </article>
  );
}
