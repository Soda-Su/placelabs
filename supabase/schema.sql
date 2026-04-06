create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  owner_key text not null unique,
  email text,
  display_name text,
  last_seen_at timestamptz default now(),
  created_at timestamptz not null default now()
);

create table if not exists google_connections (
  id uuid primary key default gen_random_uuid(),
  owner_key text not null unique,
  email text,
  provider_account_id text,
  scopes text,
  connected_at timestamptz not null default now(),
  last_synced_at timestamptz not null default now()
);

create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  owner_key text not null,
  prompt text not null,
  response jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists commitments (
  id uuid primary key default gen_random_uuid(),
  owner_key text not null,
  plan_id uuid not null,
  action_title text not null,
  action_output text not null,
  output_type text not null,
  estimated_minutes integer not null,
  deadline timestamptz not null,
  status text not null default 'pending',
  calendar_event_id text,
  calendar_url text,
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  simplified_action jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null,
  owner_key text not null,
  response text not null,
  simplified_action jsonb,
  created_at timestamptz not null default now()
);

create index if not exists commitments_owner_key_idx on commitments(owner_key);
create index if not exists commitments_deadline_idx on commitments(deadline);
create index if not exists checkins_commitment_id_idx on checkins(commitment_id);
