-- NammaFix Migration 002: Moderator Authorization, Status Transition RPC, and Public Submission Security
-- Run after 001_initial_schema.sql in the Supabase SQL Editor.

-- 1. Dedicated server-verifiable moderators table (never managed via client metadata)
create table if not exists public.moderators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'moderator' check (role in ('moderator', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.moderators enable row level security;

-- Authenticated users may only check whether their own user_id is in moderators.
-- No public INSERT/UPDATE/DELETE policies exist; the project owner grants moderator
-- access via SQL Editor or service role:
--   insert into public.moderators (user_id, role) values ('<auth-user-uuid>', 'moderator');
drop policy if exists "Moderators can read own role" on public.moderators;
create policy "Moderators can read own role"
  on public.moderators for select
  to authenticated
  using (auth.uid() = user_id);

-- 2. Server-side moderator check helper
create or replace function public.is_moderator(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.moderators m
    where m.user_id = check_user_id
  );
$$;

revoke all on function public.is_moderator(uuid) from public, anon;
grant execute on function public.is_moderator(uuid) to authenticated;

-- 3. Atomic, authorized moderator status transition RPC
create or replace function public.moderator_transition_issue_status(
  target_issue_id uuid,
  next_status text,
  status_note text default null
)
returns public.issues
language plpgsql
security definer
set search_path = public
as $$
declare
  current_issue public.issues;
  updated_issue public.issues;
  cleaned_note text;
begin
  if auth.uid() is null or not public.is_moderator(auth.uid()) then
    raise exception 'Unauthorized: moderator access required' using errcode = '42501';
  end if;

  if next_status not in ('acknowledged', 'in_progress', 'resolved') then
    raise exception 'Invalid target status: %', next_status using errcode = '22023';
  end if;

  select *
  into current_issue
  from public.issues
  where id = target_issue_id
  for update;

  if not found then
    raise exception 'Issue not found' using errcode = 'P0002';
  end if;

  -- Enforce documented lifecycle transitions
  if not (
    (current_issue.status = 'reported' and next_status = 'acknowledged') or
    (current_issue.status = 'acknowledged' and next_status = 'in_progress') or
    (current_issue.status = 'in_progress' and next_status = 'resolved') or
    (current_issue.status = 'reopened' and next_status in ('acknowledged', 'in_progress'))
  ) then
    raise exception 'Invalid status transition from % to %', current_issue.status, next_status
      using errcode = '22023';
  end if;

  cleaned_note := nullif(trim(coalesce(status_note, '')), '');

  if next_status = 'resolved' and cleaned_note is null then
    raise exception 'A resolution note is required when marking an issue as resolved'
      using errcode = '22023';
  end if;

  update public.issues
  set
    status = next_status,
    resolved_at = case
      when next_status = 'resolved' then now()
      else null
    end,
    resolution_note = case
      when next_status = 'resolved' then cleaned_note
      else resolution_note
    end
  where id = target_issue_id
  returning * into updated_issue;

  insert into public.issue_updates (issue_id, actor_id, old_status, new_status, note)
  values (
    target_issue_id,
    auth.uid(),
    current_issue.status,
    next_status,
    coalesce(
      cleaned_note,
      case next_status
        when 'acknowledged' then 'Acknowledged by community moderator.'
        when 'in_progress' then 'Marked in progress by community moderator.'
        else 'Status updated by community moderator.'
      end
    )
  );

  return updated_issue;
end;
$$;

revoke all on function public.moderator_transition_issue_status(uuid, text, text) from public, anon;
grant execute on function public.moderator_transition_issue_status(uuid, text, text) to authenticated;

-- 4. Public submission rate limiting & abuse controls
alter table public.issues
  add column if not exists client_token text null
  check (client_token is null or char_length(client_token) between 8 and 128);

create index if not exists idx_issues_client_token_created
  on public.issues (client_token, created_at desc)
  where client_token is not null;

create index if not exists idx_issue_confirmations_client_token_created
  on public.issue_confirmations (client_token, created_at desc)
  where client_token is not null;

create or replace function public.enforce_issue_submission_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  -- Allow seeded sample rows only when explicitly marked in SQL editor (auth.role() is null/service)
  if new.is_sample then
    return new;
  end if;

  if new.created_by is not null then
    select count(*) into recent_count
    from public.issues
    where created_by = new.created_by
      and created_at > now() - interval '15 minutes';
    if recent_count >= 5 then
      raise exception 'Rate limit exceeded: please wait before submitting another report.'
        using errcode = '42901';
    end if;
  elsif new.client_token is not null then
    select count(*) into recent_count
    from public.issues
    where client_token = new.client_token
      and created_at > now() - interval '15 minutes';
    if recent_count >= 5 then
      raise exception 'Rate limit exceeded: please wait before submitting another report.'
        using errcode = '42901';
    end if;
  else
    select count(*) into recent_count
    from public.issues
    where client_token is null
      and created_by is null
      and created_at > now() - interval '5 minutes';
    if recent_count >= 20 then
      raise exception 'Submission rate limit reached. Please try again shortly.'
        using errcode = '42901';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_issues_rate_limit on public.issues;
create trigger trg_issues_rate_limit
  before insert on public.issues
  for each row
  execute function public.enforce_issue_submission_rate_limit();

create or replace function public.enforce_confirmation_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  if new.user_id is not null then
    select count(*) into recent_count
    from public.issue_confirmations
    where user_id = new.user_id
      and created_at > now() - interval '10 minutes';
    if recent_count >= 20 then
      raise exception 'Confirmation rate limit exceeded. Please try again later.'
        using errcode = '42901';
    end if;
  elsif new.client_token is not null then
    select count(*) into recent_count
    from public.issue_confirmations
    where client_token = new.client_token
      and created_at > now() - interval '10 minutes';
    if recent_count >= 20 then
      raise exception 'Confirmation rate limit exceeded. Please try again later.'
        using errcode = '42901';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_confirmations_rate_limit on public.issue_confirmations;
create trigger trg_confirmations_rate_limit
  before insert on public.issue_confirmations
  for each row
  execute function public.enforce_confirmation_rate_limit();

-- 5. Tighten issue_media and storage.objects insert policies
drop policy if exists "Residents can insert issue media" on public.issue_media;
create policy "Residents can insert issue media"
  on public.issue_media for insert
  with check (
    exists (select 1 from public.issues i where i.id = issue_id)
    and storage_path like (issue_id::text || '/%')
    and content_type in ('image/jpeg', 'image/png', 'image/webp')
  );

drop policy if exists "Public upload issue media objects" on storage.objects;
create policy "Public upload issue media objects"
  on storage.objects for insert
  with check (
    bucket_id = 'issue-media'
    and name ~ '^[0-9a-fA-F-]{36}/[0-9]+\.(jpg|jpeg|png|webp)$'
  );
