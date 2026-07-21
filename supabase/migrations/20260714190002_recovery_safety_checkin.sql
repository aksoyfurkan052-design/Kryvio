-- Kryvio Recovery Safety: structured, non-diagnostic check-in data.

alter table public.daily_checkins
  add column if not exists sleep_quality smallint,
  add column if not exists sleep_regularity smallint,
  add column if not exists body_concerns jsonb not null default '[]'::jsonb,
  add column if not exists urgent_signals text[] not null default '{}',
  add column if not exists safety_status text not null default 'clear',
  add column if not exists safety_reasons text[] not null default '{}',
  add column if not exists excluded_body_regions text[] not null default '{}';

alter table public.onboarding_calibrations
  add column if not exists wearable_data_consent boolean not null default false,
  add column if not exists wearable_data_consent_version text,
  add column if not exists wearable_data_consented_at timestamptz,
  add column if not exists wearable_data_consent_withdrawn_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'daily_checkins_sleep_quality_check') then
    alter table public.daily_checkins add constraint daily_checkins_sleep_quality_check
      check (sleep_quality is null or sleep_quality between 1 and 5);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_checkins_sleep_regularity_check') then
    alter table public.daily_checkins add constraint daily_checkins_sleep_regularity_check
      check (sleep_regularity is null or sleep_regularity between 1 and 5);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_checkins_body_concerns_array_check') then
    alter table public.daily_checkins add constraint daily_checkins_body_concerns_array_check
      check (jsonb_typeof(body_concerns) = 'array');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_checkins_safety_status_check') then
    alter table public.daily_checkins add constraint daily_checkins_safety_status_check
      check (safety_status in ('clear', 'modify', 'stop'));
  end if;
end
$$;

comment on column public.daily_checkins.body_concerns is
  'Structured fitness check-in observations. Never a diagnosis or medical classification.';
comment on column public.daily_checkins.safety_status is
  'Deterministic training gate evaluated before Recovery and AI recommendations.';
comment on column public.onboarding_calibrations.wearable_data_consent is
  'Separate explicit consent for processing wearable summaries; Android/iOS runtime permission remains independently revocable.';
