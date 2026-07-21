-- Make the intentionally private invite table explicit to database advisors.
drop policy if exists beta_invites_deny_authenticated on public.beta_invites;
create policy beta_invites_deny_authenticated on public.beta_invites
for all to authenticated
using (false)
with check (false);
