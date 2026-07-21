-- Apply only after web and Android use the V38 meal APIs.

revoke insert, update, delete, truncate, trigger, references on table public.meals from anon, authenticated;
grant select on table public.meals to authenticated;
grant all on table public.meals to service_role;

drop policy if exists meals_insert_own on public.meals;
drop policy if exists meals_update_own on public.meals;
drop policy if exists meals_delete_own on public.meals;
