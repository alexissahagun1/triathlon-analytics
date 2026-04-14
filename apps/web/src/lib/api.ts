const BASE = '';

export async function fetchTeamOverview() {
  const res = await fetch(`${BASE}/api/team/overview`);
  if (!res.ok) throw new Error('Failed to fetch team overview');
  return res.json();
}

export async function fetchTeamRankings(metric = 'tss', days = 30) {
  const res = await fetch(`${BASE}/api/team/rankings?metric=${metric}&days=${days}`);
  if (!res.ok) throw new Error('Failed to fetch rankings');
  return res.json();
}

export async function fetchAthletes() {
  const res = await fetch(`${BASE}/api/athletes`);
  if (!res.ok) throw new Error('Failed to fetch athletes');
  return res.json();
}

export async function fetchAthlete(id: string) {
  const res = await fetch(`${BASE}/api/athletes/${id}`);
  if (!res.ok) throw new Error('Failed to fetch athlete');
  return res.json();
}

export async function fetchAthleteActivities(id: string, page = 1, limit = 20) {
  const res = await fetch(`${BASE}/api/athletes/${id}/activities?page=${page}&limit=${limit}`);
  if (!res.ok) throw new Error('Failed to fetch activities');
  return res.json();
}

export async function fetchActivity(id: string) {
  const res = await fetch(`${BASE}/api/activities/${id}`);
  if (!res.ok) throw new Error('Failed to fetch activity');
  return res.json();
}

export async function updateAthlete(id: string, data: Record<string, unknown>) {
  const res = await fetch(`${BASE}/api/athletes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update athlete');
  return res.json();
}

export async function uploadActivity(athleteId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  form.append('athleteId', athleteId);
  const res = await fetch(`${BASE}/api/activities/upload`, { method: 'POST', body: form });
  if (!res.ok) throw new Error('Failed to upload activity');
  return res.json();
}
