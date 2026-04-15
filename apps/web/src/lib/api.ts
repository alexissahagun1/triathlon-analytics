const BASE = '';

async function authFetch(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(body.error ?? 'Request failed');
  }
  return res;
}

export async function fetchTeamOverview() {
  const res = await authFetch(`${BASE}/api/team/overview`);
  return res.json();
}

export async function fetchTeamRankings(metric = 'tss', days = 30) {
  const res = await authFetch(`${BASE}/api/team/rankings?metric=${metric}&days=${days}`);
  return res.json();
}

export async function fetchAthletes() {
  const res = await authFetch(`${BASE}/api/athletes`);
  return res.json();
}

export async function fetchAthlete(id: string) {
  const res = await authFetch(`${BASE}/api/athletes/${id}`);
  return res.json();
}

export async function fetchAthleteActivities(id: string, page = 1, limit = 20) {
  const res = await authFetch(`${BASE}/api/athletes/${id}/activities?page=${page}&limit=${limit}`);
  return res.json();
}

export async function fetchActivity(id: string) {
  const res = await authFetch(`${BASE}/api/activities/${id}`);
  return res.json();
}

export async function updateAthlete(id: string, data: Record<string, unknown>) {
  const res = await authFetch(`${BASE}/api/athletes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function uploadActivity(file: File) {
  const form = new FormData();
  form.append('file', file);
  const res = await authFetch(`${BASE}/api/activities/upload`, {
    method: 'POST',
    body: form,
  });
  return res.json();
}

export async function fetchSubscription() {
  const res = await authFetch(`${BASE}/api/subscription`);
  return res.json();
}

export async function createCheckoutSession(planId: 'athlete' | 'elite') {
  const res = await authFetch(`${BASE}/api/stripe/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId }),
  });
  return res.json();
}

export async function createPortalSession() {
  const res = await authFetch(`${BASE}/api/stripe/portal`, {
    method: 'POST',
  });
  return res.json();
}

export async function connectGarmin(email: string, password: string, mfaCode?: string) {
  const res = await authFetch(`${BASE}/api/garmin/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, mfa_code: mfaCode }),
  });
  return res.json();
}

export async function syncGarmin(sinceDate?: string) {
  const res = await authFetch(`${BASE}/api/garmin/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ since_date: sinceDate }),
  });
  return res.json();
}

export async function disconnectGarmin() {
  const res = await authFetch(`${BASE}/api/garmin/disconnect`, {
    method: 'POST',
  });
  return res.json();
}
