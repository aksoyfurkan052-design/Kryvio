-- Kryvio V37: enforce least privilege after compatible server code is live.

revoke all privileges on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

revoke insert, update, delete on table public.ai_usage from authenticated;
revoke insert, update, delete on table public.scan_usage_logs from authenticated;
revoke insert, update, delete on table public.recovery_daily_states from authenticated;
revoke insert, update, delete on table public.daily_decisions from authenticated;
revoke insert, update, delete on table public.coach_action_proposals from authenticated;
revoke insert, update, delete on table public.subscriptions from authenticated;

grant select on table public.ai_usage to authenticated;
grant select on table public.recovery_daily_states to authenticated;
grant select on table public.daily_decisions to authenticated;
grant select on table public.coach_action_proposals to authenticated;
grant select on table public.subscriptions to authenticated;

drop policy if exists ai_usage_insert_own on public.ai_usage;
drop policy if exists ai_usage_update_own on public.ai_usage;
drop policy if exists recovery_daily_states_insert_own on public.recovery_daily_states;
drop policy if exists recovery_daily_states_update_own on public.recovery_daily_states;
drop policy if exists daily_decisions_insert_own on public.daily_decisions;
drop policy if exists daily_decisions_update_own on public.daily_decisions;
drop policy if exists daily_decisions_delete_own on public.daily_decisions;
drop policy if exists coach_proposals_insert_own on public.coach_action_proposals;
drop policy if exists coach_proposals_update_own on public.coach_action_proposals;
drop policy if exists coach_proposals_delete_own on public.coach_action_proposals;

revoke all on function public.v35_beta_access() from public, anon, authenticated;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke truncate, references, trigger on tables from authenticated;
