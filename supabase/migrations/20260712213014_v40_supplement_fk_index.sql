create index if not exists supplement_logs_routine_user_idx
  on public.supplement_logs (routine_id, user_id);
