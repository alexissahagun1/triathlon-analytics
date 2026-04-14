-- Teams
create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

-- Athletes
create table athletes (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references teams(id) not null,
  name text not null,
  email text unique,
  avatar_url text,
  weight_kg real default 70,
  ftp integer,
  cp integer,
  w_prime integer,
  max_hr integer,
  lthr integer,
  resting_hr integer,
  vo2max real,
  garmin_connected boolean default false,
  garmin_tokens jsonb,
  latest_metrics jsonb, -- denormalized: CTL, ATL, TSB, ACWR, flags
  is_coach boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Activities
create table activities (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid references athletes(id) not null,
  sport text not null check (sport in ('bike', 'run', 'swim', 'multisport', 'other')),
  start_time timestamptz not null,
  duration_secs integer not null,
  distance_km real not null,
  source_filename text,
  device_name text,
  metrics jsonb, -- full ActivityMetrics from engine
  narrative jsonb, -- NarrativeAnalysis or CoachAnalysis
  created_at timestamptz default now()
);

-- Samples stored separately (large, only loaded on activity detail page)
create table activity_samples (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references activities(id) on delete cascade not null unique,
  samples jsonb not null -- array of Sample objects
);

-- Indexes
create index idx_activities_athlete on activities(athlete_id, start_time desc);
create index idx_athletes_team on athletes(team_id);

-- RLS policies (open access for now — everyone sees everything)
alter table teams enable row level security;
alter table athletes enable row level security;
alter table activities enable row level security;
alter table activity_samples enable row level security;

create policy "Open read" on teams for select using (true);
create policy "Open read" on athletes for select using (true);
create policy "Open read" on activities for select using (true);
create policy "Open read" on activity_samples for select using (true);
create policy "Open write" on teams for all using (true);
create policy "Open write" on athletes for all using (true);
create policy "Open write" on activities for all using (true);
create policy "Open write" on activity_samples for all using (true);
