import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import ErrorState from '../../components/ErrorState.jsx';
import { useAuth } from './AuthContext.jsx';
import { authRequest } from './authApi.js';

export default function DashboardPage() {
  const { user, accessToken, signOut } = useAuth();
  const [savedJobs, setSavedJobs] = useState([]);
  const [preferences, setPreferences] = useState({ newJobs: false, deadlines: false, states: [] });
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [removingJobId, setRemovingJobId] = useState('');

  useEffect(() => {
    if (!accessToken) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError('');
    Promise.all([
      fetch('/api/v1/users/me/saved-jobs', { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } }),
      fetch('/api/v1/users/me/alert-preferences/me', { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } })
    ]).then(async ([savedResponse, preferenceResponse]) => {
      if (!savedResponse.ok || !preferenceResponse.ok) {
        throw new Error('Unable to load your dashboard data. Please try again.');
      }
      const [savedResult, preferenceResult] = await Promise.all([
        savedResponse.json(),
        preferenceResponse.json()
      ]);
      if (!active) return;
      setSavedJobs(savedResult.data);
      setPreferences(preferenceResult.data);
      setMessage('');
    }).catch((loadError) => {
      if (active) setLoadError(loadError.message || 'Unable to load your dashboard data.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [accessToken, reloadKey]);
  if (!user) return <Navigate to="/login" replace />;

  const logout = async () => {
    setSigningOut(true);
    setMessage('');
    try {
      await authRequest('/logout', { method: 'POST' });
      signOut();
    } catch (logoutError) {
      setMessage(logoutError.message);
      setMessageIsError(true);
      setSigningOut(false);
    }
  };

  const updatePreference = (event) => {
    const { name, checked, value } = event.target;
    if (name === 'states') {
      setPreferences((current) => ({
        ...current,
        states: checked ? [...current.states, value] : current.states.filter((state) => state !== value)
      }));
      return;
    }
    setPreferences((current) => ({ ...current, [name]: checked }));
  };

  const savePreferences = async () => {
    setSavingPreferences(true);
    setMessage('');
    try {
      const response = await fetch('/api/v1/users/me/alert-preferences/me', {
        method: 'PUT',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify(preferences)
      });
      if (!response.ok) throw new Error('Unable to save alert preferences.');
      setMessage('Alert preferences saved.');
      setMessageIsError(false);
    } catch (saveError) {
      setMessage(saveError.message);
      setMessageIsError(true);
    } finally {
      setSavingPreferences(false);
    }
  };

  const removeSavedJob = async (jobId) => {
    setRemovingJobId(jobId);
    setMessage('');
    try {
      const response = await fetch(`/api/v1/users/me/saved-jobs/${encodeURIComponent(jobId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!response.ok) throw new Error('Unable to remove this saved job.');
      setSavedJobs((current) => current.filter((job) => job._id !== jobId));
      setMessage('');
    } catch (removeError) {
      setMessage(removeError.message);
      setMessageIsError(true);
    } finally {
      setRemovingJobId('');
    }
  };

  return (
    <section className="content-section">
      <p className="eyebrow">Personal dashboard</p>
      <h1>Welcome, {user.name}</h1>
      <p className="section-intro">{user.email}</p>
      {loading ? (
        <div className="dashboard-loading" role="status" aria-label="Loading your dashboard">
          <span /><span /><span />
        </div>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : (
        <>
          {message && (
            <p className={`dashboard-message${messageIsError ? ' is-error' : ' is-success'}`} role={messageIsError ? 'alert' : 'status'}>
              {message}
            </p>
          )}
          <div className="detail-section">
            <h2>Saved jobs</h2>
            {savedJobs.length ? (
              <div className="saved-job-list">
                {savedJobs.map((job) => (
                  <article className="saved-job" key={job._id}>
                    <Link className="text-link" to={`/jobs/${job._id}`}>{job.title}</Link>
                    <p>{job.organization}</p>
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => removeSavedJob(job._id)}
                      disabled={Boolean(removingJobId)}
                    >
                      {removingJobId === job._id ? 'Removing...' : 'Remove'}
                    </button>
                  </article>
                ))}
              </div>
            ) : <p>No saved jobs yet.</p>}
          </div>
          <div className="detail-section alert-preferences">
            <h2>Alert preferences</h2>
            <label><input type="checkbox" name="newJobs" checked={preferences.newJobs} onChange={updatePreference} /> New job notifications</label>
            <label><input type="checkbox" name="deadlines" checked={preferences.deadlines} onChange={updatePreference} /> Application deadline reminders</label>
            <fieldset>
              <legend>States</legend>
              <label><input type="checkbox" name="states" value="TS" checked={preferences.states.includes('TS')} onChange={updatePreference} /> Telangana</label>
              <label><input type="checkbox" name="states" value="AP" checked={preferences.states.includes('AP')} onChange={updatePreference} /> Andhra Pradesh</label>
            </fieldset>
            <button className="button button-primary" type="button" onClick={savePreferences} disabled={savingPreferences}>
              {savingPreferences ? 'Saving...' : 'Save preferences'}
            </button>
          </div>
        </>
      )}
      <button className="button button-secondary dashboard-signout" type="button" onClick={logout} disabled={signingOut}>
        {signingOut ? 'Signing out...' : 'Sign out'}
      </button>
    </section>
  );
}
