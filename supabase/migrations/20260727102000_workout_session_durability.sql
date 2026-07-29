begin;

-- The API preflight is user-friendly, while this partial index is the
-- authoritative race guard for concurrent start requests.
create unique index if not exists workouts_one_live_session_per_user_idx
  on public.workouts (user_id)
  where status in ('active', 'paused');

commit;
