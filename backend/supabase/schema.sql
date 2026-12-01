-- RiseCrew schema. Run this in the Supabase SQL editor for a new project.
-- Column names are snake_case. The API layer converts to the camelCase
-- shapes used by the Next.js app.

create table if not exists jobs (
  id text primary key,
  title text not null,
  location text not null default '',
  type text not null default 'Full time · On site',
  salary text not null default 'Not set',
  status text not null default 'draft',
  tone text not null default 'scout',
  skills jsonb not null default '[]'::jsonb,
  candidates_count integer not null default 0,
  verified_count integer not null default 0,
  request_text text not null default '',
  workspace jsonb not null default '{}'::jsonb,
  graph_status text not null default 'idle',
  pending_approval jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists candidates (
  id text primary key,
  job_id text references jobs(id) on delete cascade,
  name text not null,
  initials text not null default '',
  city text not null default '',
  headline text not null default '',
  experience text not null default '',
  match integer not null default 0,
  blind_score integer not null default 0,
  stage text not null default 'sourced',
  source text not null default 'Crustdata',
  badges jsonb not null default '[]'::jsonb,
  skills jsonb not null default '[]'::jsonb,
  why jsonb not null default '[]'::jsonb,
  claims jsonb not null default '[]'::jsonb,
  evidence jsonb not null default '[]'::jsonb,
  work_test jsonb,
  timeline jsonb not null default '[]'::jsonb,
  hue integer not null default 262,
  data_source text not null default 'demo',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists claims (
  id text primary key,
  candidate_id text references candidates(id) on delete cascade,
  job_id text references jobs(id) on delete cascade,
  claim text not null,
  evidence text not null default '',
  status text not null default 'unclear',
  evidence_url text,
  snippet text,
  source text not null default 'demo',
  created_at timestamptz not null default now()
);

create table if not exists events (
  id text primary key,
  job_id text,
  agent text not null,
  text text not null,
  time text not null,
  tool text,
  source text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists work_tests (
  id text primary key,
  job_id text references jobs(id) on delete set null,
  candidate_id text,
  raw text not null default '',
  formatted jsonb,
  submission jsonb,
  grade jsonb,
  created_at timestamptz not null default now()
);

create index if not exists candidates_job_id_idx on candidates (job_id);
create index if not exists claims_candidate_id_idx on claims (candidate_id);
create index if not exists events_job_id_idx on events (job_id);
create index if not exists events_created_at_idx on events (created_at desc);
