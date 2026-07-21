-- Kryvio V35: invite-only beta access and private in-app feedback.

create table if not exists public.beta_invites (
  id uuid primary key default gen_random_uuid(),
  email_normalized text not null unique,
  plan text not null default 'ultra' check (plan in ('pro', 'ultra')),
  status text not null default 'invited' check (status in ('owner', 'invited', 'accepted', 'revoked')),
  expires_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint beta_invites_normalized_email check (email_normalized = lower(btrim(email_normalized)))
);

create index if not exists beta_invites_accepted_by_idx on public.beta_invites (accepted_by) where accepted_by is not null;
create index if not exists beta_invites_active_idx on public.beta_invites (status, expires_at);

alter table public.beta_invites enable row level security;
revoke all on table public.beta_invites from public, anon, authenticated;
grant all on table public.beta_invites to service_role;
drop policy if exists beta_invites_deny_authenticated on public.beta_invites;
create policy beta_invites_deny_authenticated on public.beta_invites
for all to authenticated
using (false)
with check (false);

insert into public.beta_invites (email_normalized, plan, status, accepted_by, accepted_at)
select lower(btrim(p.email)), 'ultra', 'accepted', p.id, now()
from public.profiles p
where p.email is not null and btrim(p.email) <> ''
on conflict (email_normalized) do update
set accepted_by = excluded.accepted_by,
    accepted_at = coalesce(public.beta_invites.accepted_at, excluded.accepted_at),
    status = case when public.beta_invites.status = 'revoked' then 'revoked' else 'accepted' end,
    plan = case when public.beta_invites.status = 'revoked' then public.beta_invites.plan else 'ultra' end,
    updated_at = now();

create or replace function public.v35_enforce_beta_invite_limit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  active_invites integer;
begin
  new.email_normalized := lower(btrim(new.email_normalized));
  if new.status in ('owner', 'invited', 'accepted') and (new.expires_at is null or new.expires_at > now()) then
    select count(*) into active_invites
    from public.beta_invites bi
    where bi.id <> new.id
      and bi.status in ('owner', 'invited', 'accepted')
      and (bi.expires_at is null or bi.expires_at > now());
    if active_invites >= 5 then
      raise exception 'closed_beta_limit_reached' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.v35_enforce_beta_invite_limit() from public, anon, authenticated;
drop trigger if exists beta_invites_limit_trigger on public.beta_invites;
create trigger beta_invites_limit_trigger
before insert or update on public.beta_invites
for each row execute function public.v35_enforce_beta_invite_limit();

create or replace function public.v35_beta_access()
returns table (
  granted boolean,
  status text,
  plan text,
  source text,
  expires_at timestamptz,
  accepted_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := (select auth.uid());
  current_email text;
  invite_status text;
  invite_plan text;
  invite_expires_at timestamptz;
  invite_accepted_at timestamptz;
begin
  if current_user_id is null then
    return query select false, 'denied'::text, 'free'::text, 'none'::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  select lower(btrim(u.email)) into current_email
  from auth.users u
  where u.id = current_user_id;

  if current_email is null or current_email = '' then
    return query select false, 'denied'::text, 'free'::text, 'none'::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  update public.beta_invites bi
  set accepted_by = coalesce(bi.accepted_by, current_user_id),
      accepted_at = coalesce(bi.accepted_at, now()),
      status = case when bi.status = 'invited' then 'accepted' else bi.status end,
      updated_at = now()
  where bi.email_normalized = current_email
    and bi.status in ('owner', 'invited', 'accepted')
    and (bi.expires_at is null or bi.expires_at > now())
    and (bi.accepted_by is null or bi.accepted_by = current_user_id);

  select
    case
      when bi.status = 'revoked' then 'denied'
      when bi.expires_at is not null and bi.expires_at <= now() then 'expired'
      else bi.status
    end,
    bi.plan,
    bi.expires_at,
    bi.accepted_at
  into invite_status, invite_plan, invite_expires_at, invite_accepted_at
  from public.beta_invites bi
  where bi.email_normalized = current_email
    and (bi.accepted_by is null or bi.accepted_by = current_user_id)
  limit 1;

  if not found or invite_status in ('denied', 'expired') then
    return query select false, coalesce(invite_status, 'denied')::text, 'free'::text, 'none'::text, invite_expires_at, invite_accepted_at;
    return;
  end if;

  return query select true, invite_status, invite_plan, case when invite_status = 'owner' then 'owner' else 'invite' end, invite_expires_at, invite_accepted_at;
end;
$$;

revoke all on function public.v35_beta_access() from public, anon, authenticated;
grant execute on function public.v35_beta_access() to authenticated;

create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('bug', 'idea', 'confusing', 'praise')),
  message text not null check (char_length(message) between 3 and 2000),
  screenshot_path text,
  platform text not null check (platform in ('web', 'android', 'ios')),
  app_version text not null check (char_length(app_version) between 1 and 40),
  route text not null check (char_length(route) between 1 and 120),
  locale text not null check (locale in ('de', 'en', 'tr')),
  created_at timestamptz not null default now()
);

create index if not exists beta_feedback_user_created_idx on public.beta_feedback (user_id, created_at desc);

alter table public.beta_feedback enable row level security;
revoke all on table public.beta_feedback from public, anon, authenticated;
grant select, insert on table public.beta_feedback to authenticated;
grant all on table public.beta_feedback to service_role;

drop policy if exists beta_feedback_select_own on public.beta_feedback;
drop policy if exists beta_feedback_insert_own on public.beta_feedback;
create policy beta_feedback_select_own on public.beta_feedback
for select to authenticated
using ((select auth.uid()) = user_id);
create policy beta_feedback_insert_own on public.beta_feedback
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and (screenshot_path is null or split_part(screenshot_path, '/', 1) = (select auth.uid())::text)
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('beta-feedback', 'beta-feedback', false, 3145728, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-media', 'exercise-media', true, 31457280, array['video/mp4', 'video/webm'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists beta_feedback_objects_insert_own on storage.objects;
drop policy if exists beta_feedback_objects_select_own on storage.objects;
drop policy if exists beta_feedback_objects_delete_own on storage.objects;
create policy beta_feedback_objects_insert_own on storage.objects
for insert to authenticated
with check (
  bucket_id = 'beta-feedback'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy beta_feedback_objects_select_own on storage.objects
for select to authenticated
using (
  bucket_id = 'beta-feedback'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy beta_feedback_objects_delete_own on storage.objects
for delete to authenticated
using (
  bucket_id = 'beta-feedback'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
