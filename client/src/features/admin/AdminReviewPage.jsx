import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatState } from '../../lib/api.js';
import { useAuth } from '../auth/AuthContext.jsx';

const statuses = ['draft', 'pending_review', 'published', 'rejected', 'expired'];

const emptyForm = {
  organization: '',
  department: '',
  title: '',
  state: 'TS',
  vacancyCount: '',
  qualifications: '',
  ageMinimum: '',
  ageMaximum: '',
  ageRelaxation: '',
  salary: '',
  applicationFee: '',
  selectionProcess: '',
  importantDates: '',
  releaseDate: '',
  applicationDeadline: '',
  officialNotificationUrl: '',
  applicationUrl: '',
  eligibility: '',
  requiredDocuments: '',
  applicationSteps: '',
  sourceReferences: '',
  evidence: ''
};

function lines(value) {
  return value.split('\n').map((line) => line.trim()).filter(Boolean);
}

function formFromJob(job) {
  return {
    organization: job.organization || '',
    department: job.department || '',
    title: job.title || '',
    state: job.state || 'TS',
    vacancyCount: job.vacancyCount ?? '',
    qualifications: (job.qualifications || []).join('\n'),
    ageMinimum: job.ageLimit?.minimum ?? '',
    ageMaximum: job.ageLimit?.maximum ?? '',
    ageRelaxation: job.ageRelaxation || '',
    salary: job.salary || '',
    applicationFee: (job.applicationFee || []).map((fee) => [fee.category, fee.amount, fee.notes].filter(Boolean).join(' | ')).join('\n'),
    selectionProcess: (job.selectionProcess || []).join('\n'),
    importantDates: (job.importantDates || []).map((item) => `${item.label} | ${item.date}`).join('\n'),
    releaseDate: job.releaseDate || '',
    applicationDeadline: job.applicationDeadline || '',
    officialNotificationUrl: job.officialNotificationUrl || '',
    applicationUrl: job.applicationUrl || '',
    eligibility: (job.guidance?.eligibility || []).join('\n'),
    requiredDocuments: (job.guidance?.requiredDocuments || []).join('\n'),
    applicationSteps: (job.guidance?.steps || []).join('\n'),
    sourceReferences: (job.sourceReferences || []).map((reference) => `${reference.sourceUrl}${reference.notificationId ? ` | ${reference.notificationId}` : ''}`).join('\n'),
    evidence: (job.evidence || []).map((item) => `${item.fieldPath} | ${item.sourceUrl}${item.citation ? ` | ${item.citation}` : ''}`).join('\n')
  };
}

function payloadFromForm(form) {
  const payload = {
    organization: form.organization.trim(),
    title: form.title.trim(),
    state: form.state,
    officialNotificationUrl: form.officialNotificationUrl.trim()
  };
  if (form.department.trim()) payload.department = form.department.trim();
  if (form.vacancyCount !== '') payload.vacancyCount = Number(form.vacancyCount);
  if (form.qualifications.trim()) payload.qualifications = lines(form.qualifications);
  if (form.ageMinimum !== '' || form.ageMaximum !== '') {
    payload.ageLimit = {};
    if (form.ageMinimum !== '') payload.ageLimit.minimum = Number(form.ageMinimum);
    if (form.ageMaximum !== '') payload.ageLimit.maximum = Number(form.ageMaximum);
  }
  if (form.ageRelaxation.trim()) payload.ageRelaxation = form.ageRelaxation.trim();
  if (form.salary.trim()) payload.salary = form.salary.trim();
  if (form.applicationFee.trim()) {
    payload.applicationFee = lines(form.applicationFee).map((line) => {
      const [category = '', amount = '', notes = ''] = line.split('|').map((part) => part.trim());
      return { category, amount, notes };
    });
  }
  if (form.selectionProcess.trim()) payload.selectionProcess = lines(form.selectionProcess);
  if (form.importantDates.trim()) {
    payload.importantDates = lines(form.importantDates).map((line) => {
      const [label = '', date = ''] = line.split('|').map((part) => part.trim());
      return { label, date };
    });
  }
  if (form.releaseDate) payload.releaseDate = form.releaseDate;
  if (form.applicationDeadline) payload.applicationDeadline = form.applicationDeadline;
  if (form.applicationUrl.trim()) payload.applicationUrl = form.applicationUrl.trim();
  const guidance = {};
  if (form.eligibility.trim()) guidance.eligibility = lines(form.eligibility);
  if (form.requiredDocuments.trim()) guidance.requiredDocuments = lines(form.requiredDocuments);
  if (form.applicationSteps.trim()) guidance.steps = lines(form.applicationSteps);
  if (Object.keys(guidance).length) payload.guidance = guidance;
  if (form.sourceReferences.trim()) {
    payload.sourceReferences = lines(form.sourceReferences).map((line) => {
      const [sourceUrl = '', notificationId = ''] = line.split('|').map((part) => part.trim());
      return { sourceUrl, ...(notificationId ? { notificationId } : {}) };
    });
  }
  if (form.evidence.trim()) {
    payload.evidence = lines(form.evidence).map((line) => {
      const [fieldPath = '', sourceUrl = '', citation = ''] = line.split('|').map((part) => part.trim());
      return { fieldPath, sourceUrl, ...(citation ? { citation } : {}) };
    });
  }
  return payload;
}

