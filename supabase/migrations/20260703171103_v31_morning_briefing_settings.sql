-- Kryvio V31: synced preference for the device-local morning briefing.
alter table public.settings
  add column if not exists morning_briefing_enabled boolean not null default false,
  add column if not exists morning_briefing_time time without time zone not null default time '07:30';

comment on column public.settings.morning_briefing_enabled is 'User consent for a device-local notification; no health values are stored in notification payloads.';
comment on column public.settings.morning_briefing_time is 'Local device time used to schedule the morning briefing.';
