-- V29 advisor follow-up: explicit function access, no duplicate indexes, explicit Stripe deny policy.

create or replace function public.has_paid_entitlement(required_plan text default 'pro')
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = (select auth.uid())
      and s.status in ('active', 'trialing')
      and (
        s.plan = 'ultra'
        or (required_plan = 'pro' and s.plan = 'pro')
      )
  );
$$;
revoke all on function public.has_paid_entitlement(text) from public, anon;
grant execute on function public.has_paid_entitlement(text) to authenticated, service_role;

revoke all on function public.v29_create_free_subscription() from public, anon, authenticated;
grant execute on function public.v29_create_free_subscription() to service_role;

drop index if exists public.daily_checkins_user_date_idx;
drop index if exists public.daily_decisions_user_date_idx;

drop policy if exists stripe_events_deny_users on public.stripe_events;
create policy stripe_events_deny_users on public.stripe_events
  for all to authenticated
  using (false)
  with check (false);
