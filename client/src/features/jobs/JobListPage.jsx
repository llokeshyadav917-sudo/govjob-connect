import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ErrorState from '../../components/ErrorState.jsx';
import JobCard from '../../components/JobCard.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import { getJson } from '../../lib/api.js';

export default function JobListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const query = searchParams.toString();

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError('');
    getJson(`/jobs${query ? `?${query}` : ''}`, { signal: controller.signal })
      .then(setResult)
      .catch((loadError) => {
        if (loadError.name !== 'AbortError') setError(loadError.message);
      });
    return () => controller.abort();
  }, [query, reloadKey]);

  const submitFilters = useCallback((event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const name of ['keyword', 'state', 'status']) {
      const value = String(formData.get(name) || '').trim();
      if (value) next.set(name, value);
    }
    setSearchParams(next);
  }, [setSearchParams]);

  const changePage = (page) => {
    const next = new URLSearchParams(searchParams);
    if (page > 1) next.set('page', String(page));
    else next.delete('page');
    setSearchParams(next);
  };

  const selectState = (state) => {
    const next = new URLSearchParams(searchParams);
    if (state) next.set('state', state);
    else next.delete('state');
    next.delete('page');
    setSearchParams(next);
  };

  return (
    <section className="content-section" aria-labelledby="jobs-heading">
      <section className="jobs-hero" aria-labelledby="hero-heading">
        <div className="jobs-hero-copy">
          <p className="eyebrow">JobSetu · Your Bridge to Government Careers</p>
          <h1 id="hero-heading">Find Your Next Government Job</h1>
          <p className="section-intro">
            Explore recruitment notifications across Telangana and Andhra Pradesh, with key
            eligibility details, official links, and application dates in one place.
          </p>
          <a className="button button-primary" href="#jobs-heading">Explore latest jobs</a>
        </div>
        <div className="state-selection" aria-label="Choose a state">
          <span className="state-selection-label">Browse by state</span>
          <div className="state-selection-options">
            <button
              className={`state-option state-option-ts${searchParams.get('state') === 'TS' ? ' is-selected' : ''}`}
              type="button"
              aria-pressed={searchParams.get('state') === 'TS'}
              onClick={() => selectState(searchParams.get('state') === 'TS' ? '' : 'TS')}
            >
              <span className="state-option-code">TS</span>
              <span>Telangana</span>
            </button>
            <button
              className={`state-option state-option-ap${searchParams.get('state') === 'AP' ? ' is-selected' : ''}`}
              type="button"
              aria-pressed={searchParams.get('state') === 'AP'}
              onClick={() => selectState(searchParams.get('state') === 'AP' ? '' : 'AP')}
            >
              <span className="state-option-code">AP</span>
              <span>Andhra Pradesh</span>
            </button>
          </div>
          {searchParams.get('state') && (
            <button className="clear-state-filter" type="button" onClick={() => selectState('')}>
              Show both states
            </button>
          )}
        </div>
      </section>
      <div className="section-heading">
        <div>
          <p className="eyebrow">Officially sourced opportunities</p>
          <h1 id="jobs-heading">Latest government jobs</h1>
          <p className="section-intro">Browse verified recruitment notices across Telangana and Andhra Pradesh.</p>
        </div>
      </div>
      <form className="filter-form" onSubmit={submitFilters} key={query}>
        <label>
          Search
          <input name="keyword" type="search" maxLength="100" placeholder="Job title or organization" defaultValue={searchParams.get('keyword') || ''} />
        </label>
        <label>
          State
          <select name="state" defaultValue={searchParams.get('state') || ''}>
            <option value="">All states</option>
            <option value="TS">Telangana</option>
            <option value="AP">Andhra Pradesh</option>
          </select>
        </label>
        <label>
          Deadline
          <select name="status" defaultValue={searchParams.get('status') || ''}>
            <option value="">Any deadline</option>
            <option value="active">Open</option>
            <option value="closing">Closing soon</option>
            <option value="closed">Closed</option>
          </select>
        </label>
        <button className="button button-primary" type="submit">Apply filters</button>
      </form>

      {error && <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />}
      {!error && !result && <LoadingState variant="jobs" />}
      {!error && result && result.data.length === 0 && (
        <div className="message-state empty-state">
          <h2>No matching notifications</h2>
          <p>Try another search or check back when new verified notices are published.</p>
        </div>
      )}
      {!error && result && result.data.length > 0 && (
        <>
          <p className="results-count">{result.meta.total} notification{result.meta.total === 1 ? '' : 's'}</p>
          <div className="job-grid">{result.data.map((job) => <JobCard key={job._id} job={job} />)}</div>
          <nav className="pagination" aria-label="Job notification pages">
            <button className="button button-secondary" disabled={result.meta.page <= 1} onClick={() => changePage(result.meta.page - 1)}>Previous</button>
            <span>Page {result.meta.page} of {Math.max(result.meta.pages, 1)}</span>
            <button className="button button-secondary" disabled={result.meta.page >= result.meta.pages} onClick={() => changePage(result.meta.page + 1)}>Next</button>
          </nav>
        </>
      )}
    </section>
  );
}