async function adminRequest(path, token, options = {}) {
  const response = await fetch(`/api/v1/admin${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    }
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const validation = Object.entries(body?.error?.details || {})
      .flatMap(([field, errors]) => errors.map((message) => `${field}: ${message}`))
      .join(' ');
    throw new Error(validation || body?.error?.message || 'The admin request failed.');
  }
  return body;
}

function JobEditor({ job, saving, onCancel, onSave }) {
  const [form, setForm] = useState(() => job ? formFromJob(job) : emptyForm);
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    onSave(payloadFromForm(form));
  };

  return (
    <form className="admin-editor" onSubmit={submit}>
      <div className="admin-editor-heading">
        <div>
          <p className="eyebrow">{job ? 'Update record' : 'New record'}</p>
          <h2>{job ? 'Edit notification' : 'Create notification'}</h2>
        </div>
        <button className="button button-secondary" type="button" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
      <p className="admin-help">New notifications are saved as draft and remain private until they are verified and published.</p>
      <div className="admin-form-grid">
        <label>Job title<input name="title" value={form.title} onChange={update} maxLength="300" required /></label>
        <label>Organization<input name="organization" value={form.organization} onChange={update} maxLength="300" required /></label>
        <label>Department<input name="department" value={form.department} onChange={update} maxLength="300" /></label>
        <label>State
          <select name="state" value={form.state} onChange={update} required>
            <option value="TS">Telangana</option>
            <option value="AP">Andhra Pradesh</option>
          </select>
        </label>
        <label>Vacancies<input name="vacancyCount" type="number" min="0" step="1" value={form.vacancyCount} onChange={update} /></label>
        <label>Salary / pay scale<input name="salary" value={form.salary} onChange={update} maxLength="1000" /></label>
        <label>Minimum age<input name="ageMinimum" type="number" min="0" step="1" value={form.ageMinimum} onChange={update} /></label>
        <label>Maximum age<input name="ageMaximum" type="number" min="0" step="1" value={form.ageMaximum} onChange={update} /></label>
        <label>Release date<input name="releaseDate" type="date" value={form.releaseDate} onChange={update} /></label>
        <label>Application deadline<input name="applicationDeadline" type="date" value={form.applicationDeadline} onChange={update} /></label>
        <label className="admin-form-wide">Official notification URL<input name="officialNotificationUrl" type="url" value={form.officialNotificationUrl} onChange={update} required /></label>
        <label className="admin-form-wide">Official application URL<input name="applicationUrl" type="url" value={form.applicationUrl} onChange={update} /></label>
        <label>Age relaxation<input name="ageRelaxation" value={form.ageRelaxation} onChange={update} maxLength="1000" /></label>
        <label>Qualifications <span className="field-hint">One item per line</span><textarea name="qualifications" value={form.qualifications} onChange={update} rows="3" /></label>
        <label>Selection process <span className="field-hint">One item per line</span><textarea name="selectionProcess" value={form.selectionProcess} onChange={update} rows="3" /></label>
        <label>Application fees <span className="field-hint">One per line: category | amount | notes</span><textarea name="applicationFee" value={form.applicationFee} onChange={update} rows="3" /></label>
        <label>Important dates <span className="field-hint">One per line: label | YYYY-MM-DD</span><textarea name="importantDates" value={form.importantDates} onChange={update} rows="3" /></label>
        <label>Eligibility guidance <span className="field-hint">One item per line</span><textarea name="eligibility" value={form.eligibility} onChange={update} rows="3" /></label>
        <label>Required documents <span className="field-hint">One item per line</span><textarea name="requiredDocuments" value={form.requiredDocuments} onChange={update} rows="3" /></label>
        <label>Application steps <span className="field-hint">One item per line</span><textarea name="applicationSteps" value={form.applicationSteps} onChange={update} rows="3" /></label>
        <label>Additional source references <span className="field-hint">One per line: URL | notification ID</span><textarea name="sourceReferences" value={form.sourceReferences} onChange={update} rows="3" /></label>
        <label>Field evidence <span className="field-hint">One per line: field path | source URL | citation</span><textarea name="evidence" value={form.evidence} onChange={update} rows="3" /></label>
      </div>
      <div className="admin-editor-actions">
        <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : job ? 'Save changes' : 'Create draft'}</button>
        <button className="button button-secondary" type="button" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}

export default function AdminReviewPage() {
  const { accessToken, user } = useAuth();
  const [status, setStatus] = useState('pending_review');
  const [jobs, setJobs] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeJob, setActiveJob] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [busyJobId, setBusyJobId] = useState('');
  const isAdmin = user?.role === 'admin' && Boolean(accessToken);

  const loadJobs = useCallback(async ({ clearMessage = true, nextStatus = status } = {}) => {
    if (!isAdmin) {
      setError('Sign in with an administrator account to manage notifications.');
      return;
    }
    setLoading(true);
    setError('');
    if (clearMessage) setMessage('');
    try {
      const result = await adminRequest(`/jobs?status=${nextStatus}&limit=100`, accessToken);
      setJobs(result.data);
    } catch (loadError) {
      setError(loadError.message);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [accessToken, isAdmin, status]);

  const saveJob = async (payload) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (activeJob) {
        await adminRequest(`/jobs/${encodeURIComponent(activeJob._id)}`, accessToken, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
        setMessage('Notification changes saved.');
      } else {
        await adminRequest('/jobs', accessToken, {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        setMessage('Draft notification created.');
      }
      setActiveJob(null);
      setIsCreating(false);
      if (!activeJob) setStatus('draft');
      await loadJobs({ clearMessage: false, nextStatus: activeJob ? status : 'draft' });
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const performAction = async (jobId, action) => {
    setBusyJobId(jobId);
    setError('');
    setMessage('');
    try {
      await adminRequest(`/jobs/${encodeURIComponent(jobId)}/${action}`, accessToken, {
        method: 'POST',
        body: JSON.stringify({})
      });
      setMessage(`Notification ${action === 'publish' ? 'published' : `${action}d`}.`);
      await loadJobs({ clearMessage: false });
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusyJobId('');
    }
  };

  const editJob = (job) => {
    setIsCreating(false);
    setActiveJob(job);
    setError('');
    setMessage('');
  };

  const cancelEditor = () => {
    setIsCreating(false);
    setActiveJob(null);
  };

  if (!isAdmin) {
    return (
      <section className="content-section admin-page" aria-labelledby="admin-heading">
        <p className="eyebrow">Restricted management</p>
        <h1 id="admin-heading">Job management</h1>
        <div className="message-state" role="status">
          <p>{user ? 'Administrator access is required to manage notifications.' : 'Sign in with your administrator account to manage notifications.'}</p>
          {!user && <Link className="button button-primary" to="/login">Sign in</Link>}
        </div>
      </section>
    );
  }

  return (
    <section className="content-section admin-page" aria-labelledby="admin-heading">
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Restricted management</p>
          <h1 id="admin-heading">Job management</h1>
          <p className="section-intro">Manage notification records and review publication readiness.</p>
        </div>
        <button className="button button-primary" type="button" onClick={() => {
          setActiveJob(null);
          setIsCreating(true);
          setError('');
          setMessage('');
        }}>
          Add New Job
        </button>
      </div>
      <p className="verification-note">Verify every detail against an official source before publishing. New records remain drafts until reviewed.</p>
      <div className="admin-controls">
        <label>
          Publication status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {statuses.map((item) => <option key={item} value={item}>{item.replace('_', ' ')}</option>)}
          </select>
        </label>
        <button className="button button-secondary" type="button" onClick={loadJobs} disabled={loading}>
          {loading ? 'Loading...' : 'Load jobs'}
        </button>
      </div>
      {error && <div className="message-state error-state" role="alert">{error}</div>}
      {message && <div className="message-state" role="status">{message}</div>}

      {(isCreating || activeJob) && (
        <JobEditor job={activeJob} saving={saving} onCancel={cancelEditor} onSave={saveJob} />
      )}

      {jobs.length > 0 && (
        <div className="admin-list-heading">
          <h2>{status.replace('_', ' ')} notifications</h2>
          <span>{jobs.length} shown{jobs.length === 100 ? ' (maximum page size)' : ''}</span>
        </div>
      )}
      <div className="admin-job-list">
        {jobs.map((job) => {
          const busy = busyJobId === job._id;
          return (
            <article className="job-card admin-job-card" key={job._id}>
              <div className="job-card-topline">
                <span className={`state-tag ${job.state === 'TS' ? 'state-tag-ts' : 'state-tag-ap'}`}>{formatState(job.state)}</span>
                <span className={`status-tag status-${job.publicationStatus}`}>{job.publicationStatus.replace('_', ' ')}</span>
              </div>
              <h2>{job.title}</h2>
              <p className="job-organization">{job.organization}{job.department ? ` · ${job.department}` : ''}</p>
              <dl className="admin-job-meta">
                <div><dt>Verification</dt><dd>{job.verificationStatus}</dd></div>
                <div><dt>Deadline</dt><dd>{job.applicationDeadline ? formatDate(job.applicationDeadline) : 'Not stated'}</dd></div>
              </dl>
              {job.officialNotificationUrl && (
                <a className="text-link" href={job.officialNotificationUrl} target="_blank" rel="noopener noreferrer">
                  Open official notification
                </a>
              )}
              {job.evidence?.length > 0 && (
                <details className="admin-evidence">
                  <summary>Source evidence ({job.evidence.length})</summary>
                  <ul>{job.evidence.map((item, index) => (
                    <li key={`${item.fieldPath}-${index}`}>
                      <strong>{item.fieldPath}</strong>: <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.sourceUrl}</a>
                      {item.citation && <span> — {item.citation}</span>}
                    </li>
                  ))}</ul>
                </details>
              )}
              <div className="admin-job-actions">
                <button className="button button-secondary" type="button" onClick={() => editJob(job)} disabled={Boolean(busyJobId)}>
                  Edit
                </button>
                {job.verificationStatus !== 'verified' && job.publicationStatus !== 'rejected' && job.publicationStatus !== 'expired' && (
                  <button className="button button-secondary" type="button" onClick={() => performAction(job._id, 'verify')} disabled={busy}>
                    {busy ? 'Working...' : 'Verify'}
                  </button>
                )}
                {job.verificationStatus === 'verified' && job.publicationStatus !== 'published' && job.publicationStatus !== 'rejected' && job.publicationStatus !== 'expired' && (
                  <button className="button button-primary" type="button" onClick={() => performAction(job._id, 'publish')} disabled={busy}>
                    {busy ? 'Working...' : 'Publish'}
                  </button>
                )}
                {job.publicationStatus !== 'rejected' && job.publicationStatus !== 'expired' && (
                  <button className="button button-danger" type="button" onClick={() => performAction(job._id, 'reject')} disabled={busy}>
                    {busy ? 'Working...' : 'Reject'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {!loading && !jobs.length && !error && (
          <p className="message-state">No notifications are loaded for this status. Select Load jobs to refresh.</p>
        )}
      </div>
    </section>
  );
}
