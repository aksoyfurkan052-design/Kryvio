-- Legacy web provider rows contained illustrative metrics. Native health data is
-- sourced exclusively from health_daily_summaries and must never fall back to them.
delete from public.health_providers
where connected is false
  and selected is false
  and last_sync = 'Bereit'
  and provider_id in ('apple', 'fitbit', 'garmin', 'google', 'huawei', 'polar', 'samsung', 'whoop');

notify pgrst, 'reload schema';
