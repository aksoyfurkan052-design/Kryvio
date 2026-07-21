-- Kryvio V42: private body-weight trend and adaptive expenditure state.

create table if not exists public.body_weight_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  measured_at timestamptz not null,
  weight_kg numeric(6,2) not null check (weight_kg between 30 and 350),
  source text not null check (source in ('manual', 'profile', 'health_connect', 'healthkit')),
  source_record_id text,
  timezone text not null default 'UTC',
  measurement_method text not null default 'scale',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists body_weight_entries_source_record_idx
  on public.body_weight_entries (user_id, source, source_record_id);
create index if not exists body_weight_entries_user_date_idx
  on public.body_weight_entries (user_id, date_key desc, measured_at desc);

drop trigger if exists body_weight_entries_updated_at on public.body_weight_entries;
create trigger body_weight_entries_updated_at
  before update on public.body_weight_entries
  for each row execute function public.v29_set_updated_at();

alter table public.body_weight_entries enable row level security;
revoke all on table public.body_weight_entries from public, anon, authenticated;
grant select on table public.body_weight_entries to authenticated;
grant all on table public.body_weight_entries to service_role;

drop policy if exists body_weight_entries_select_own on public.body_weight_entries;
create policy body_weight_entries_select_own
  on public.body_weight_entries for select to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.energy_expenditure_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  status text not null check (status in ('calibrating', 'adapting', 'holding')),
  estimated_tdee integer check (estimated_tdee between 1200 and 5000),
  previous_tdee integer check (previous_tdee between 1200 and 5000),
  trend_weight_kg numeric(6,2) check (trend_weight_kg between 30 and 350),
  trend_rate_kg_per_day numeric(8,4),
  confidence text not null check (confidence in ('low', 'medium', 'high')),
  coverage numeric not null check (coverage between 0 and 1),
  weight_days integer not null check (weight_days >= 0),
  complete_nutrition_days integer not null check (complete_nutrition_days >= 0),
  elapsed_days integer not null check (elapsed_days >= 0),
  reasons jsonb not null default '[]'::jsonb,
  algorithm_version text not null,
  calculated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key)
);

create index if not exists energy_expenditure_states_user_date_idx
  on public.energy_expenditure_states (user_id, date_key desc);

drop trigger if exists energy_expenditure_states_updated_at on public.energy_expenditure_states;
create trigger energy_expenditure_states_updated_at
  before update on public.energy_expenditure_states
  for each row execute function public.v29_set_updated_at();

alter table public.energy_expenditure_states enable row level security;
revoke all on table public.energy_expenditure_states from public, anon, authenticated;
grant select on table public.energy_expenditure_states to authenticated;
grant all on table public.energy_expenditure_states to service_role;

drop policy if exists energy_expenditure_states_select_own on public.energy_expenditure_states;
create policy energy_expenditure_states_select_own
  on public.energy_expenditure_states for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.v42_resolve_coach_action(
  p_user_id uuid,
  p_proposal_id text,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_proposal public.coach_action_proposals%rowtype;
  v_before integer;
  v_after integer;
  v_applied boolean := false;
begin
  if p_status not in ('accepted', 'dismissed') then
    raise exception 'invalid_resolution';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v42-coach:' || p_proposal_id, 0));
  select * into v_proposal
  from public.coach_action_proposals
  where id = p_proposal_id and user_id = p_user_id and status = 'pending'
  for update;

  if not found then
    raise exception 'proposal_not_found';
  end if;

  if p_status = 'accepted' and v_proposal.action_type = 'adjust_targets' then
    if coalesce(v_proposal.payload->>'field', '') <> 'calories_target' then
      raise exception 'unsupported_target';
    end if;
    select calories_target into v_before from public.profiles where id = p_user_id for update;
    v_after := round((v_proposal.payload->>'after')::numeric);
    if v_after not between 1200 and 5000 or abs(v_after - v_before) > 150 then
      raise exception 'unsafe_target_change';
    end if;
    update public.profiles set calories_target = v_after, updated_at = now() where id = p_user_id;
    v_applied := true;
  end if;

  update public.coach_action_proposals
  set status = p_status, resolved_at = now()
  where id = p_proposal_id and user_id = p_user_id;

  return jsonb_build_object(
    'proposalId', v_proposal.id,
    'status', p_status,
    'route', v_proposal.route,
    'actionType', v_proposal.action_type,
    'applied', v_applied,
    'before', case when v_applied then jsonb_build_object('caloriesTarget', v_before) else null end,
    'after', case when v_applied then jsonb_build_object('caloriesTarget', v_after) else null end
  );
end;
$$;

revoke all on function public.v42_resolve_coach_action(uuid, text, text) from public, anon, authenticated;
grant execute on function public.v42_resolve_coach_action(uuid, text, text) to service_role;
