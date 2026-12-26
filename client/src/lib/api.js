const API_BASE = '/api/v1';

export async function getJson(path, { signal } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: 'application/json' },
    signal
  });
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(body?.error?.message || 'Unable to load this information right now.');
  }

  return body;
}

export function formatDate(dateOnly) {
  if (!dateOnly) return 'Not stated';
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf())) return 'Not stated';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeZone: 'UTC'
  }).format(date);
}

export function formatState(state) {
  return state === 'TS' ? 'Telangana' : state === 'AP' ? 'Andhra Pradesh' : state;
}
