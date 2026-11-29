-- NammaFix Initial Schema
-- Aligned with docs/SCHEMA.md
-- Safe to run in Supabase SQL Editor or via `supabase db push`.

create extension if not exists pgcrypto;

-- 1. Core issues table
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 5 and 120),
  description text not null check (char_length(trim(description)) between 15 and 2000),
  category text not null check (
    category in ('pothole', 'waste', 'streetlight', 'drainage', 'water_leak', 'other')
  ),
  latitude numeric(9, 6) not null check (latitude >= -90 and latitude <= 90),
  longitude numeric(9, 6) not null check (longitude >= -180 and longitude <= 180),
  location_label text null check (location_label is null or char_length(trim(location_label)) <= 120),
  status text not null default 'reported' check (
    status in ('reported', 'acknowledged', 'in_progress', 'resolved', 'reopened')
  ),
  severity integer not null default 2 check (severity between 1 and 3),
  created_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz null,
  resolution_note text null,
  is_sample boolean not null default false
);

-- 2. Resident confirmations
create table if not exists public.issue_confirmations (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  user_id uuid null references auth.users(id) on delete set null,
  client_token text null check (client_token is null or char_length(client_token) between 8 and 128),
  created_at timestamptz not null default now(),
  constraint issue_confirmations_actor_present check (user_id is not null or client_token is not null)
);

-- Prevent duplicate confirmations per authenticated user or per browser session token
create unique index if not exists idx_issue_confirmations_unique_user
  on public.issue_confirmations (issue_id, user_id)
  where user_id is not null;

create unique index if not exists idx_issue_confirmations_unique_client_token
  on public.issue_confirmations (issue_id, client_token)
  where client_token is not null;

-- 3. Append-only status/moderator update history
create table if not exists public.issue_updates (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  actor_id uuid null references auth.users(id) on delete set null,
  old_status text null check (
    old_status is null or old_status in ('reported', 'acknowledged', 'in_progress', 'resolved', 'reopened')
  ),
  new_status text not null check (
    new_status in ('reported', 'acknowledged', 'in_progress', 'resolved', 'reopened')
  ),
  note text null,
  created_at timestamptz not null default now()
);

-- 4. Optional issue media metadata
create table if not exists public.issue_media (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  storage_path text not null,
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
  created_at timestamptz not null default now()
);

-- Indexes for dashboard & nearby lookup patterns
create index if not exists idx_issues_status on public.issues (status);
create index if not exists idx_issues_category on public.issues (category);
create index if not exists idx_issues_created_at_desc on public.issues (created_at desc);
create index if not exists idx_issues_lat_lng on public.issues (latitude, longitude);
create index if not exists idx_issue_confirmations_issue_id on public.issue_confirmations (issue_id);
create index if not exists idx_issue_updates_issue_id_created on public.issue_updates (issue_id, created_at desc);
create index if not exists idx_issue_media_issue_id on public.issue_media (issue_id);

-- Automatically maintain updated_at
create or replace function public.set_issues_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_issues_updated_at on public.issues;
create trigger trg_issues_updated_at
  before update on public.issues
  for each row
  execute function public.set_issues_updated_at();

-- Automatically record initial 'reported' entry in issue_updates
create or replace function public.record_initial_issue_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.issue_updates (issue_id, actor_id, old_status, new_status, note)
  values (
    new.id,
    new.created_by,
    null,
    new.status,
    'Issue reported by resident. Not yet reviewed by an authority.'
  );
  return new;
end;
$$;

drop trigger if exists trg_issues_initial_update on public.issues;
create trigger trg_issues_initial_update
  after insert on public.issues
  for each row
  execute function public.record_initial_issue_update();

-- Controlled resident reopen function (only allowed when currently 'resolved')
create or replace function public.reopen_resolved_issue(
  target_issue_id uuid,
  reopen_note text default 'Resident reported issue is still present.'
)
returns public.issues
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_row public.issues;
begin
  update public.issues
  set
    status = 'reopened',
    resolved_at = null
  where id = target_issue_id
    and status = 'resolved'
  returning * into updated_row;

  if not found then
    raise exception 'Issue not found or not currently in resolved status';
  end if;

  insert into public.issue_updates (issue_id, actor_id, old_status, new_status, note)
  values (
    target_issue_id,
    auth.uid(),
    'resolved',
    'reopened',
    coalesce(nullif(trim(reopen_note), ''), 'Resident reported issue is still present.')
  );

  return updated_row;
end;
$$;

-- Row Level Security
alter table public.issues enable row level security;
alter table public.issue_confirmations enable row level security;
alter table public.issue_updates enable row level security;
alter table public.issue_media enable row level security;

-- Public read access for civic transparency (no PII columns stored in these tables)
create policy "Public read issues"
  on public.issues for select
  using (true);

create policy "Public read confirmations"
  on public.issue_confirmations for select
  using (true);

create policy "Public read updates"
  on public.issue_updates for select
  using (true);

create policy "Public read media"
  on public.issue_media for select
  using (true);

-- Anyone can submit a new issue, constrained to initial 'reported' status
create policy "Residents can create reported issues"
  on public.issues for insert
  with check (
    status = 'reported'
    and resolved_at is null
    and is_sample = false
  );

-- Residents can add confirmations (uniqueness enforced by indexes above)
create policy "Residents can confirm issues"
  on public.issue_confirmations for insert
  with check (
    (auth.uid() is null and user_id is null and client_token is not null)
    or (auth.uid() is not null and (user_id = auth.uid() or user_id is null))
  );

-- Residents can attach media metadata for an issue
create policy "Residents can insert issue media"
  on public.issue_media for insert
  with check (true);

-- No direct UPDATE/DELETE policies on issues or issue_updates for anon/authenticated users:
-- privileged status transitions (acknowledged, in_progress, resolved) must be performed
-- by a moderator/service role or dedicated authorized RPC.

-- Storage bucket for optional issue photos (5 MB max, JPEG/PNG/WebP only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'issue-media',
  'issue-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Public read issue media objects"
  on storage.objects for select
  using (bucket_id = 'issue-media');

create policy "Public upload issue media objects"
  on storage.objects for insert
  with check (bucket_id = 'issue-media');
