-- Bind the single legacy owner profile to an Ultra beta invite without hardcoding identity data.

do $$
declare
  v_candidates integer;
begin
  select count(*) into v_candidates
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(trim(coalesce(p.developer_access, ''))) = 'locked'
    and u.email is not null;

  if v_candidates <> 1 then
    raise exception 'owner_candidate_count_invalid:%', v_candidates;
  end if;

  insert into public.beta_invites (
    email_normalized,
    plan,
    status,
    accepted_by,
    accepted_at,
    expires_at,
    updated_at
  )
  select
    lower(trim(u.email)),
    'ultra',
    'owner',
    u.id,
    now(),
    null,
    now()
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(trim(coalesce(p.developer_access, ''))) = 'locked'
    and u.email is not null
  on conflict (email_normalized) do update
  set plan = 'ultra',
      status = 'owner',
      accepted_by = excluded.accepted_by,
      accepted_at = coalesce(public.beta_invites.accepted_at, excluded.accepted_at),
      expires_at = null,
      updated_at = now();
end
$$;
