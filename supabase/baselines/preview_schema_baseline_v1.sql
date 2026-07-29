-- GENERATED FILE. DO NOT EDIT DIRECTLY.
-- Baseline: preview_schema_baseline_v1
-- Production-equivalent through: 20260718134500_v48_intelligence_activity_source
-- Target: empty, isolated Kryvio Preview project only.
-- Generation: node scripts/preview-schema-baseline.mjs generate

-- BEGIN SOURCE: supabase/schema.sql
-- Kryvio V19 Production Core
-- Run this file in Supabase SQL Editor before deploying.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text,
  creator_email text,
  age int not null,
  sex text not null,
  height_cm numeric not null,
  weight_kg numeric not null,
  target_weight_kg numeric not null,
  activity_level text not null,
  training_experience_months int not null,
  training_days_per_week int not null,
  preferred_split text not null,
  equipment_access text not null,
  injuries text not null default '',
  sleep_goal_hours numeric not null,
  diet_preference text not null,
  food_dislikes text not null default '',
  goal text not null,
  goal_detail text not null default '',
  goal_deadline_weeks int not null,
  calories_target int not null,
  protein_target int not null,
  carbs_target int not null,
  fat_target int not null,
  water_target numeric not null,
  steps_target int not null,
  plan text not null default 'free',
  level int not null default 0,
  xp int not null default 0,
  streak int not null default 0,
  streak_meals_today int not null default 0,
  last_meal_log_date text not null default '',
  aura int not null default 0,
  onboarding_done boolean not null default false,
  developer_access text not null default 'locked',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  adaptive_nutrition boolean not null default true,
  wearable_sync boolean not null default true,
  macro_auto_adjust boolean not null default true,
  micro_tracking boolean not null default true,
  vibration boolean not null default true,
  dopamine_mode text not null default 'balanced',
  community_visible boolean not null default true,
  allow_friend_requests boolean not null default true,
  compact_mobile_mode boolean not null default true,
  developer_mode_button boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.meals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  meal text not null,
  name text not null,
  brand text,
  barcode text,
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  fiber numeric not null default 0,
  sugar numeric not null default 0,
  salt numeric not null default 0,
  micros jsonb not null default '{}'::jsonb,
  favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null,
  duration_min int not null default 60,
  progress int not null default 0,
  exercises jsonb not null default '[]'::jsonb,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.friends (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  level int not null default 0,
  streak int not null default 0,
  steps int not null default 0,
  aura text not null default 'New Aura',
  created_at timestamptz not null default now()
);

create table if not exists public.challenges (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  goal text not null,
  progress int not null default 0,
  reward_xp int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.health_providers (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_id text not null,
  name text not null,
  short text not null,
  connected boolean not null default false,
  selected boolean not null default false,
  status text not null default 'demo',
  steps int not null default 0,
  sleep_hours numeric not null default 0,
  sleep_deep_hours numeric not null default 0,
  sleep_rem_hours numeric not null default 0,
  sleep_score int not null default 0,
  stress int not null default 0,
  body_battery int not null default 0,
  active_calories int not null default 0,
  hrv int not null default 0,
  resting_heart_rate int not null default 0,
  last_sync text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, provider_id)
);

alter table public.health_providers add column if not exists sleep_deep_hours numeric not null default 0;
alter table public.health_providers add column if not exists sleep_rem_hours numeric not null default 0;
alter table public.health_providers add column if not exists sleep_score int not null default 0;

create table if not exists public.ai_messages (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.meals enable row level security;
alter table public.workouts enable row level security;
alter table public.friends enable row level security;
alter table public.challenges enable row level security;
alter table public.health_providers enable row level security;
alter table public.ai_messages enable row level security;


-- Safe rerun: drop old RLS policies before recreating them.
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "settings_select_own" on public.settings;
drop policy if exists "settings_insert_own" on public.settings;
drop policy if exists "settings_update_own" on public.settings;
drop policy if exists "meals_select_own" on public.meals;
drop policy if exists "meals_insert_own" on public.meals;
drop policy if exists "meals_update_own" on public.meals;
drop policy if exists "meals_delete_own" on public.meals;
drop policy if exists "workouts_select_own" on public.workouts;
drop policy if exists "workouts_insert_own" on public.workouts;
drop policy if exists "workouts_update_own" on public.workouts;
drop policy if exists "workouts_delete_own" on public.workouts;
drop policy if exists "friends_select_own" on public.friends;
drop policy if exists "friends_insert_own" on public.friends;
drop policy if exists "friends_update_own" on public.friends;
drop policy if exists "friends_delete_own" on public.friends;
drop policy if exists "challenges_select_own" on public.challenges;
drop policy if exists "challenges_insert_own" on public.challenges;
drop policy if exists "challenges_update_own" on public.challenges;
drop policy if exists "challenges_delete_own" on public.challenges;
drop policy if exists "health_select_own" on public.health_providers;
drop policy if exists "health_insert_own" on public.health_providers;
drop policy if exists "health_update_own" on public.health_providers;
drop policy if exists "health_delete_own" on public.health_providers;
drop policy if exists "ai_select_own" on public.ai_messages;
drop policy if exists "ai_insert_own" on public.ai_messages;
drop policy if exists "ai_delete_own" on public.ai_messages;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "settings_select_own" on public.settings for select using (auth.uid() = user_id);
create policy "settings_insert_own" on public.settings for insert with check (auth.uid() = user_id);
create policy "settings_update_own" on public.settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "meals_select_own" on public.meals for select using (auth.uid() = user_id);
create policy "meals_insert_own" on public.meals for insert with check (auth.uid() = user_id);
create policy "meals_update_own" on public.meals for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "meals_delete_own" on public.meals for delete using (auth.uid() = user_id);

create policy "workouts_select_own" on public.workouts for select using (auth.uid() = user_id);
create policy "workouts_insert_own" on public.workouts for insert with check (auth.uid() = user_id);
create policy "workouts_update_own" on public.workouts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "workouts_delete_own" on public.workouts for delete using (auth.uid() = user_id);

create policy "friends_select_own" on public.friends for select using (auth.uid() = user_id);
create policy "friends_insert_own" on public.friends for insert with check (auth.uid() = user_id);
create policy "friends_update_own" on public.friends for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "friends_delete_own" on public.friends for delete using (auth.uid() = user_id);

create policy "challenges_select_own" on public.challenges for select using (auth.uid() = user_id);
create policy "challenges_insert_own" on public.challenges for insert with check (auth.uid() = user_id);
create policy "challenges_update_own" on public.challenges for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "challenges_delete_own" on public.challenges for delete using (auth.uid() = user_id);

create policy "health_select_own" on public.health_providers for select using (auth.uid() = user_id);
create policy "health_insert_own" on public.health_providers for insert with check (auth.uid() = user_id);
create policy "health_update_own" on public.health_providers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "health_delete_own" on public.health_providers for delete using (auth.uid() = user_id);

create policy "ai_select_own" on public.ai_messages for select using (auth.uid() = user_id);
create policy "ai_insert_own" on public.ai_messages for insert with check (auth.uid() = user_id);
create policy "ai_delete_own" on public.ai_messages for delete using (auth.uid() = user_id);


-- Kryvio V16 launch tables. They are safe to keep even before the UI uses every field.
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free',
  stripe_customer_id text,
  stripe_subscription_id text,
  status text not null default 'inactive',
  current_period_end timestamptz,
  ai_monthly_limit int not null default 30,
  ai_used_this_month int not null default 0,
  scan_monthly_limit int not null default 20,
  scan_used_this_month int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.scan_events (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'barcode',
  barcode text,
  query text,
  product_name text,
  source text not null default 'openfoodfacts',
  success boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.verified_products (
  barcode text primary key,
  name text not null,
  brand text,
  country text,
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  micros jsonb not null default '{}'::jsonb,
  source text not null default 'manual',
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.exercise_prs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise text not null,
  weight numeric not null default 0,
  reps int not null default 1,
  estimated_one_rm numeric not null default 0,
  tier text not null default 'Unranked',
  age_at_lift int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.device_connections (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  status text not null default 'disconnected',
  access_token_encrypted text,
  refresh_token_encrypted text,
  scopes text[] not null default '{}',
  last_sync_at timestamptz,
  last_error text,
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
alter table public.scan_events enable row level security;
alter table public.verified_products enable row level security;
alter table public.exercise_prs enable row level security;
alter table public.device_connections enable row level security;

drop policy if exists "subscriptions_select_own" on public.subscriptions;
drop policy if exists "subscriptions_insert_own" on public.subscriptions;
drop policy if exists "subscriptions_update_own" on public.subscriptions;
drop policy if exists "scan_events_select_own" on public.scan_events;
drop policy if exists "scan_events_insert_own" on public.scan_events;
drop policy if exists "exercise_prs_select_own" on public.exercise_prs;
drop policy if exists "exercise_prs_insert_own" on public.exercise_prs;
drop policy if exists "device_connections_select_own" on public.device_connections;
drop policy if exists "device_connections_insert_own" on public.device_connections;
drop policy if exists "device_connections_update_own" on public.device_connections;
drop policy if exists "verified_products_read_all" on public.verified_products;

create policy "subscriptions_select_own" on public.subscriptions for select using (auth.uid() = user_id);
create policy "subscriptions_insert_own" on public.subscriptions for insert with check (auth.uid() = user_id);
create policy "subscriptions_update_own" on public.subscriptions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "scan_events_select_own" on public.scan_events for select using (auth.uid() = user_id);
create policy "scan_events_insert_own" on public.scan_events for insert with check (auth.uid() = user_id);
create policy "exercise_prs_select_own" on public.exercise_prs for select using (auth.uid() = user_id);
create policy "exercise_prs_insert_own" on public.exercise_prs for insert with check (auth.uid() = user_id);
create policy "device_connections_select_own" on public.device_connections for select using (auth.uid() = user_id);
create policy "device_connections_insert_own" on public.device_connections for insert with check (auth.uid() = user_id);
create policy "device_connections_update_own" on public.device_connections for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "verified_products_read_all" on public.verified_products for select using (true);

-- Kryvio V19 Production Core additions. Safe to run again.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  month_key text not null,
  messages_used int not null default 0,
  scans_used int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, month_key)
);

create table if not exists public.social_connections (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  connected boolean not null default true,
  provider_email text,
  last_seen_at timestamptz not null default now(),
  primary key (user_id, provider)
);

alter table public.ai_usage enable row level security;
alter table public.social_connections enable row level security;

drop policy if exists "ai_usage_select_own" on public.ai_usage;
drop policy if exists "ai_usage_insert_own" on public.ai_usage;
drop policy if exists "ai_usage_update_own" on public.ai_usage;
drop policy if exists "social_connections_select_own" on public.social_connections;
drop policy if exists "social_connections_insert_own" on public.social_connections;
drop policy if exists "social_connections_update_own" on public.social_connections;

create policy "ai_usage_select_own" on public.ai_usage for select using (auth.uid() = user_id);
create policy "ai_usage_insert_own" on public.ai_usage for insert with check (auth.uid() = user_id);
create policy "ai_usage_update_own" on public.ai_usage for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "social_connections_select_own" on public.social_connections for select using (auth.uid() = user_id);
create policy "social_connections_insert_own" on public.social_connections for insert with check (auth.uid() = user_id);
create policy "social_connections_update_own" on public.social_connections for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Kryvio V19 Pro System additions. Safe to run again.
alter table public.subscriptions add column if not exists ai_daily_limit int not null default 3;
alter table public.subscriptions add column if not exists priority_coach boolean not null default false;
alter table public.subscriptions add column if not exists feature_flags jsonb not null default '{}'::jsonb;

create table if not exists public.workout_memory_notes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  raw_text text not null,
  parsed jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.user_events (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  title text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.workout_memory_notes enable row level security;
alter table public.user_events enable row level security;

drop policy if exists "workout_memory_select_own" on public.workout_memory_notes;
drop policy if exists "workout_memory_insert_own" on public.workout_memory_notes;
drop policy if exists "workout_memory_delete_own" on public.workout_memory_notes;
drop policy if exists "user_events_select_own" on public.user_events;
drop policy if exists "user_events_insert_own" on public.user_events;

create policy "workout_memory_select_own" on public.workout_memory_notes for select using (auth.uid() = user_id);
create policy "workout_memory_insert_own" on public.workout_memory_notes for insert with check (auth.uid() = user_id);
create policy "workout_memory_delete_own" on public.workout_memory_notes for delete using (auth.uid() = user_id);
create policy "user_events_select_own" on public.user_events for select using (auth.uid() = user_id);
create policy "user_events_insert_own" on public.user_events for insert with check (auth.uid() = user_id);

-- Kryvio V22: rewards, scan credits, AI food scan, sources, i18n
alter table public.profiles add column if not exists locale text not null default 'en';
alter table public.settings add column if not exists locale text not null default 'en';
alter table public.settings add column if not exists theme text not null default 'dark';
alter table public.settings add column if not exists sound boolean not null default false;
alter table public.settings add column if not exists show_scan_credits boolean not null default true;
alter table public.settings add column if not exists reward_animations boolean not null default true;
alter table public.settings add column if not exists calorie_unit text not null default 'kcal';
alter table public.settings add column if not exists weight_unit text not null default 'kg';
alter table public.settings add column if not exists halal boolean not null default false;
alter table public.settings add column if not exists no_pork boolean not null default false;
alter table public.settings add column if not exists allergies text not null default '';
alter table public.settings add column if not exists rest_timer_seconds int not null default 120;
alter table public.settings add column if not exists auto_progression boolean not null default true;
alter table public.settings add column if not exists rpe_tracking boolean not null default true;
alter table public.settings add column if not exists sync_source text not null default 'none';
alter table public.settings add column if not exists demo_health_data boolean not null default false;
alter table public.settings add column if not exists morning_briefing_enabled boolean not null default false;
alter table public.settings add column if not exists morning_briefing_time time without time zone not null default time '07:30';
alter table public.meals add column if not exists grams numeric not null default 0;
alter table public.meals add column if not exists source text not null default 'manual';
alter table public.challenges add column if not exists key text;
alter table public.challenges add column if not exists type text not null default 'weekly';
alter table public.challenges add column if not exists target int not null default 1;
alter table public.challenges add column if not exists reward_type text not null default 'xp';
alter table public.challenges add column if not exists reward_amount int not null default 0;
alter table public.challenges add column if not exists completed boolean not null default false;
alter table public.challenges add column if not exists claimed boolean not null default false;

create table if not exists public.reward_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  barcode_scan_credits int not null default 5,
  ai_scan_credits int not null default 1,
  premium_trial_days int not null default 0,
  xp int not null default 0,
  level int not null default 0,
  streak_days int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.food_scan_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  image_url text,
  status text not null default 'created',
  model text,
  locale text not null default 'en',
  created_at timestamptz not null default now()
);

create table if not exists public.food_scan_items (
  id text primary key,
  scan_session_id text references public.food_scan_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  estimated_grams numeric not null default 0,
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  confidence numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_entries (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_type text not null,
  food_name text not null,
  grams numeric not null default 0,
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  source text not null default 'manual',
  created_at timestamptz not null default now()
);

create table if not exists public.user_challenges (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null,
  progress int not null default 0,
  completed boolean not null default false,
  claimed boolean not null default false,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  claimed_at timestamptz
);

create table if not exists public.scan_usage_logs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  scan_type text not null,
  source text not null,
  created_at timestamptz not null default now()
);

alter table public.reward_wallets enable row level security;
alter table public.food_scan_sessions enable row level security;
alter table public.food_scan_items enable row level security;
alter table public.meal_entries enable row level security;
alter table public.user_challenges enable row level security;
alter table public.scan_usage_logs enable row level security;

drop policy if exists "wallet_select_own" on public.reward_wallets;
drop policy if exists "wallet_insert_own" on public.reward_wallets;
drop policy if exists "wallet_update_own" on public.reward_wallets;
drop policy if exists "food_scan_sessions_select_own" on public.food_scan_sessions;
drop policy if exists "food_scan_sessions_insert_own" on public.food_scan_sessions;
drop policy if exists "food_scan_items_select_own" on public.food_scan_items;
drop policy if exists "food_scan_items_insert_own" on public.food_scan_items;
drop policy if exists "meal_entries_select_own" on public.meal_entries;
drop policy if exists "meal_entries_insert_own" on public.meal_entries;
drop policy if exists "meal_entries_update_own" on public.meal_entries;
drop policy if exists "meal_entries_delete_own" on public.meal_entries;
drop policy if exists "user_challenges_select_own" on public.user_challenges;
drop policy if exists "user_challenges_insert_own" on public.user_challenges;
drop policy if exists "user_challenges_update_own" on public.user_challenges;
drop policy if exists "scan_usage_select_own" on public.scan_usage_logs;
drop policy if exists "scan_usage_insert_own" on public.scan_usage_logs;

create policy "wallet_select_own" on public.reward_wallets for select using (auth.uid() = user_id);
create policy "wallet_insert_own" on public.reward_wallets for insert with check (auth.uid() = user_id);
create policy "wallet_update_own" on public.reward_wallets for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "food_scan_sessions_select_own" on public.food_scan_sessions for select using (auth.uid() = user_id);
create policy "food_scan_sessions_insert_own" on public.food_scan_sessions for insert with check (auth.uid() = user_id);
create policy "food_scan_items_select_own" on public.food_scan_items for select using (auth.uid() = user_id);
create policy "food_scan_items_insert_own" on public.food_scan_items for insert with check (auth.uid() = user_id);
create policy "meal_entries_select_own" on public.meal_entries for select using (auth.uid() = user_id);
create policy "meal_entries_insert_own" on public.meal_entries for insert with check (auth.uid() = user_id);
create policy "meal_entries_update_own" on public.meal_entries for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "meal_entries_delete_own" on public.meal_entries for delete using (auth.uid() = user_id);
create policy "user_challenges_select_own" on public.user_challenges for select using (auth.uid() = user_id);
create policy "user_challenges_insert_own" on public.user_challenges for insert with check (auth.uid() = user_id);
create policy "user_challenges_update_own" on public.user_challenges for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "scan_usage_select_own" on public.scan_usage_logs for select using (auth.uid() = user_id);
create policy "scan_usage_insert_own" on public.scan_usage_logs for insert with check (auth.uid() = user_id);

-- Kryvio V23: performance indexes for app shell, plan guard and daily pages. Safe to run again.
create index if not exists idx_profiles_id_onboarding on public.profiles (id, onboarding_done);
create index if not exists idx_meals_user_created on public.meals (user_id, created_at desc);
create index if not exists idx_workouts_user_created on public.workouts (user_id, created_at desc);
create index if not exists idx_challenges_user_status on public.challenges (user_id, completed, claimed);
create index if not exists idx_ai_messages_user_created on public.ai_messages (user_id, created_at asc);
create index if not exists idx_health_providers_user on public.health_providers (user_id);
create index if not exists idx_reward_wallets_user on public.reward_wallets (user_id);
create index if not exists idx_subscriptions_user on public.subscriptions (user_id);
create index if not exists idx_scan_usage_user_created on public.scan_usage_logs (user_id, created_at desc);

-- Kryvio V26: premium daily loop. Additive and safe to run repeatedly.
create table if not exists public.daily_checkins (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  sleep_hours numeric not null check (sleep_hours between 0 and 16),
  energy int not null check (energy between 1 and 5),
  stress int not null check (stress between 1 and 5),
  soreness int not null check (soreness between 1 and 5),
  notes text not null default '',
  source text not null default 'manual' check (source = 'manual'),
  created_at timestamptz not null default now(),
  unique (user_id, date_key)
);

create table if not exists public.daily_decisions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  action text not null check (action in ('nutrition', 'training', 'recovery')),
  action_label_key text not null,
  route text not null,
  reasons text[] not null default '{}',
  readiness int check (readiness between 0 and 100),
  food_gap jsonb not null default '{}'::jsonb,
  workout_suggestion jsonb not null default '{}'::jsonb,
  confidence numeric not null check (confidence between 0 and 1),
  generated_at timestamptz not null default now(),
  unique (user_id, date_key)
);

create table if not exists public.coach_action_proposals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  summary text not null,
  action_type text not null check (action_type in ('open_nutrition', 'start_workout', 'adjust_targets', 'recovery_checkin')),
  route text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.daily_checkins enable row level security;
alter table public.daily_decisions enable row level security;
alter table public.coach_action_proposals enable row level security;

revoke all on table public.daily_checkins from anon;
revoke all on table public.daily_decisions from anon;
revoke all on table public.coach_action_proposals from anon;
revoke truncate, references, trigger on table public.daily_checkins from authenticated;
revoke truncate, references, trigger on table public.daily_decisions from authenticated;
revoke truncate, references, trigger on table public.coach_action_proposals from authenticated;
grant select, insert, update, delete on table public.daily_checkins to authenticated;
grant select, insert, update, delete on table public.daily_decisions to authenticated;
grant select, insert, update, delete on table public.coach_action_proposals to authenticated;

-- Legacy hardening: this SECURITY DEFINER helper is not used by the client.
-- Keep it unavailable through the public Data API unless a server-only flow is added.
do $$
begin
  if to_regprocedure('public.search_kryvio_users(text)') is not null then
    execute 'revoke execute on function public.search_kryvio_users(text) from public, anon, authenticated';
  end if;
end
$$;

drop policy if exists "daily_checkins_select_own" on public.daily_checkins;
drop policy if exists "daily_checkins_insert_own" on public.daily_checkins;
drop policy if exists "daily_checkins_update_own" on public.daily_checkins;
drop policy if exists "daily_checkins_delete_own" on public.daily_checkins;
create policy "daily_checkins_select_own" on public.daily_checkins for select to authenticated using ((select auth.uid()) = user_id);
create policy "daily_checkins_insert_own" on public.daily_checkins for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "daily_checkins_update_own" on public.daily_checkins for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "daily_checkins_delete_own" on public.daily_checkins for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "daily_decisions_select_own" on public.daily_decisions;
drop policy if exists "daily_decisions_insert_own" on public.daily_decisions;
drop policy if exists "daily_decisions_update_own" on public.daily_decisions;
drop policy if exists "daily_decisions_delete_own" on public.daily_decisions;
create policy "daily_decisions_select_own" on public.daily_decisions for select to authenticated using ((select auth.uid()) = user_id);
create policy "daily_decisions_insert_own" on public.daily_decisions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "daily_decisions_update_own" on public.daily_decisions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "daily_decisions_delete_own" on public.daily_decisions for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "coach_proposals_select_own" on public.coach_action_proposals;
drop policy if exists "coach_proposals_insert_own" on public.coach_action_proposals;
drop policy if exists "coach_proposals_update_own" on public.coach_action_proposals;
drop policy if exists "coach_proposals_delete_own" on public.coach_action_proposals;
create policy "coach_proposals_select_own" on public.coach_action_proposals for select to authenticated using ((select auth.uid()) = user_id);
create policy "coach_proposals_insert_own" on public.coach_action_proposals for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "coach_proposals_update_own" on public.coach_action_proposals for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "coach_proposals_delete_own" on public.coach_action_proposals for delete to authenticated using ((select auth.uid()) = user_id);

create index if not exists idx_daily_checkins_user_date on public.daily_checkins (user_id, date_key desc);
create index if not exists idx_daily_decisions_user_date on public.daily_decisions (user_id, date_key desc);
create index if not exists idx_coach_proposals_user_status on public.coach_action_proposals (user_id, status, created_at desc);
-- END SOURCE: supabase/schema.sql

-- BEGIN SOURCE: supabase/migrations/20260701210000_v29_adaptive_recovery_native_premium.sql
-- Kryvio V29: adaptive recovery, premium recipes, native health summaries and Stripe hardening.

create or replace function public.v29_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

alter table public.subscriptions
  add column if not exists stripe_price_id text,
  add column if not exists cancel_at_period_end boolean not null default false;

drop policy if exists subscriptions_insert_own on public.subscriptions;
drop policy if exists subscriptions_update_own on public.subscriptions;
drop policy if exists subscriptions_delete_own on public.subscriptions;
drop policy if exists subscriptions_select_own on public.subscriptions;
create policy subscriptions_select_own on public.subscriptions
  for select to authenticated
  using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;

create or replace function public.v29_create_free_subscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'inactive')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists v29_create_free_subscription on auth.users;
create trigger v29_create_free_subscription
after insert on auth.users
for each row execute function public.v29_create_free_subscription();

insert into public.subscriptions (user_id, plan, status)
select id, 'free', 'inactive' from auth.users
on conflict (user_id) do nothing;

create or replace function public.has_paid_entitlement(required_plan text default 'pro')
returns boolean
language sql
stable
security definer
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
revoke all on function public.has_paid_entitlement(text) from public;
grant execute on function public.has_paid_entitlement(text) to authenticated, service_role;

create table if not exists public.health_daily_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  source text not null check (source in ('healthkit', 'health_connect', 'manual', 'provider')),
  source_record_id text,
  timezone text not null default 'UTC',
  steps integer not null default 0 check (steps >= 0),
  active_energy_kcal numeric not null default 0 check (active_energy_kcal >= 0),
  sleep_minutes integer not null default 0 check (sleep_minutes between 0 and 1440),
  deep_sleep_minutes integer not null default 0 check (deep_sleep_minutes between 0 and 1440),
  rem_sleep_minutes integer not null default 0 check (rem_sleep_minutes between 0 and 1440),
  hrv_ms numeric,
  hrv_method text not null default 'unknown' check (hrv_method in ('sdnn', 'rmssd', 'unknown')),
  resting_heart_rate numeric,
  workout_load numeric not null default 0 check (workout_load >= 0),
  coverage numeric not null default 0 check (coverage between 0 and 1),
  source_updated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key, source, hrv_method)
);
create index if not exists health_daily_summaries_user_date_idx on public.health_daily_summaries (user_id, date_key desc);
alter table public.health_daily_summaries enable row level security;
drop policy if exists health_daily_summaries_select_own on public.health_daily_summaries;
drop policy if exists health_daily_summaries_insert_own on public.health_daily_summaries;
drop policy if exists health_daily_summaries_update_own on public.health_daily_summaries;
drop policy if exists health_daily_summaries_delete_own on public.health_daily_summaries;
create policy health_daily_summaries_select_own on public.health_daily_summaries for select to authenticated using ((select auth.uid()) = user_id);
create policy health_daily_summaries_insert_own on public.health_daily_summaries for insert to authenticated with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy health_daily_summaries_update_own on public.health_daily_summaries for update to authenticated using ((select auth.uid()) = user_id and public.has_paid_entitlement('pro')) with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy health_daily_summaries_delete_own on public.health_daily_summaries for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.health_daily_summaries to authenticated;
drop trigger if exists health_daily_summaries_updated_at on public.health_daily_summaries;
create trigger health_daily_summaries_updated_at before update on public.health_daily_summaries for each row execute function public.v29_set_updated_at();

create table if not exists public.recovery_daily_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  readiness integer not null check (readiness between 0 and 100),
  confidence numeric not null check (confidence between 0 and 1),
  band text not null check (band in ('ready', 'balanced', 'recovery')),
  carryover integer not null default 0,
  tomorrow_forecast integer not null check (tomorrow_forecast between 0 and 100),
  personalized boolean not null default false,
  baseline_days integer not null default 0,
  data_age_hours numeric,
  reasons text[] not null default '{}',
  signal_scores jsonb not null default '{}',
  adaptive_energy_plan jsonb not null default '{}',
  algorithm_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key)
);
create index if not exists recovery_daily_states_user_date_idx on public.recovery_daily_states (user_id, date_key desc);
alter table public.recovery_daily_states enable row level security;
drop policy if exists recovery_daily_states_select_own on public.recovery_daily_states;
drop policy if exists recovery_daily_states_insert_own on public.recovery_daily_states;
drop policy if exists recovery_daily_states_update_own on public.recovery_daily_states;
create policy recovery_daily_states_select_own on public.recovery_daily_states for select to authenticated using ((select auth.uid()) = user_id);
create policy recovery_daily_states_insert_own on public.recovery_daily_states for insert to authenticated with check ((select auth.uid()) = user_id);
create policy recovery_daily_states_update_own on public.recovery_daily_states for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.recovery_daily_states to authenticated;
drop trigger if exists recovery_daily_states_updated_at on public.recovery_daily_states;
create trigger recovery_daily_states_updated_at before update on public.recovery_daily_states for each row execute function public.v29_set_updated_at();

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  image_path text not null,
  tags text[] not null default '{}',
  minutes integer not null check (minutes > 0),
  servings integer not null check (servings > 0),
  ingredient_payload jsonb not null default '[]',
  macro_payload jsonb not null default '{}',
  allergens text[] not null default '{}',
  steps_payload jsonb not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.recipes enable row level security;
drop policy if exists recipes_paid_select on public.recipes;
create policy recipes_paid_select on public.recipes for select to authenticated using (public.has_paid_entitlement('pro'));
grant select on public.recipes to authenticated;
drop trigger if exists recipes_updated_at on public.recipes;
create trigger recipes_updated_at before update on public.recipes for each row execute function public.v29_set_updated_at();

create table if not exists public.recipe_translations (
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  locale text not null check (locale in ('de', 'en', 'tr')),
  title text not null,
  description text not null,
  ingredient_labels jsonb not null default '{}',
  steps text[] not null default '{}',
  primary key (recipe_id, locale)
);
create index if not exists recipe_translations_locale_idx on public.recipe_translations (locale, recipe_id);
alter table public.recipe_translations enable row level security;
drop policy if exists recipe_translations_paid_select on public.recipe_translations;
create policy recipe_translations_paid_select on public.recipe_translations for select to authenticated using (public.has_paid_entitlement('pro'));
grant select on public.recipe_translations to authenticated;

create table if not exists public.recipe_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index if not exists recipe_favorites_recipe_idx on public.recipe_favorites (recipe_id);
alter table public.recipe_favorites enable row level security;
drop policy if exists recipe_favorites_select_own on public.recipe_favorites;
drop policy if exists recipe_favorites_insert_own on public.recipe_favorites;
drop policy if exists recipe_favorites_delete_own on public.recipe_favorites;
create policy recipe_favorites_select_own on public.recipe_favorites for select to authenticated using ((select auth.uid()) = user_id);
create policy recipe_favorites_insert_own on public.recipe_favorites for insert to authenticated with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy recipe_favorites_delete_own on public.recipe_favorites for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, delete on public.recipe_favorites to authenticated;

create table if not exists public.user_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  locale text not null default 'de' check (locale in ('de', 'en', 'tr')),
  ingredient_payload jsonb not null default '[]',
  macro_payload jsonb not null default '{}',
  steps text[] not null default '{}',
  source text not null default 'manual' check (source in ('manual', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists user_recipes_user_created_idx on public.user_recipes (user_id, created_at desc);
alter table public.user_recipes enable row level security;
drop policy if exists user_recipes_select_own on public.user_recipes;
drop policy if exists user_recipes_insert_own on public.user_recipes;
drop policy if exists user_recipes_update_own on public.user_recipes;
drop policy if exists user_recipes_delete_own on public.user_recipes;
create policy user_recipes_select_own on public.user_recipes for select to authenticated using ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy user_recipes_insert_own on public.user_recipes for insert to authenticated with check ((select auth.uid()) = user_id and public.has_paid_entitlement(case when source = 'ai' then 'ultra' else 'pro' end));
create policy user_recipes_update_own on public.user_recipes for update to authenticated using ((select auth.uid()) = user_id and public.has_paid_entitlement('pro')) with check ((select auth.uid()) = user_id and public.has_paid_entitlement(case when source = 'ai' then 'ultra' else 'pro' end));
create policy user_recipes_delete_own on public.user_recipes for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.user_recipes to authenticated;
drop trigger if exists user_recipes_updated_at on public.user_recipes;
create trigger user_recipes_updated_at before update on public.user_recipes for each row execute function public.v29_set_updated_at();

create table if not exists public.stripe_events (
  id text primary key,
  event_type text not null,
  livemode boolean not null default false,
  payload_version text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  failed_at timestamptz
);
create index if not exists stripe_events_created_idx on public.stripe_events (created_at desc);
alter table public.stripe_events enable row level security;
revoke all on public.stripe_events from anon, authenticated;

alter table public.device_connections
  add column if not exists platform text,
  add column if not exists permission_status jsonb not null default '{}',
  add column if not exists sync_cursor text,
  add column if not exists measurement_methods jsonb not null default '{}';
create unique index if not exists device_connections_user_provider_uidx on public.device_connections (user_id, provider);
drop policy if exists device_connections_select_own on public.device_connections;
drop policy if exists device_connections_insert_own on public.device_connections;
drop policy if exists device_connections_update_own on public.device_connections;
drop policy if exists device_connections_delete_own on public.device_connections;
create policy device_connections_select_own on public.device_connections for select to authenticated using ((select auth.uid()) = user_id);
create policy device_connections_insert_own on public.device_connections for insert to authenticated with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy device_connections_update_own on public.device_connections for update to authenticated using ((select auth.uid()) = user_id and public.has_paid_entitlement('pro')) with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy device_connections_delete_own on public.device_connections for delete to authenticated using ((select auth.uid()) = user_id);

create index if not exists meals_user_id_idx on public.meals (user_id);
create index if not exists workouts_user_id_idx on public.workouts (user_id);
create index if not exists daily_checkins_user_date_idx on public.daily_checkins (user_id, date_key desc);
create index if not exists daily_decisions_user_date_idx on public.daily_decisions (user_id, date_key desc);
create index if not exists coach_action_proposals_user_created_idx on public.coach_action_proposals (user_id, created_at desc);
-- END SOURCE: supabase/migrations/20260701210000_v29_adaptive_recovery_native_premium.sql

-- BEGIN SOURCE: supabase/migrations/20260701211500_v29_advisor_hardening.sql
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
-- END SOURCE: supabase/migrations/20260701211500_v29_advisor_hardening.sql

-- BEGIN SOURCE: supabase/migrations/20260702151644_v30_global_fuel_training_os.sql
-- Kryvio V30: reusable workout templates and explicit session lifecycle.

create table if not exists public.workout_templates (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  activity_type text not null default 'strength' check (activity_type in ('strength', 'run', 'ride', 'mobility', 'cardio')),
  type text not null,
  duration_min integer not null default 45 check (duration_min between 1 and 1440),
  exercises jsonb not null default '[]'::jsonb,
  favorite boolean not null default false,
  source text not null default 'user' check (source in ('user', 'onboarding', 'kryvio')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workout_templates_user_updated_idx on public.workout_templates (user_id, favorite desc, updated_at desc);
alter table public.workout_templates enable row level security;
drop policy if exists workout_templates_select_own on public.workout_templates;
drop policy if exists workout_templates_insert_own on public.workout_templates;
drop policy if exists workout_templates_update_own on public.workout_templates;
drop policy if exists workout_templates_delete_own on public.workout_templates;
create policy workout_templates_select_own on public.workout_templates for select to authenticated using ((select auth.uid()) = user_id);
create policy workout_templates_insert_own on public.workout_templates for insert to authenticated with check ((select auth.uid()) = user_id);
create policy workout_templates_update_own on public.workout_templates for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy workout_templates_delete_own on public.workout_templates for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.workout_templates to authenticated;
drop trigger if exists workout_templates_updated_at on public.workout_templates;
create trigger workout_templates_updated_at before update on public.workout_templates for each row execute function public.v29_set_updated_at();

alter table public.workouts
  add column if not exists template_id text,
  add column if not exists status text not null default 'planned',
  add column if not exists activity_type text not null default 'strength',
  add column if not exists started_at timestamptz,
  add column if not exists paused_at timestamptz,
  add column if not exists ended_at timestamptz,
  add column if not exists elapsed_seconds integer not null default 0,
  add column if not exists metrics jsonb not null default '{}'::jsonb,
  add column if not exists recovery_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists source text not null default 'manual';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'workouts_template_id_fkey') then
    alter table public.workouts add constraint workouts_template_id_fkey foreign key (template_id) references public.workout_templates(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workouts_status_check') then
    alter table public.workouts add constraint workouts_status_check check (status in ('planned', 'active', 'paused', 'completed', 'canceled'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workouts_activity_type_check') then
    alter table public.workouts add constraint workouts_activity_type_check check (activity_type in ('strength', 'run', 'ride', 'mobility', 'cardio'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workouts_elapsed_seconds_check') then
    alter table public.workouts add constraint workouts_elapsed_seconds_check check (elapsed_seconds >= 0);
  end if;
end $$;

update public.workouts
set status = case when completed then 'completed' else 'planned' end,
    activity_type = case when type = 'Mobility' then 'mobility' when type = 'Cardio' then 'cardio' else 'strength' end,
    ended_at = case when completed then coalesce(ended_at, updated_at, created_at) else ended_at end
where status = 'planned';

insert into public.workout_templates (id, user_id, name, activity_type, type, duration_min, exercises, favorite, source, created_at, updated_at)
select
  'legacy-template-' || substr(md5(w.user_id::text || ':' || w.id), 1, 24),
  w.user_id,
  w.name,
  w.activity_type,
  w.type,
  w.duration_min,
  w.exercises,
  false,
  'onboarding',
  w.created_at,
  coalesce(w.updated_at, w.created_at)
from public.workouts w
where w.completed = false
on conflict (id) do nothing;

update public.workouts
set status = 'canceled', ended_at = coalesce(ended_at, now()), source = 'onboarding'
where completed = false and status = 'planned';

create unique index if not exists workouts_one_live_session_per_user_idx
  on public.workouts (user_id)
  where status in ('active', 'paused');
create index if not exists workouts_user_status_created_idx on public.workouts (user_id, status, created_at desc);
-- END SOURCE: supabase/migrations/20260702151644_v30_global_fuel_training_os.sql

-- BEGIN SOURCE: supabase/migrations/20260702160000_v29_seed_recipe_catalog.sql
-- Seed stable recipe identities used by favorites. Localized content remains versioned with the app catalog.

insert into public.recipes (slug, image_path, tags, minutes, servings)
values
  ('skyr-berry-power-bowl', '/recipes/skyr-berry-power-bowl.png', array['high_protein','quick'], 8, 1),
  ('egg-avocado-rye', '/recipes/egg-avocado-rye.png', array['quick','halal'], 12, 1),
  ('overnight-protein-oats', '/recipes/overnight-protein-oats.png', array['high_protein','meal_prep'], 7, 1),
  ('tofu-scramble-toast', '/recipes/tofu-scramble-toast.png', array['vegan','high_protein'], 16, 1),
  ('cottage-apple-crunch', '/recipes/cottage-apple-crunch.png', array['high_protein','quick'], 6, 1),
  ('banana-protein-pancakes', '/recipes/banana-protein-pancakes.png', array['high_protein','vegetarian'], 18, 2),
  ('chicken-rice-balance-bowl', '/recipes/chicken-rice-balance-bowl.png', array['high_protein','meal_prep','halal'], 28, 2),
  ('salmon-potato-greens', '/recipes/salmon-potato-greens.png', array['recovery','high_protein'], 32, 2),
  ('turkey-quinoa-meal-prep', '/recipes/turkey-quinoa-meal-prep.png', array['meal_prep','high_protein','halal'], 30, 2),
  ('beef-broccoli-noodles', '/recipes/beef-broccoli-noodles.png', array['high_protein','halal'], 24, 2),
  ('lemon-chicken-couscous', '/recipes/chicken-rice-balance-bowl.png', array['quick','high_protein','halal'], 22, 2),
  ('tuna-bean-salad', '/recipes/chicken-rice-balance-bowl.png', array['quick','high_protein'], 10, 2),
  ('teriyaki-tofu-rice', '/recipes/tofu-scramble-toast.png', array['vegan','meal_prep'], 27, 2),
  ('lentil-feta-bowl', '/recipes/tofu-scramble-toast.png', array['vegetarian','meal_prep'], 16, 2),
  ('chickpea-spinach-curry', '/recipes/tofu-scramble-toast.png', array['vegan','meal_prep'], 28, 3),
  ('vegan-power-chili', '/recipes/tofu-scramble-toast.png', array['vegan','meal_prep','recovery'], 35, 4),
  ('shrimp-edamame-noodles', '/recipes/skyr-berry-power-bowl.png', array['quick','high_protein'], 19, 2),
  ('turkey-meatballs-tomato', '/recipes/turkey-quinoa-meal-prep.png', array['high_protein','halal','meal_prep'], 36, 3),
  ('chicken-burrito-bowl', '/recipes/turkey-quinoa-meal-prep.png', array['high_protein','meal_prep','halal'], 26, 2),
  ('falafel-hummus-plate', '/recipes/tofu-scramble-toast.png', array['vegan','halal'], 20, 2),
  ('recovery-berry-smoothie', '/recipes/skyr-berry-power-bowl.png', array['recovery','high_protein','quick'], 5, 1),
  ('mango-skyr-shake', '/recipes/skyr-berry-power-bowl.png', array['quick','high_protein'], 5, 1),
  ('cocoa-banana-recovery-oats', '/recipes/salmon-potato-greens.png', array['recovery','high_protein'], 11, 1),
  ('protein-yogurt-bark', '/recipes/turkey-quinoa-meal-prep.png', array['high_protein','meal_prep'], 10, 4),
  ('date-almond-bites', '/recipes/skyr-berry-power-bowl.png', array['vegan','quick'], 12, 8),
  ('cottage-cheese-wraps', '/recipes/skyr-berry-power-bowl.png', array['quick','high_protein'], 9, 2),
  ('quick-egg-fried-rice', '/recipes/skyr-berry-power-bowl.png', array['quick','vegetarian'], 14, 2),
  ('pesto-chicken-pasta', '/recipes/turkey-quinoa-meal-prep.png', array['high_protein','meal_prep','halal'], 24, 3),
  ('sesame-salmon-soba', '/recipes/salmon-potato-greens.png', array['recovery','high_protein'], 27, 2),
  ('red-lentil-recovery-soup', '/recipes/tofu-scramble-toast.png', array['vegan','recovery','meal_prep'], 32, 4)
on conflict (slug) do update set
  image_path = excluded.image_path,
  tags = excluded.tags,
  minutes = excluded.minutes,
  servings = excluded.servings,
  updated_at = now();
-- END SOURCE: supabase/migrations/20260702160000_v29_seed_recipe_catalog.sql

-- BEGIN SOURCE: supabase/migrations/20260703062234_v30_advisor_followup.sql
-- Cover the V30 workout-template foreign key used by plan deletion and session history queries.
create index if not exists workouts_template_id_idx on public.workouts (template_id) where template_id is not null;
-- END SOURCE: supabase/migrations/20260703062234_v30_advisor_followup.sql

-- BEGIN SOURCE: supabase/migrations/20260703171103_v31_morning_briefing_settings.sql
-- Kryvio V31: synced preference for the device-local morning briefing.
alter table public.settings
  add column if not exists morning_briefing_enabled boolean not null default false,
  add column if not exists morning_briefing_time time without time zone not null default time '07:30';

comment on column public.settings.morning_briefing_enabled is 'User consent for a device-local notification; no health values are stored in notification payloads.';
comment on column public.settings.morning_briefing_time is 'Local device time used to schedule the morning briefing.';
-- END SOURCE: supabase/migrations/20260703171103_v31_morning_briefing_settings.sql

-- BEGIN SOURCE: supabase/migrations/20260704174519_v32_accurate_intelligence.sql
alter table public.recovery_daily_states
  alter column readiness drop not null,
  alter column tomorrow_forecast drop not null,
  add column if not exists readiness_low integer,
  add column if not exists readiness_high integer,
  add column if not exists forecast_low integer,
  add column if not exists forecast_high integer,
  add column if not exists input_coverage numeric not null default 0,
  add column if not exists freshness text not null default 'missing',
  add column if not exists insufficient_data boolean not null default false,
  add column if not exists computed_at timestamptz not null default now();

alter table public.recovery_daily_states
  drop constraint if exists recovery_daily_states_readiness_range_check,
  add constraint recovery_daily_states_readiness_range_check check (
    (readiness_low is null and readiness_high is null)
    or (readiness_low between 0 and 100 and readiness_high between 0 and 100 and readiness_low <= readiness_high)
  ),
  drop constraint if exists recovery_daily_states_forecast_range_check,
  add constraint recovery_daily_states_forecast_range_check check (
    (forecast_low is null and forecast_high is null)
    or (forecast_low between 0 and 100 and forecast_high between 0 and 100 and forecast_low <= forecast_high)
  ),
  drop constraint if exists recovery_daily_states_input_coverage_check,
  add constraint recovery_daily_states_input_coverage_check check (input_coverage between 0 and 1),
  drop constraint if exists recovery_daily_states_freshness_check,
  add constraint recovery_daily_states_freshness_check check (freshness in ('current', 'aging', 'stale', 'missing'));

create table if not exists public.food_scan_corrections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  normalized_food_key text not null check (char_length(normalized_food_key) between 1 and 120),
  locale text not null check (locale in ('de', 'en', 'tr')),
  estimated_grams numeric not null check (estimated_grams > 0 and estimated_grams <= 3000),
  confirmed_grams numeric not null check (confirmed_grams > 0 and confirmed_grams <= 3000),
  estimated_nutrition jsonb not null default '{}'::jsonb,
  confirmed_nutrition jsonb not null default '{}'::jsonb,
  source_food_id text,
  nutrition_source text check (nutrition_source is null or nutrition_source in ('recent', 'local', 'open_food_facts', 'usda')),
  created_at timestamptz not null default now()
);

create index if not exists food_scan_corrections_user_food_created_idx
  on public.food_scan_corrections (user_id, normalized_food_key, created_at desc);

alter table public.food_scan_corrections enable row level security;
drop policy if exists food_scan_corrections_select_own on public.food_scan_corrections;
drop policy if exists food_scan_corrections_insert_own on public.food_scan_corrections;
drop policy if exists food_scan_corrections_delete_own on public.food_scan_corrections;
create policy food_scan_corrections_select_own on public.food_scan_corrections
  for select to authenticated using ((select auth.uid()) = user_id);
create policy food_scan_corrections_insert_own on public.food_scan_corrections
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy food_scan_corrections_delete_own on public.food_scan_corrections
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.food_scan_corrections from anon;
grant select, insert, delete on public.food_scan_corrections to authenticated, service_role;
grant select, insert, update on public.recovery_daily_states to authenticated, service_role;
-- END SOURCE: supabase/migrations/20260704174519_v32_accurate_intelligence.sql

-- BEGIN SOURCE: supabase/migrations/20260709115011_v32_nullable_daily_decision_readiness.sql
alter table public.daily_decisions
  alter column readiness drop not null;
-- END SOURCE: supabase/migrations/20260709115011_v32_nullable_daily_decision_readiness.sql

-- BEGIN SOURCE: supabase/migrations/20260710105634_v35_closed_beta_signature.sql
-- Kryvio V35: invite-only beta access and private in-app feedback.

create table if not exists public.beta_invites (
  id uuid primary key default gen_random_uuid(),
  email_normalized text not null unique,
  plan text not null default 'ultra' check (plan in ('pro', 'ultra')),
  status text not null default 'invited' check (status in ('owner', 'invited', 'accepted', 'revoked')),
  expires_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint beta_invites_normalized_email check (email_normalized = lower(btrim(email_normalized)))
);

create index if not exists beta_invites_accepted_by_idx on public.beta_invites (accepted_by) where accepted_by is not null;
create index if not exists beta_invites_active_idx on public.beta_invites (status, expires_at);

alter table public.beta_invites enable row level security;
revoke all on table public.beta_invites from public, anon, authenticated;
grant all on table public.beta_invites to service_role;
drop policy if exists beta_invites_deny_authenticated on public.beta_invites;
create policy beta_invites_deny_authenticated on public.beta_invites
for all to authenticated
using (false)
with check (false);

insert into public.beta_invites (email_normalized, plan, status, accepted_by, accepted_at)
select lower(btrim(p.email)), 'ultra', 'accepted', p.id, now()
from public.profiles p
where p.email is not null and btrim(p.email) <> ''
on conflict (email_normalized) do update
set accepted_by = excluded.accepted_by,
    accepted_at = coalesce(public.beta_invites.accepted_at, excluded.accepted_at),
    status = case when public.beta_invites.status = 'revoked' then 'revoked' else 'accepted' end,
    plan = case when public.beta_invites.status = 'revoked' then public.beta_invites.plan else 'ultra' end,
    updated_at = now();

create or replace function public.v35_enforce_beta_invite_limit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  active_invites integer;
begin
  new.email_normalized := lower(btrim(new.email_normalized));
  if new.status in ('owner', 'invited', 'accepted') and (new.expires_at is null or new.expires_at > now()) then
    select count(*) into active_invites
    from public.beta_invites bi
    where bi.id <> new.id
      and bi.status in ('owner', 'invited', 'accepted')
      and (bi.expires_at is null or bi.expires_at > now());
    if active_invites >= 5 then
      raise exception 'closed_beta_limit_reached' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.v35_enforce_beta_invite_limit() from public, anon, authenticated;
drop trigger if exists beta_invites_limit_trigger on public.beta_invites;
create trigger beta_invites_limit_trigger
before insert or update on public.beta_invites
for each row execute function public.v35_enforce_beta_invite_limit();

create or replace function public.v35_beta_access()
returns table (
  granted boolean,
  status text,
  plan text,
  source text,
  expires_at timestamptz,
  accepted_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := (select auth.uid());
  current_email text;
  invite_status text;
  invite_plan text;
  invite_expires_at timestamptz;
  invite_accepted_at timestamptz;
begin
  if current_user_id is null then
    return query select false, 'denied'::text, 'free'::text, 'none'::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  select lower(btrim(u.email)) into current_email
  from auth.users u
  where u.id = current_user_id;

  if current_email is null or current_email = '' then
    return query select false, 'denied'::text, 'free'::text, 'none'::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  update public.beta_invites bi
  set accepted_by = coalesce(bi.accepted_by, current_user_id),
      accepted_at = coalesce(bi.accepted_at, now()),
      status = case when bi.status = 'invited' then 'accepted' else bi.status end,
      updated_at = now()
  where bi.email_normalized = current_email
    and bi.status in ('owner', 'invited', 'accepted')
    and (bi.expires_at is null or bi.expires_at > now())
    and (bi.accepted_by is null or bi.accepted_by = current_user_id);

  select
    case
      when bi.status = 'revoked' then 'denied'
      when bi.expires_at is not null and bi.expires_at <= now() then 'expired'
      else bi.status
    end,
    bi.plan,
    bi.expires_at,
    bi.accepted_at
  into invite_status, invite_plan, invite_expires_at, invite_accepted_at
  from public.beta_invites bi
  where bi.email_normalized = current_email
    and (bi.accepted_by is null or bi.accepted_by = current_user_id)
  limit 1;

  if not found or invite_status in ('denied', 'expired') then
    return query select false, coalesce(invite_status, 'denied')::text, 'free'::text, 'none'::text, invite_expires_at, invite_accepted_at;
    return;
  end if;

  return query select true, invite_status, invite_plan, case when invite_status = 'owner' then 'owner' else 'invite' end, invite_expires_at, invite_accepted_at;
end;
$$;

revoke all on function public.v35_beta_access() from public, anon, authenticated;
grant execute on function public.v35_beta_access() to authenticated;

create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('bug', 'idea', 'confusing', 'praise')),
  message text not null check (char_length(message) between 3 and 2000),
  screenshot_path text,
  platform text not null check (platform in ('web', 'android', 'ios')),
  app_version text not null check (char_length(app_version) between 1 and 40),
  route text not null check (char_length(route) between 1 and 120),
  locale text not null check (locale in ('de', 'en', 'tr')),
  created_at timestamptz not null default now()
);

create index if not exists beta_feedback_user_created_idx on public.beta_feedback (user_id, created_at desc);

alter table public.beta_feedback enable row level security;
revoke all on table public.beta_feedback from public, anon, authenticated;
grant select, insert on table public.beta_feedback to authenticated;
grant all on table public.beta_feedback to service_role;

drop policy if exists beta_feedback_select_own on public.beta_feedback;
drop policy if exists beta_feedback_insert_own on public.beta_feedback;
create policy beta_feedback_select_own on public.beta_feedback
for select to authenticated
using ((select auth.uid()) = user_id);
create policy beta_feedback_insert_own on public.beta_feedback
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and (screenshot_path is null or split_part(screenshot_path, '/', 1) = (select auth.uid())::text)
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('beta-feedback', 'beta-feedback', false, 3145728, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-media', 'exercise-media', true, 31457280, array['video/mp4', 'video/webm'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists beta_feedback_objects_insert_own on storage.objects;
drop policy if exists beta_feedback_objects_select_own on storage.objects;
drop policy if exists beta_feedback_objects_delete_own on storage.objects;
create policy beta_feedback_objects_insert_own on storage.objects
for insert to authenticated
with check (
  bucket_id = 'beta-feedback'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy beta_feedback_objects_select_own on storage.objects
for select to authenticated
using (
  bucket_id = 'beta-feedback'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy beta_feedback_objects_delete_own on storage.objects
for delete to authenticated
using (
  bucket_id = 'beta-feedback'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
-- END SOURCE: supabase/migrations/20260710105634_v35_closed_beta_signature.sql

-- BEGIN SOURCE: supabase/migrations/20260710130000_v35_beta_invites_explicit_deny.sql
-- Make the intentionally private invite table explicit to database advisors.
drop policy if exists beta_invites_deny_authenticated on public.beta_invites;
create policy beta_invites_deny_authenticated on public.beta_invites
for all to authenticated
using (false)
with check (false);
-- END SOURCE: supabase/migrations/20260710130000_v35_beta_invites_explicit_deny.sql

-- BEGIN SOURCE: supabase/migrations/20260710131500_v35_exercise_media_bucket.sql
-- Real, consented exercise clips are public product media. Uploads remain server/admin only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-media', 'exercise-media', true, 31457280, array['video/mp4', 'video/webm'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
-- END SOURCE: supabase/migrations/20260710131500_v35_exercise_media_bucket.sql

-- BEGIN SOURCE: supabase/migrations/20260710134559_v36_recovery_core_daily_loop.sql
-- Kryvio V36: make the recovery loop explainable, server-owned and measurable
-- without adding another recovery table.

alter table public.daily_checkins
  add column if not exists evening_outcome text,
  add column if not exists evening_recorded_at timestamptz;

alter table public.daily_decisions
  add column if not exists alternatives text[] not null default '{}',
  add column if not exists confidence_level text not null default 'low',
  add column if not exists source_event text not null default 'bootstrap',
  add column if not exists acted_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists outcome text;

alter table public.recovery_daily_states
  add column if not exists confidence_level text not null default 'low',
  add column if not exists missing_signals text[] not null default '{}';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'daily_checkins_evening_outcome_check') then
    alter table public.daily_checkins add constraint daily_checkins_evening_outcome_check
      check (evening_outcome is null or evening_outcome in ('followed', 'adjusted', 'missed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_decisions_confidence_level_check') then
    alter table public.daily_decisions add constraint daily_decisions_confidence_level_check
      check (confidence_level in ('low', 'medium', 'high'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_decisions_source_event_check') then
    alter table public.daily_decisions add constraint daily_decisions_source_event_check
      check (source_event in ('bootstrap', 'check_in', 'health_sync', 'workout_completed', 'meal_changed', 'manual_recalculate'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_decisions_outcome_check') then
    alter table public.daily_decisions add constraint daily_decisions_outcome_check
      check (outcome is null or outcome in ('followed', 'adjusted', 'missed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'recovery_daily_states_confidence_level_check') then
    alter table public.recovery_daily_states add constraint recovery_daily_states_confidence_level_check
      check (confidence_level in ('low', 'medium', 'high'));
  end if;
end
$$;

update public.daily_decisions
set confidence_level = case when confidence >= 0.75 then 'high' when confidence >= 0.55 then 'medium' else 'low' end;

update public.recovery_daily_states
set confidence_level = case when confidence >= 0.75 then 'high' when confidence >= 0.55 then 'medium' else 'low' end;

create index if not exists daily_decisions_user_acted_idx
  on public.daily_decisions (user_id, acted_at desc)
  where acted_at is not null;

create index if not exists user_events_user_created_idx
  on public.user_events (user_id, created_at desc);

alter table public.user_events enable row level security;
revoke all on table public.user_events from anon;
revoke update, delete, truncate, references, trigger on table public.user_events from authenticated;
grant select, insert on table public.user_events to authenticated;

drop policy if exists user_events_select_own on public.user_events;
drop policy if exists user_events_insert_own on public.user_events;
create policy user_events_select_own on public.user_events
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_events_insert_own on public.user_events
  for insert to authenticated with check ((select auth.uid()) = user_id);

comment on column public.recovery_daily_states.missing_signals is
  'Signal names only; never raw health measurements.';
comment on column public.daily_decisions.source_event is
  'Deterministic event that caused the daily loop to be recalculated.';
-- END SOURCE: supabase/migrations/20260710134559_v36_recovery_core_daily_loop.sql

-- BEGIN SOURCE: supabase/migrations/20260711145926_v37_secure_coach_additive.sql
-- Kryvio V37: additive secure-coach primitives.
-- This migration is compatible with V36 clients. Write revocations ship separately.

alter table public.profiles
  add column if not exists food_allergies text[] not null default '{}'::text[];

create or replace function public.v37_guard_profile_privilege_columns()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if coalesce(auth.jwt()->>'role', '') = 'authenticated' then
    if tg_op = 'INSERT' then
      new.developer_access := 'locked';
    elsif new.developer_access is distinct from old.developer_access then
      raise exception 'privileged_profile_field';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.v37_guard_profile_privilege_columns() from public, anon, authenticated;
drop trigger if exists profiles_v37_privilege_guard on public.profiles;
create trigger profiles_v37_privilege_guard
  before insert or update on public.profiles
  for each row execute function public.v37_guard_profile_privilege_columns();

create table if not exists public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('coach', 'food_scan', 'recipe', 'meal_review')),
  request_id uuid not null,
  allowed boolean not null,
  day_key date not null default (timezone('utc', now()))::date,
  month_key text not null default to_char(timezone('utc', now()), 'YYYY-MM'),
  created_at timestamptz not null default now(),
  unique (user_id, kind, request_id)
);

alter table public.ai_usage_events enable row level security;

revoke all on table public.ai_usage_events from public, anon, authenticated;
grant all on table public.ai_usage_events to service_role;

create index if not exists ai_usage_events_user_kind_day_idx
  on public.ai_usage_events (user_id, kind, day_key, allowed);
create index if not exists ai_usage_events_user_kind_month_idx
  on public.ai_usage_events (user_id, kind, month_key, allowed);

create table if not exists public.coach_meal_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  meal_type text not null,
  score numeric(3,1),
  score_low numeric(3,1),
  score_high numeric(3,1),
  confidence numeric not null check (confidence >= 0 and confidence <= 1),
  reference_coverage numeric not null check (reference_coverage >= 0 and reference_coverage <= 1),
  breakdown jsonb not null default '{}'::jsonb,
  totals jsonb not null default '{}'::jsonb,
  gaps jsonb not null default '{}'::jsonb,
  reasons text[] not null default '{}'::text[],
  suggestions jsonb not null default '[]'::jsonb,
  meal_ids text[] not null default '{}'::text[],
  source text not null default 'coach_meal_review',
  created_at timestamptz not null default now(),
  confirmed_at timestamptz not null default now()
);

alter table public.coach_meal_reviews enable row level security;

revoke all on table public.coach_meal_reviews from public, anon, authenticated;
grant select on table public.coach_meal_reviews to authenticated;
grant all on table public.coach_meal_reviews to service_role;

drop policy if exists coach_meal_reviews_select_own on public.coach_meal_reviews;
create policy coach_meal_reviews_select_own
  on public.coach_meal_reviews
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists coach_meal_reviews_user_date_idx
  on public.coach_meal_reviews (user_id, date_key desc, created_at desc);

create or replace function public.v37_consume_ai_quota(
  p_user_id uuid,
  p_kind text,
  p_request_id uuid,
  p_daily_limit integer,
  p_monthly_limit integer
)
returns table (
  allowed boolean,
  duplicate boolean,
  daily_used integer,
  monthly_used integer
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_day date := (timezone('utc', now()))::date;
  v_month text := to_char(timezone('utc', now()), 'YYYY-MM');
  v_existing public.ai_usage_events%rowtype;
  v_daily integer;
  v_monthly integer;
  v_allowed boolean;
begin
  if p_user_id is null
     or p_kind not in ('coach', 'food_scan', 'recipe', 'meal_review')
     or p_daily_limit < 0
     or p_monthly_limit < 0 then
    raise exception 'invalid_ai_quota_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_kind, 0));

  select * into v_existing
  from public.ai_usage_events e
  where e.user_id = p_user_id and e.kind = p_kind and e.request_id = p_request_id;

  if found then
    select count(*)::integer into v_daily
      from public.ai_usage_events e
      where e.user_id = p_user_id and e.kind = p_kind and e.day_key = v_day and e.allowed;
    select count(*)::integer into v_monthly
      from public.ai_usage_events e
      where e.user_id = p_user_id and e.kind = p_kind and e.month_key = v_month and e.allowed;
    return query select v_existing.allowed, true, v_daily, v_monthly;
    return;
  end if;

  select count(*)::integer into v_daily
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = p_kind and e.day_key = v_day and e.allowed;
  select count(*)::integer into v_monthly
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = p_kind and e.month_key = v_month and e.allowed;

  v_allowed := v_daily < p_daily_limit and v_monthly < p_monthly_limit;

  insert into public.ai_usage_events (user_id, kind, request_id, allowed, day_key, month_key)
  values (p_user_id, p_kind, p_request_id, v_allowed, v_day, v_month);

  if v_allowed then
    v_daily := v_daily + 1;
    v_monthly := v_monthly + 1;
    insert into public.ai_usage (user_id, month_key, messages_used, scans_used, updated_at)
    values (
      p_user_id,
      v_month,
      case when p_kind = 'coach' then 1 else 0 end,
      case when p_kind in ('food_scan', 'recipe', 'meal_review') then 1 else 0 end,
      now()
    )
    on conflict (user_id, month_key) do update
      set messages_used = public.ai_usage.messages_used + excluded.messages_used,
          scans_used = public.ai_usage.scans_used + excluded.scans_used,
          updated_at = now();
  end if;

  return query select v_allowed, false, v_daily, v_monthly;
end;
$$;

revoke all on function public.v37_consume_ai_quota(uuid, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.v37_consume_ai_quota(uuid, text, uuid, integer, integer) to service_role;

create or replace function public.v37_confirm_meal_review(
  p_user_id uuid,
  p_review jsonb,
  p_meals jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_review_id uuid := coalesce((p_review->>'id')::uuid, gen_random_uuid());
  v_meal jsonb;
  v_meal_ids text[] := '{}'::text[];
begin
  if p_user_id is null or jsonb_typeof(p_meals) <> 'array' or jsonb_array_length(p_meals) = 0 then
    raise exception 'invalid_meal_review_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_review_id::text, 0));

  if exists (
    select 1 from public.coach_meal_reviews r
    where r.id = v_review_id and r.user_id = p_user_id
  ) then
    return v_review_id;
  end if;

  if exists (select 1 from public.coach_meal_reviews r where r.id = v_review_id) then
    raise exception 'meal_review_id_conflict';
  end if;

  for v_meal in select * from jsonb_array_elements(p_meals)
  loop
    v_meal_ids := array_append(v_meal_ids, v_meal->>'id');
    insert into public.meals (
      id, user_id, meal, name, brand, barcode, grams, source,
      calories, protein, carbs, fat, fiber, sugar, salt, micros, favorite, created_at
    ) values (
      v_meal->>'id', p_user_id, v_meal->>'meal', v_meal->>'name', nullif(v_meal->>'brand', ''),
      nullif(v_meal->>'barcode', ''), (v_meal->>'grams')::numeric, 'ai_scan',
      (v_meal->>'calories')::numeric, (v_meal->>'protein')::numeric,
      (v_meal->>'carbs')::numeric, (v_meal->>'fat')::numeric,
      coalesce((v_meal->>'fiber')::numeric, 0), coalesce((v_meal->>'sugar')::numeric, 0),
      coalesce((v_meal->>'salt')::numeric, 0), '{}'::jsonb, false, now()
    );

    if coalesce(v_meal->>'normalizedFoodKey', '') <> '' then
      insert into public.food_scan_corrections (
        id, user_id, normalized_food_key, locale, estimated_grams, confirmed_grams,
        estimated_nutrition, confirmed_nutrition, source_food_id, nutrition_source, created_at
      ) values (
        gen_random_uuid(), p_user_id, v_meal->>'normalizedFoodKey', coalesce(p_review->>'locale', 'de'),
        coalesce((v_meal->>'estimatedGrams')::numeric, (v_meal->>'grams')::numeric),
        (v_meal->>'grams')::numeric, coalesce(v_meal->'estimatedNutrition', '{}'::jsonb),
        coalesce(v_meal->'confirmedNutrition', '{}'::jsonb), nullif(v_meal->>'sourceFoodId', ''),
        nullif(v_meal->>'nutritionSource', ''), now()
      );
    end if;
  end loop;

  insert into public.coach_meal_reviews (
    id, user_id, date_key, meal_type, score, score_low, score_high,
    confidence, reference_coverage, breakdown, totals, gaps, reasons,
    suggestions, meal_ids, source, confirmed_at
  ) values (
    v_review_id, p_user_id, (p_review->>'dateKey')::date, p_review->>'mealType',
    nullif(p_review->>'score', '')::numeric, nullif(p_review->>'scoreLow', '')::numeric,
    nullif(p_review->>'scoreHigh', '')::numeric, (p_review->>'confidence')::numeric,
    (p_review->>'referenceCoverage')::numeric, coalesce(p_review->'breakdown', '{}'::jsonb),
    coalesce(p_review->'totals', '{}'::jsonb), coalesce(p_review->'gaps', '{}'::jsonb),
    coalesce(array(select jsonb_array_elements_text(p_review->'reasons')), '{}'::text[]),
    coalesce(p_review->'suggestions', '[]'::jsonb), v_meal_ids, 'coach_meal_review', now()
  );

  return v_review_id;
end;
$$;

revoke all on function public.v37_confirm_meal_review(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v37_confirm_meal_review(uuid, jsonb, jsonb) to service_role;

create table if not exists public.api_rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null,
  request_id uuid not null,
  allowed boolean not null,
  created_at timestamptz not null default now(),
  unique (user_id, bucket, request_id)
);

alter table public.api_rate_limit_events enable row level security;
revoke all on table public.api_rate_limit_events from public, anon, authenticated;
grant all on table public.api_rate_limit_events to service_role;

create index if not exists api_rate_limit_events_window_idx
  on public.api_rate_limit_events (user_id, bucket, created_at desc);

create or replace function public.v37_consume_route_quota(
  p_user_id uuid,
  p_bucket text,
  p_request_id uuid,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  duplicate boolean,
  used integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_existing public.api_rate_limit_events%rowtype;
  v_used integer;
  v_allowed boolean;
  v_oldest timestamptz;
begin
  if p_user_id is null
     or p_bucket !~ '^[a-z0-9_:-]{1,64}$'
     or p_limit < 1
     or p_window_seconds < 1
     or p_window_seconds > 86400 then
    raise exception 'invalid_route_quota_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_bucket, 0));

  select * into v_existing
  from public.api_rate_limit_events e
  where e.user_id = p_user_id and e.bucket = p_bucket and e.request_id = p_request_id;

  select count(*)::integer, min(created_at)
    into v_used, v_oldest
  from public.api_rate_limit_events e
  where e.user_id = p_user_id
    and e.bucket = p_bucket
    and e.allowed
    and e.created_at > now() - make_interval(secs => p_window_seconds);

  if found and v_existing.id is not null then
    return query select v_existing.allowed, true, v_used,
      greatest(0, coalesce(ceil(extract(epoch from (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer, 0));
    return;
  end if;

  v_allowed := v_used < p_limit;
  insert into public.api_rate_limit_events (user_id, bucket, request_id, allowed)
  values (p_user_id, p_bucket, p_request_id, v_allowed);

  if v_allowed then v_used := v_used + 1; end if;
  return query select v_allowed, false, v_used,
    case when v_allowed then 0 else greatest(1, coalesce(ceil(extract(epoch from (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer, p_window_seconds)) end;
end;
$$;

revoke all on function public.v37_consume_route_quota(uuid, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.v37_consume_route_quota(uuid, text, uuid, integer, integer) to service_role;
-- END SOURCE: supabase/migrations/20260711145926_v37_secure_coach_additive.sql

-- BEGIN SOURCE: supabase/migrations/20260711145932_v37_secure_coach_enforcement.sql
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
-- END SOURCE: supabase/migrations/20260711145932_v37_secure_coach_enforcement.sql

-- BEGIN SOURCE: supabase/migrations/20260711160931_v37_quota_function_fix.sql
-- Qualify columns that share names with PL/pgSQL output parameters.

create or replace function public.v37_consume_ai_quota(
  p_user_id uuid,
  p_kind text,
  p_request_id uuid,
  p_daily_limit integer,
  p_monthly_limit integer
)
returns table (allowed boolean, duplicate boolean, daily_used integer, monthly_used integer)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_day date := (timezone('utc', now()))::date;
  v_month text := to_char(timezone('utc', now()), 'YYYY-MM');
  v_existing public.ai_usage_events%rowtype;
  v_daily integer;
  v_monthly integer;
  v_allowed boolean;
begin
  if p_user_id is null
     or p_kind not in ('coach', 'food_scan', 'recipe', 'meal_review')
     or p_daily_limit < 0
     or p_monthly_limit < 0 then
    raise exception 'invalid_ai_quota_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_kind, 0));

  select * into v_existing
  from public.ai_usage_events e
  where e.user_id = p_user_id and e.kind = p_kind and e.request_id = p_request_id;

  if found then
    select count(*)::integer into v_daily
      from public.ai_usage_events e
      where e.user_id = p_user_id and e.kind = p_kind and e.day_key = v_day and e.allowed;
    select count(*)::integer into v_monthly
      from public.ai_usage_events e
      where e.user_id = p_user_id and e.kind = p_kind and e.month_key = v_month and e.allowed;
    return query select v_existing.allowed, true, v_daily, v_monthly;
    return;
  end if;

  select count(*)::integer into v_daily
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = p_kind and e.day_key = v_day and e.allowed;
  select count(*)::integer into v_monthly
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = p_kind and e.month_key = v_month and e.allowed;

  v_allowed := v_daily < p_daily_limit and v_monthly < p_monthly_limit;
  insert into public.ai_usage_events (user_id, kind, request_id, allowed, day_key, month_key)
  values (p_user_id, p_kind, p_request_id, v_allowed, v_day, v_month);

  if v_allowed then
    v_daily := v_daily + 1;
    v_monthly := v_monthly + 1;
    insert into public.ai_usage (user_id, month_key, messages_used, scans_used, updated_at)
    values (
      p_user_id,
      v_month,
      case when p_kind = 'coach' then 1 else 0 end,
      case when p_kind in ('food_scan', 'recipe', 'meal_review') then 1 else 0 end,
      now()
    )
    on conflict (user_id, month_key) do update
      set messages_used = public.ai_usage.messages_used + excluded.messages_used,
          scans_used = public.ai_usage.scans_used + excluded.scans_used,
          updated_at = now();
  end if;

  return query select v_allowed, false, v_daily, v_monthly;
end;
$$;

revoke all on function public.v37_consume_ai_quota(uuid, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.v37_consume_ai_quota(uuid, text, uuid, integer, integer) to service_role;

create or replace function public.v37_consume_route_quota(
  p_user_id uuid,
  p_bucket text,
  p_request_id uuid,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, duplicate boolean, used integer, retry_after_seconds integer)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_existing public.api_rate_limit_events%rowtype;
  v_used integer;
  v_allowed boolean;
  v_oldest timestamptz;
begin
  if p_user_id is null
     or p_bucket !~ '^[a-z0-9_:-]{1,64}$'
     or p_limit < 1
     or p_window_seconds < 1
     or p_window_seconds > 86400 then
    raise exception 'invalid_route_quota_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_bucket, 0));

  select * into v_existing
  from public.api_rate_limit_events e
  where e.user_id = p_user_id and e.bucket = p_bucket and e.request_id = p_request_id;

  select count(*)::integer, min(e.created_at)
    into v_used, v_oldest
  from public.api_rate_limit_events e
  where e.user_id = p_user_id
    and e.bucket = p_bucket
    and e.allowed
    and e.created_at > now() - make_interval(secs => p_window_seconds);

  if v_existing.id is not null then
    return query select v_existing.allowed, true, v_used,
      greatest(0, coalesce(ceil(extract(epoch from (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer, 0));
    return;
  end if;

  v_allowed := v_used < p_limit;
  insert into public.api_rate_limit_events (user_id, bucket, request_id, allowed)
  values (p_user_id, p_bucket, p_request_id, v_allowed);

  if v_allowed then v_used := v_used + 1; end if;
  return query select v_allowed, false, v_used,
    case when v_allowed then 0 else greatest(1, coalesce(ceil(extract(epoch from (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer, p_window_seconds)) end;
end;
$$;

revoke all on function public.v37_consume_route_quota(uuid, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.v37_consume_route_quota(uuid, text, uuid, integer, integer) to service_role;
-- END SOURCE: supabase/migrations/20260711160931_v37_quota_function_fix.sql

-- BEGIN SOURCE: supabase/migrations/20260711162000_v37_meal_review_idempotency_fix.sql
-- Serialize confirmations by review id so repeated or concurrent requests cannot create duplicate meals.

create or replace function public.v37_confirm_meal_review(
  p_user_id uuid,
  p_review jsonb,
  p_meals jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_review_id uuid := coalesce((p_review->>'id')::uuid, gen_random_uuid());
  v_meal jsonb;
  v_meal_ids text[] := '{}'::text[];
begin
  if p_user_id is null or jsonb_typeof(p_meals) <> 'array' or jsonb_array_length(p_meals) = 0 then
    raise exception 'invalid_meal_review_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_review_id::text, 0));

  if exists (
    select 1 from public.coach_meal_reviews r
    where r.id = v_review_id and r.user_id = p_user_id
  ) then
    return v_review_id;
  end if;

  if exists (select 1 from public.coach_meal_reviews r where r.id = v_review_id) then
    raise exception 'meal_review_id_conflict';
  end if;

  for v_meal in select * from jsonb_array_elements(p_meals)
  loop
    v_meal_ids := array_append(v_meal_ids, v_meal->>'id');
    insert into public.meals (
      id, user_id, meal, name, brand, barcode, grams, source,
      calories, protein, carbs, fat, fiber, sugar, salt, micros, favorite, created_at
    ) values (
      v_meal->>'id', p_user_id, v_meal->>'meal', v_meal->>'name', nullif(v_meal->>'brand', ''),
      nullif(v_meal->>'barcode', ''), (v_meal->>'grams')::numeric, 'ai_scan',
      (v_meal->>'calories')::numeric, (v_meal->>'protein')::numeric,
      (v_meal->>'carbs')::numeric, (v_meal->>'fat')::numeric,
      coalesce((v_meal->>'fiber')::numeric, 0), coalesce((v_meal->>'sugar')::numeric, 0),
      coalesce((v_meal->>'salt')::numeric, 0), '{}'::jsonb, false, now()
    );

    if coalesce(v_meal->>'normalizedFoodKey', '') <> '' then
      insert into public.food_scan_corrections (
        id, user_id, normalized_food_key, locale, estimated_grams, confirmed_grams,
        estimated_nutrition, confirmed_nutrition, source_food_id, nutrition_source, created_at
      ) values (
        gen_random_uuid(), p_user_id, v_meal->>'normalizedFoodKey', coalesce(p_review->>'locale', 'de'),
        coalesce((v_meal->>'estimatedGrams')::numeric, (v_meal->>'grams')::numeric),
        (v_meal->>'grams')::numeric, coalesce(v_meal->'estimatedNutrition', '{}'::jsonb),
        coalesce(v_meal->'confirmedNutrition', '{}'::jsonb), nullif(v_meal->>'sourceFoodId', ''),
        nullif(v_meal->>'nutritionSource', ''), now()
      );
    end if;
  end loop;

  insert into public.coach_meal_reviews (
    id, user_id, date_key, meal_type, score, score_low, score_high,
    confidence, reference_coverage, breakdown, totals, gaps, reasons,
    suggestions, meal_ids, source, confirmed_at
  ) values (
    v_review_id, p_user_id, (p_review->>'dateKey')::date, p_review->>'mealType',
    nullif(p_review->>'score', '')::numeric, nullif(p_review->>'scoreLow', '')::numeric,
    nullif(p_review->>'scoreHigh', '')::numeric, (p_review->>'confidence')::numeric,
    (p_review->>'referenceCoverage')::numeric, coalesce(p_review->'breakdown', '{}'::jsonb),
    coalesce(p_review->'totals', '{}'::jsonb), coalesce(p_review->'gaps', '{}'::jsonb),
    coalesce(array(select jsonb_array_elements_text(p_review->'reasons')), '{}'::text[]),
    coalesce(p_review->'suggestions', '[]'::jsonb), v_meal_ids, 'coach_meal_review', now()
  );

  return v_review_id;
end;
$$;

revoke all on function public.v37_confirm_meal_review(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v37_confirm_meal_review(uuid, jsonb, jsonb) to service_role;
-- END SOURCE: supabase/migrations/20260711162000_v37_meal_review_idempotency_fix.sql

-- BEGIN SOURCE: supabase/migrations/20260712120000_v38_fuel_intelligence_additive.sql
-- V38 additive nutrition references and atomic meal confirmation.

alter table public.meals add column if not exists nutrition_reference jsonb not null default '{}'::jsonb;
alter table public.meals add column if not exists source_food_id text;
alter table public.meals add column if not exists nutrition_source text;
alter table public.meals add column if not exists nutrition_quality text;
alter table public.meals add column if not exists data_age date;
alter table public.meals add column if not exists meal_review_id uuid references public.coach_meal_reviews(id) on delete set null;
alter table public.meals add column if not exists updated_at timestamptz not null default now();
alter table public.coach_meal_reviews add column if not exists updated_at timestamptz not null default now();

create index if not exists meals_user_created_v38_idx on public.meals (user_id, created_at desc);
create index if not exists meals_user_review_v38_idx on public.meals (user_id, meal_review_id) where meal_review_id is not null;
create index if not exists meals_user_source_food_v38_idx on public.meals (user_id, source_food_id) where source_food_id is not null;

drop trigger if exists meals_updated_at on public.meals;
create trigger meals_updated_at before update on public.meals for each row execute function public.v29_set_updated_at();

create or replace function public.v38_confirm_meal_log(
  p_user_id uuid,
  p_review jsonb,
  p_meals jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_review_id uuid := coalesce((p_review->>'id')::uuid, gen_random_uuid());
  v_meal jsonb;
  v_meal_ids text[] := '{}'::text[];
begin
  if p_user_id is null
     or jsonb_typeof(p_meals) <> 'array'
     or jsonb_array_length(p_meals) < 1
     or jsonb_array_length(p_meals) > 8 then
    raise exception 'invalid_meal_log_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_review_id::text, 0));

  if exists (
    select 1 from public.coach_meal_reviews r
    where r.id = v_review_id and r.user_id = p_user_id
  ) then
    return v_review_id;
  end if;

  if exists (select 1 from public.coach_meal_reviews r where r.id = v_review_id) then
    raise exception 'meal_review_id_conflict';
  end if;

  for v_meal in select * from jsonb_array_elements(p_meals)
  loop
    if coalesce(v_meal->>'id', '') = '' or coalesce(v_meal->>'name', '') = '' then
      raise exception 'invalid_meal_item';
    end if;
    v_meal_ids := array_append(v_meal_ids, v_meal->>'id');
  end loop;

  insert into public.coach_meal_reviews (
    id, user_id, date_key, meal_type, score, score_low, score_high,
    confidence, reference_coverage, breakdown, totals, gaps, reasons,
    suggestions, meal_ids, source, confirmed_at, created_at, updated_at
  ) values (
    v_review_id, p_user_id, (p_review->>'dateKey')::date, p_review->>'mealType',
    nullif(p_review->>'score', '')::numeric, nullif(p_review->>'scoreLow', '')::numeric,
    nullif(p_review->>'scoreHigh', '')::numeric, (p_review->>'confidence')::numeric,
    (p_review->>'referenceCoverage')::numeric, coalesce(p_review->'breakdown', '{}'::jsonb),
    coalesce(p_review->'totals', '{}'::jsonb), coalesce(p_review->'gaps', '{}'::jsonb),
    coalesce(array(select jsonb_array_elements_text(coalesce(p_review->'reasons', '[]'::jsonb))), '{}'::text[]),
    coalesce(p_review->'suggestions', '[]'::jsonb), v_meal_ids, 'fuel_intelligence', now(), now(), now()
  );

  for v_meal in select * from jsonb_array_elements(p_meals)
  loop
    insert into public.meals (
      id, user_id, meal, name, brand, barcode, grams, source,
      calories, protein, carbs, fat, fiber, sugar, salt, micros, favorite,
      nutrition_reference, source_food_id, nutrition_source, nutrition_quality,
      data_age, meal_review_id, created_at, updated_at
    ) values (
      v_meal->>'id', p_user_id, p_review->>'mealType', left(v_meal->>'name', 120),
      nullif(left(coalesce(v_meal->>'brand', ''), 120), ''), nullif(left(coalesce(v_meal->>'barcode', ''), 32), ''),
      (v_meal->>'grams')::numeric, coalesce(nullif(v_meal->>'source', ''), 'manual'),
      (v_meal->>'calories')::numeric, (v_meal->>'protein')::numeric,
      (v_meal->>'carbs')::numeric, (v_meal->>'fat')::numeric,
      coalesce((v_meal->>'fiber')::numeric, 0), coalesce((v_meal->>'sugar')::numeric, 0),
      coalesce((v_meal->>'salt')::numeric, 0), coalesce(v_meal->'micros', '{}'::jsonb), false,
      coalesce(v_meal->'nutritionReference', '{}'::jsonb), nullif(v_meal->>'sourceFoodId', ''),
      nullif(v_meal->>'nutritionSource', ''), nullif(v_meal->>'nutritionQuality', ''),
      nullif(v_meal->>'dataAge', '')::date, v_review_id, now(), now()
    );

    if coalesce(v_meal->>'normalizedFoodKey', '') <> ''
       and nullif(v_meal->>'estimatedGrams', '') is not null then
      insert into public.food_scan_corrections (
        id, user_id, normalized_food_key, locale, estimated_grams, confirmed_grams,
        estimated_nutrition, confirmed_nutrition, source_food_id, nutrition_source, created_at
      ) values (
        gen_random_uuid(), p_user_id, v_meal->>'normalizedFoodKey', coalesce(p_review->>'locale', 'de'),
        (v_meal->>'estimatedGrams')::numeric, (v_meal->>'grams')::numeric,
        coalesce(v_meal->'estimatedNutrition', '{}'::jsonb), coalesce(v_meal->'confirmedNutrition', '{}'::jsonb),
        nullif(v_meal->>'sourceFoodId', ''), nullif(v_meal->>'nutritionSource', ''), now()
      );
    end if;
  end loop;

  return v_review_id;
end;
$$;

revoke all on function public.v38_confirm_meal_log(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v38_confirm_meal_log(uuid, jsonb, jsonb) to service_role;
-- END SOURCE: supabase/migrations/20260712120000_v38_fuel_intelligence_additive.sql

-- BEGIN SOURCE: supabase/migrations/20260712123000_v38_meals_server_write_enforcement.sql
-- Apply only after web and Android use the V38 meal APIs.

revoke insert, update, delete, truncate, trigger, references on table public.meals from anon, authenticated;
grant select on table public.meals to authenticated;
grant all on table public.meals to service_role;

drop policy if exists meals_insert_own on public.meals;
drop policy if exists meals_update_own on public.meals;
drop policy if exists meals_delete_own on public.meals;
-- END SOURCE: supabase/migrations/20260712123000_v38_meals_server_write_enforcement.sql

-- BEGIN SOURCE: supabase/migrations/20260712184500_v39_food_vision_additive.sql
-- V39 stores only deterministic meal-composition insights. Photos remain ephemeral.

alter table public.coach_meal_reviews
  add column if not exists composition_insights jsonb not null default '[]'::jsonb;

alter table public.coach_meal_reviews
  drop constraint if exists coach_meal_reviews_composition_insights_array;

alter table public.coach_meal_reviews
  add constraint coach_meal_reviews_composition_insights_array
  check (
    jsonb_typeof(composition_insights) = 'array'
    and jsonb_array_length(composition_insights) <= 8
  );

comment on column public.coach_meal_reviews.composition_insights is
  'Deterministic, localized composition signals. Never contains photos or free-form coach input.';

revoke all on table public.coach_meal_reviews from public, anon;
grant select on table public.coach_meal_reviews to authenticated;
grant all on table public.coach_meal_reviews to service_role;

notify pgrst, 'reload schema';
-- END SOURCE: supabase/migrations/20260712184500_v39_food_vision_additive.sql

-- BEGIN SOURCE: supabase/migrations/20260712190000_v39_meal_review_index.sql
-- Cover the meal_review_id foreign key used by V38/V39 review updates.

create index if not exists meals_review_id_v39_idx
  on public.meals (meal_review_id)
  where meal_review_id is not null;
-- END SOURCE: supabase/migrations/20260712190000_v39_meal_review_index.sql

-- BEGIN SOURCE: supabase/migrations/20260712205526_v40_personal_calibration_daily_intelligence.sql
-- Kryvio V40: shared calibration, supplement routines, and daily adherence.

create table if not exists public.onboarding_calibrations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  version integer not null default 1 check (version between 1 and 20),
  answers jsonb not null default '{}'::jsonb,
  targets jsonb not null default '{}'::jsonb,
  phases_completed smallint not null default 0 check (phases_completed between 0 and 7),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint onboarding_calibrations_answers_object check (jsonb_typeof(answers) = 'object'),
  constraint onboarding_calibrations_targets_object check (jsonb_typeof(targets) = 'object')
);

create table if not exists public.supplement_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_key text not null default 'custom' check (template_key in ('creatine', 'vitamin_d', 'protein_powder', 'custom')),
  name text not null check (char_length(name) between 1 and 80),
  dose_label text not null default '' check (char_length(dose_label) <= 40),
  reminder_time time without time zone not null default time '15:00',
  reminder_enabled boolean not null default false,
  active boolean not null default true,
  timezone text not null default 'Europe/Vienna' check (char_length(timezone) between 1 and 64),
  sort_order smallint not null default 0 check (sort_order between 0 and 100),
  source text not null default 'user' check (source in ('onboarding', 'user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.supplement_logs (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  status text not null check (status in ('taken', 'skipped')),
  acted_at timestamptz not null default now(),
  timezone text not null default 'Europe/Vienna' check (char_length(timezone) between 1 and 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (routine_id, date_key),
  foreign key (routine_id, user_id) references public.supplement_routines(id, user_id) on delete cascade
);

create index if not exists supplement_routines_user_active_idx on public.supplement_routines (user_id, active, reminder_time);
create index if not exists supplement_logs_user_date_idx on public.supplement_logs (user_id, date_key desc);

alter table public.onboarding_calibrations enable row level security;
alter table public.supplement_routines enable row level security;
alter table public.supplement_logs enable row level security;

drop policy if exists onboarding_calibrations_select_own on public.onboarding_calibrations;
create policy onboarding_calibrations_select_own on public.onboarding_calibrations for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists supplement_routines_select_own on public.supplement_routines;
create policy supplement_routines_select_own on public.supplement_routines for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists supplement_logs_select_own on public.supplement_logs;
create policy supplement_logs_select_own on public.supplement_logs for select to authenticated using ((select auth.uid()) = user_id);

revoke all on table public.onboarding_calibrations, public.supplement_routines, public.supplement_logs from public, anon, authenticated;
grant select on table public.onboarding_calibrations, public.supplement_routines, public.supplement_logs to authenticated;
grant all on table public.onboarding_calibrations, public.supplement_routines, public.supplement_logs to service_role;

drop trigger if exists onboarding_calibrations_updated_at on public.onboarding_calibrations;
create trigger onboarding_calibrations_updated_at before update on public.onboarding_calibrations for each row execute function public.v29_set_updated_at();
drop trigger if exists supplement_routines_updated_at on public.supplement_routines;
create trigger supplement_routines_updated_at before update on public.supplement_routines for each row execute function public.v29_set_updated_at();
drop trigger if exists supplement_logs_updated_at on public.supplement_logs;
create trigger supplement_logs_updated_at before update on public.supplement_logs for each row execute function public.v29_set_updated_at();

create or replace function public.v40_complete_onboarding(
  p_user_id uuid,
  p_profile jsonb,
  p_answers jsonb,
  p_targets jsonb,
  p_supplements jsonb,
  p_template jsonb,
  p_decision jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_item jsonb;
  v_supplement_count integer := 0;
  v_date date := coalesce(nullif(p_decision->>'dateKey', '')::date, (timezone('utc', now()))::date);
begin
  if p_user_id is null
     or jsonb_typeof(p_profile) <> 'object'
     or jsonb_typeof(p_answers) <> 'object'
     or jsonb_typeof(p_targets) <> 'object'
     or jsonb_typeof(p_supplements) <> 'array'
     or jsonb_array_length(p_supplements) > 10
     or jsonb_typeof(p_template) <> 'object'
     or jsonb_typeof(p_decision) <> 'object' then
    raise exception 'invalid_onboarding_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v40-onboarding:' || p_user_id::text, 0));

  insert into public.profiles (
    id, name, age, sex, height_cm, weight_kg, target_weight_kg, activity_level,
    training_experience_months, training_days_per_week, preferred_split, equipment_access,
    injuries, sleep_goal_hours, diet_preference, food_dislikes, food_allergies, goal,
    goal_deadline_weeks, calories_target, protein_target, carbs_target, fat_target,
    water_target, steps_target, locale, onboarding_done, updated_at
  ) values (
    p_user_id, left(p_profile->>'name', 80), (p_profile->>'age')::integer, p_profile->>'sex',
    (p_profile->>'heightCm')::numeric, (p_profile->>'weightKg')::numeric, (p_profile->>'targetWeightKg')::numeric,
    p_profile->>'activityLevel', (p_profile->>'trainingExperienceMonths')::integer,
    (p_profile->>'trainingDaysPerWeek')::integer, p_profile->>'preferredSplit', p_profile->>'equipmentAccess',
    left(coalesce(p_profile->>'limitations', ''), 500), (p_profile->>'sleepGoalHours')::numeric,
    p_profile->>'dietPreference', left(coalesce(p_profile->>'foodDislikes', ''), 500),
    coalesce(array(select jsonb_array_elements_text(coalesce(p_profile->'foodAllergies', '[]'::jsonb))), '{}'::text[]),
    p_profile->>'goal', (p_profile->>'goalDeadlineWeeks')::integer,
    (p_targets->>'caloriesTarget')::integer, (p_targets->>'proteinTarget')::integer,
    (p_targets->>'carbsTarget')::integer, (p_targets->>'fatTarget')::integer,
    (p_targets->>'waterTarget')::numeric, (p_targets->>'stepsTarget')::integer,
    p_profile->>'locale', false, now()
  )
  on conflict (id) do update set
    name = excluded.name, age = excluded.age, sex = excluded.sex, height_cm = excluded.height_cm,
    weight_kg = excluded.weight_kg, target_weight_kg = excluded.target_weight_kg,
    activity_level = excluded.activity_level, training_experience_months = excluded.training_experience_months,
    training_days_per_week = excluded.training_days_per_week, preferred_split = excluded.preferred_split,
    equipment_access = excluded.equipment_access, injuries = excluded.injuries,
    sleep_goal_hours = excluded.sleep_goal_hours, diet_preference = excluded.diet_preference,
    food_dislikes = excluded.food_dislikes, food_allergies = excluded.food_allergies,
    goal = excluded.goal, goal_deadline_weeks = excluded.goal_deadline_weeks,
    calories_target = excluded.calories_target, protein_target = excluded.protein_target,
    carbs_target = excluded.carbs_target, fat_target = excluded.fat_target,
    water_target = excluded.water_target, steps_target = excluded.steps_target,
    locale = excluded.locale, onboarding_done = false, updated_at = now();

  insert into public.settings (user_id, locale, updated_at)
  values (p_user_id, p_profile->>'locale', now())
  on conflict (user_id) do update set locale = excluded.locale, updated_at = now();

  insert into public.onboarding_calibrations (user_id, version, answers, targets, phases_completed, completed_at, updated_at)
  values (p_user_id, 1, p_answers, p_targets, 7, now(), now())
  on conflict (user_id) do update set version = 1, answers = excluded.answers, targets = excluded.targets,
    phases_completed = 7, completed_at = now(), updated_at = now();

  delete from public.supplement_routines where user_id = p_user_id and source = 'onboarding';
  for v_item in select * from jsonb_array_elements(p_supplements)
  loop
    if exists (
      select 1 from public.supplement_routines r
      where r.id = (v_item->>'id')::uuid and r.user_id <> p_user_id
    ) then
      raise exception 'supplement_id_conflict';
    end if;
    insert into public.supplement_routines (
      id, user_id, template_key, name, dose_label, reminder_time, reminder_enabled,
      active, timezone, sort_order, source, created_at, updated_at
    ) values (
      (v_item->>'id')::uuid, p_user_id, v_item->>'templateKey', left(v_item->>'name', 80),
      left(coalesce(v_item->>'doseLabel', ''), 40), (v_item->>'reminderTime')::time,
      coalesce((v_item->>'reminderEnabled')::boolean, false), true,
      left(coalesce(v_item->>'timezone', 'Europe/Vienna'), 64), v_supplement_count,
      'onboarding', now(), now()
    )
    on conflict (id) do update set name = excluded.name, dose_label = excluded.dose_label,
      reminder_time = excluded.reminder_time, reminder_enabled = excluded.reminder_enabled,
      active = true, timezone = excluded.timezone, sort_order = excluded.sort_order, updated_at = now();
    v_supplement_count := v_supplement_count + 1;
  end loop;

  insert into public.workout_templates (id, user_id, name, activity_type, type, duration_min, exercises, favorite, source, created_at, updated_at)
  values (p_template->>'id', p_user_id, p_template->>'name', p_template->>'activity_type', p_template->>'type',
    (p_template->>'duration_min')::integer, coalesce(p_template->'exercises', '[]'::jsonb), true, 'onboarding', now(), now())
  on conflict (id) do update set name = excluded.name, activity_type = excluded.activity_type,
    type = excluded.type, duration_min = excluded.duration_min, exercises = excluded.exercises,
    favorite = true, source = 'onboarding', updated_at = now();

  insert into public.daily_decisions (
    id, user_id, date_key, action, action_label_key, route, reasons, readiness,
    food_gap, workout_suggestion, confidence, generated_at, alternatives, confidence_level, source_event
  ) values (
    'decision-' || p_user_id::text || '-' || v_date::text, p_user_id, v_date,
    p_decision->>'action', p_decision->>'actionLabelKey', p_decision->>'route',
    coalesce(array(select jsonb_array_elements_text(coalesce(p_decision->'reasons', '[]'::jsonb))), '{}'::text[]),
    null, coalesce(p_decision->'foodGap', '{}'::jsonb), coalesce(p_decision->'workoutSuggestion', '{}'::jsonb),
    0.25, now(), coalesce(array(select jsonb_array_elements_text(coalesce(p_decision->'alternatives', '[]'::jsonb))), '{}'::text[]),
    'low', 'bootstrap'
  )
  on conflict (user_id, date_key) do update set action = excluded.action,
    action_label_key = excluded.action_label_key, route = excluded.route, reasons = excluded.reasons,
    food_gap = excluded.food_gap, workout_suggestion = excluded.workout_suggestion,
    confidence = excluded.confidence, generated_at = now(), alternatives = excluded.alternatives,
    confidence_level = 'low', source_event = 'bootstrap';

  update public.profiles set onboarding_done = true, updated_at = now() where id = p_user_id;

  return jsonb_build_object(
    'completed', true,
    'templateCreated', true,
    'supplementCount', v_supplement_count,
    'targets', jsonb_build_object(
      'calories', (p_targets->>'caloriesTarget')::integer,
      'protein', (p_targets->>'proteinTarget')::integer,
      'carbs', (p_targets->>'carbsTarget')::integer,
      'fat', (p_targets->>'fatTarget')::integer
    )
  );
end;
$$;

revoke all on function public.v40_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v40_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;

comment on table public.onboarding_calibrations is 'Structured non-clinical calibration answers. No diagnoses or medication data.';
comment on table public.supplement_routines is 'User-authored reminder routines. Kryvio does not prescribe doses.';

notify pgrst, 'reload schema';
-- END SOURCE: supabase/migrations/20260712205526_v40_personal_calibration_daily_intelligence.sql

-- BEGIN SOURCE: supabase/migrations/20260712213014_v40_supplement_fk_index.sql
create index if not exists supplement_logs_routine_user_idx
  on public.supplement_logs (routine_id, user_id);
-- END SOURCE: supabase/migrations/20260712213014_v40_supplement_fk_index.sql

-- BEGIN SOURCE: supabase/migrations/20260713125727_v41_consent_supplement_health_ui.sql
-- Kryvio V41: explicit health-data consent and structured supplement quantities.

alter table public.onboarding_calibrations
  add column if not exists health_data_consent boolean not null default false,
  add column if not exists health_data_consent_version text,
  add column if not exists health_data_consented_at timestamptz,
  add column if not exists health_data_consent_withdrawn_at timestamptz;

alter table public.onboarding_calibrations
  drop constraint if exists onboarding_calibrations_health_consent_consistent;
alter table public.onboarding_calibrations
  add constraint onboarding_calibrations_health_consent_consistent check (
    (health_data_consent = false)
    or (health_data_consent_version is not null and health_data_consented_at is not null and health_data_consent_withdrawn_at is null)
  );

alter table public.supplement_routines
  add column if not exists dose_amount numeric(12,3),
  add column if not exists dose_unit text not null default 'mg';

update public.supplement_routines
set
  dose_amount = replace((regexp_match(dose_label, '([0-9]+([.,][0-9]+)?)'))[1], ',', '.')::numeric,
  dose_unit = case
    when lower(dose_label) like '%mcg%' or lower(dose_label) like '%µg%' then 'mcg'
    when lower(dose_label) like '%mg%' then 'mg'
    when lower(dose_label) ~ '[0-9][[:space:]]*g([[:space:]]|$)' then 'g'
    else dose_unit
  end
where dose_amount is null
  and dose_label ~ '[0-9]';

alter table public.supplement_routines
  drop constraint if exists supplement_routines_dose_amount_range,
  drop constraint if exists supplement_routines_dose_unit_allowed;
alter table public.supplement_routines
  add constraint supplement_routines_dose_amount_range check (dose_amount is null or (dose_amount > 0 and dose_amount <= 100000)),
  add constraint supplement_routines_dose_unit_allowed check (dose_unit in ('mg', 'g', 'mcg'));

create or replace function public.v41_complete_onboarding(
  p_user_id uuid,
  p_profile jsonb,
  p_answers jsonb,
  p_targets jsonb,
  p_supplements jsonb,
  p_template jsonb,
  p_decision jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_item jsonb;
  v_supplement_count integer := 0;
  v_date date := coalesce(nullif(p_decision->>'dateKey', '')::date, (timezone('utc', now()))::date);
  v_consent_version text := 'v41-health-personalization-2026-07-13';
  v_dose_amount numeric;
  v_dose_unit text;
begin
  if p_user_id is null
     or jsonb_typeof(p_profile) <> 'object'
     or jsonb_typeof(p_answers) <> 'object'
     or jsonb_typeof(p_targets) <> 'object'
     or jsonb_typeof(p_supplements) <> 'array'
     or jsonb_array_length(p_supplements) > 10
     or jsonb_typeof(p_template) <> 'object'
     or jsonb_typeof(p_decision) <> 'object'
     or coalesce((p_answers->>'healthDataConsent')::boolean, false) is not true then
    raise exception 'invalid_onboarding_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v41-onboarding:' || p_user_id::text, 0));

  insert into public.profiles (
    id, name, age, sex, height_cm, weight_kg, target_weight_kg, activity_level,
    training_experience_months, training_days_per_week, preferred_split, equipment_access,
    injuries, sleep_goal_hours, diet_preference, food_dislikes, food_allergies, goal,
    goal_deadline_weeks, calories_target, protein_target, carbs_target, fat_target,
    water_target, steps_target, locale, onboarding_done, updated_at
  ) values (
    p_user_id, left(p_profile->>'name', 80), (p_profile->>'age')::integer, p_profile->>'sex',
    (p_profile->>'heightCm')::numeric, (p_profile->>'weightKg')::numeric, (p_profile->>'targetWeightKg')::numeric,
    p_profile->>'activityLevel', (p_profile->>'trainingExperienceMonths')::integer,
    (p_profile->>'trainingDaysPerWeek')::integer, p_profile->>'preferredSplit', p_profile->>'equipmentAccess',
    left(coalesce(p_profile->>'limitations', ''), 500), (p_profile->>'sleepGoalHours')::numeric,
    p_profile->>'dietPreference', left(coalesce(p_profile->>'foodDislikes', ''), 500),
    coalesce(array(select jsonb_array_elements_text(coalesce(p_profile->'foodAllergies', '[]'::jsonb))), '{}'::text[]),
    p_profile->>'goal', (p_profile->>'goalDeadlineWeeks')::integer,
    (p_targets->>'caloriesTarget')::integer, (p_targets->>'proteinTarget')::integer,
    (p_targets->>'carbsTarget')::integer, (p_targets->>'fatTarget')::integer,
    (p_targets->>'waterTarget')::numeric, (p_targets->>'stepsTarget')::integer,
    p_profile->>'locale', false, now()
  )
  on conflict (id) do update set
    name = excluded.name, age = excluded.age, sex = excluded.sex, height_cm = excluded.height_cm,
    weight_kg = excluded.weight_kg, target_weight_kg = excluded.target_weight_kg,
    activity_level = excluded.activity_level, training_experience_months = excluded.training_experience_months,
    training_days_per_week = excluded.training_days_per_week, preferred_split = excluded.preferred_split,
    equipment_access = excluded.equipment_access, injuries = excluded.injuries,
    sleep_goal_hours = excluded.sleep_goal_hours, diet_preference = excluded.diet_preference,
    food_dislikes = excluded.food_dislikes, food_allergies = excluded.food_allergies,
    goal = excluded.goal, goal_deadline_weeks = excluded.goal_deadline_weeks,
    calories_target = excluded.calories_target, protein_target = excluded.protein_target,
    carbs_target = excluded.carbs_target, fat_target = excluded.fat_target,
    water_target = excluded.water_target, steps_target = excluded.steps_target,
    locale = excluded.locale, onboarding_done = false, updated_at = now();

  insert into public.settings (user_id, locale, updated_at)
  values (p_user_id, p_profile->>'locale', now())
  on conflict (user_id) do update set locale = excluded.locale, updated_at = now();

  insert into public.onboarding_calibrations (
    user_id, version, answers, targets, phases_completed, completed_at,
    health_data_consent, health_data_consent_version, health_data_consented_at,
    health_data_consent_withdrawn_at, updated_at
  ) values (
    p_user_id, 2, p_answers, p_targets, 7, now(), true, v_consent_version, now(), null, now()
  )
  on conflict (user_id) do update set
    version = 2, answers = excluded.answers, targets = excluded.targets,
    phases_completed = 7, completed_at = now(), health_data_consent = true,
    health_data_consent_version = v_consent_version, health_data_consented_at = now(),
    health_data_consent_withdrawn_at = null, updated_at = now();

  delete from public.supplement_routines where user_id = p_user_id and source = 'onboarding';
  for v_item in select * from jsonb_array_elements(p_supplements)
  loop
    if exists (
      select 1 from public.supplement_routines r
      where r.id = (v_item->>'id')::uuid and r.user_id <> p_user_id
    ) then
      raise exception 'supplement_id_conflict';
    end if;
    v_dose_amount := (v_item->>'doseAmount')::numeric;
    v_dose_unit := v_item->>'doseUnit';
    if v_dose_amount <= 0 or v_dose_amount > 100000 or v_dose_unit not in ('mg', 'g', 'mcg') then
      raise exception 'invalid_supplement_dose';
    end if;
    insert into public.supplement_routines (
      id, user_id, template_key, name, dose_label, dose_amount, dose_unit,
      reminder_time, reminder_enabled, active, timezone, sort_order, source, created_at, updated_at
    ) values (
      (v_item->>'id')::uuid, p_user_id, v_item->>'templateKey', left(v_item->>'name', 80),
      left(v_dose_amount::text || ' ' || v_dose_unit, 40), v_dose_amount, v_dose_unit,
      (v_item->>'reminderTime')::time, coalesce((v_item->>'reminderEnabled')::boolean, false), true,
      left(coalesce(v_item->>'timezone', 'Europe/Vienna'), 64), v_supplement_count,
      'onboarding', now(), now()
    )
    on conflict (id) do update set
      name = excluded.name, dose_label = excluded.dose_label, dose_amount = excluded.dose_amount,
      dose_unit = excluded.dose_unit, reminder_time = excluded.reminder_time,
      reminder_enabled = excluded.reminder_enabled, active = true, timezone = excluded.timezone,
      sort_order = excluded.sort_order, updated_at = now();
    v_supplement_count := v_supplement_count + 1;
  end loop;

  insert into public.workout_templates (id, user_id, name, activity_type, type, duration_min, exercises, favorite, source, created_at, updated_at)
  values (p_template->>'id', p_user_id, p_template->>'name', p_template->>'activity_type', p_template->>'type',
    (p_template->>'duration_min')::integer, coalesce(p_template->'exercises', '[]'::jsonb), true, 'onboarding', now(), now())
  on conflict (id) do update set name = excluded.name, activity_type = excluded.activity_type,
    type = excluded.type, duration_min = excluded.duration_min, exercises = excluded.exercises,
    favorite = true, source = 'onboarding', updated_at = now();

  insert into public.daily_decisions (
    id, user_id, date_key, action, action_label_key, route, reasons, readiness,
    food_gap, workout_suggestion, confidence, generated_at, alternatives, confidence_level, source_event
  ) values (
    'decision-' || p_user_id::text || '-' || v_date::text, p_user_id, v_date,
    p_decision->>'action', p_decision->>'actionLabelKey', p_decision->>'route',
    coalesce(array(select jsonb_array_elements_text(coalesce(p_decision->'reasons', '[]'::jsonb))), '{}'::text[]),
    null, coalesce(p_decision->'foodGap', '{}'::jsonb), coalesce(p_decision->'workoutSuggestion', '{}'::jsonb),
    0.25, now(), coalesce(array(select jsonb_array_elements_text(coalesce(p_decision->'alternatives', '[]'::jsonb))), '{}'::text[]),
    'low', 'bootstrap'
  )
  on conflict (user_id, date_key) do update set action = excluded.action,
    action_label_key = excluded.action_label_key, route = excluded.route, reasons = excluded.reasons,
    food_gap = excluded.food_gap, workout_suggestion = excluded.workout_suggestion,
    confidence = excluded.confidence, generated_at = now(), alternatives = excluded.alternatives,
    confidence_level = 'low', source_event = 'bootstrap';

  update public.profiles set onboarding_done = true, updated_at = now() where id = p_user_id;

  return jsonb_build_object(
    'completed', true,
    'templateCreated', true,
    'supplementCount', v_supplement_count,
    'consentVersion', v_consent_version,
    'targets', jsonb_build_object(
      'calories', (p_targets->>'caloriesTarget')::integer,
      'protein', (p_targets->>'proteinTarget')::integer,
      'carbs', (p_targets->>'carbsTarget')::integer,
      'fat', (p_targets->>'fatTarget')::integer
    )
  );
end;
$$;

revoke all on function public.v41_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v41_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;

comment on column public.onboarding_calibrations.health_data_consent is 'Explicit opt-in for personalized fitness, nutrition, body-data, recovery, and AI processing.';
comment on column public.supplement_routines.dose_amount is 'User-entered quantity only; Kryvio does not prescribe a dose.';

notify pgrst, 'reload schema';
-- END SOURCE: supabase/migrations/20260713125727_v41_consent_supplement_health_ui.sql

-- BEGIN SOURCE: supabase/migrations/20260713160810_v42_weight_expenditure.sql
-- Kryvio V42: private body-weight trend and adaptive expenditure state.

create table if not exists public.body_weight_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  measured_at timestamptz not null,
  weight_kg numeric(6,2) not null check (weight_kg between 30 and 350),
  source text not null check (source in ('manual', 'profile', 'health_connect', 'healthkit')),
  source_record_id text,
  timezone text not null default 'UTC',
  measurement_method text not null default 'scale',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists body_weight_entries_source_record_idx
  on public.body_weight_entries (user_id, source, source_record_id);
create index if not exists body_weight_entries_user_date_idx
  on public.body_weight_entries (user_id, date_key desc, measured_at desc);

drop trigger if exists body_weight_entries_updated_at on public.body_weight_entries;
create trigger body_weight_entries_updated_at
  before update on public.body_weight_entries
  for each row execute function public.v29_set_updated_at();

alter table public.body_weight_entries enable row level security;
revoke all on table public.body_weight_entries from public, anon, authenticated;
grant select on table public.body_weight_entries to authenticated;
grant all on table public.body_weight_entries to service_role;

drop policy if exists body_weight_entries_select_own on public.body_weight_entries;
create policy body_weight_entries_select_own
  on public.body_weight_entries for select to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.energy_expenditure_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  status text not null check (status in ('calibrating', 'adapting', 'holding')),
  estimated_tdee integer check (estimated_tdee between 1200 and 5000),
  previous_tdee integer check (previous_tdee between 1200 and 5000),
  trend_weight_kg numeric(6,2) check (trend_weight_kg between 30 and 350),
  trend_rate_kg_per_day numeric(8,4),
  confidence text not null check (confidence in ('low', 'medium', 'high')),
  coverage numeric not null check (coverage between 0 and 1),
  weight_days integer not null check (weight_days >= 0),
  complete_nutrition_days integer not null check (complete_nutrition_days >= 0),
  elapsed_days integer not null check (elapsed_days >= 0),
  reasons jsonb not null default '[]'::jsonb,
  algorithm_version text not null,
  calculated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key)
);

create index if not exists energy_expenditure_states_user_date_idx
  on public.energy_expenditure_states (user_id, date_key desc);

drop trigger if exists energy_expenditure_states_updated_at on public.energy_expenditure_states;
create trigger energy_expenditure_states_updated_at
  before update on public.energy_expenditure_states
  for each row execute function public.v29_set_updated_at();

alter table public.energy_expenditure_states enable row level security;
revoke all on table public.energy_expenditure_states from public, anon, authenticated;
grant select on table public.energy_expenditure_states to authenticated;
grant all on table public.energy_expenditure_states to service_role;

drop policy if exists energy_expenditure_states_select_own on public.energy_expenditure_states;
create policy energy_expenditure_states_select_own
  on public.energy_expenditure_states for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.v42_resolve_coach_action(
  p_user_id uuid,
  p_proposal_id text,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_proposal public.coach_action_proposals%rowtype;
  v_before integer;
  v_after integer;
  v_applied boolean := false;
begin
  if p_status not in ('accepted', 'dismissed') then
    raise exception 'invalid_resolution';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v42-coach:' || p_proposal_id, 0));
  select * into v_proposal
  from public.coach_action_proposals
  where id = p_proposal_id and user_id = p_user_id and status = 'pending'
  for update;

  if not found then
    raise exception 'proposal_not_found';
  end if;

  if p_status = 'accepted' and v_proposal.action_type = 'adjust_targets' then
    if coalesce(v_proposal.payload->>'field', '') <> 'calories_target' then
      raise exception 'unsupported_target';
    end if;
    select calories_target into v_before from public.profiles where id = p_user_id for update;
    v_after := round((v_proposal.payload->>'after')::numeric);
    if v_after not between 1200 and 5000 or abs(v_after - v_before) > 150 then
      raise exception 'unsafe_target_change';
    end if;
    update public.profiles set calories_target = v_after, updated_at = now() where id = p_user_id;
    v_applied := true;
  end if;

  update public.coach_action_proposals
  set status = p_status, resolved_at = now()
  where id = p_proposal_id and user_id = p_user_id;

  return jsonb_build_object(
    'proposalId', v_proposal.id,
    'status', p_status,
    'route', v_proposal.route,
    'actionType', v_proposal.action_type,
    'applied', v_applied,
    'before', case when v_applied then jsonb_build_object('caloriesTarget', v_before) else null end,
    'after', case when v_applied then jsonb_build_object('caloriesTarget', v_after) else null end
  );
end;
$$;

revoke all on function public.v42_resolve_coach_action(uuid, text, text) from public, anon, authenticated;
grant execute on function public.v42_resolve_coach_action(uuid, text, text) to service_role;
-- END SOURCE: supabase/migrations/20260713160810_v42_weight_expenditure.sql

-- BEGIN SOURCE: supabase/migrations/20260714190002_recovery_safety_checkin.sql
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
-- END SOURCE: supabase/migrations/20260714190002_recovery_safety_checkin.sql

-- BEGIN SOURCE: supabase/migrations/20260715185547_v45_data_first_intelligence.sql
-- Kryvio V45: versioned legal acceptance. Health and wearable consent remain
-- separate, optional records in onboarding_calibrations.

create table if not exists public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  terms_version text not null check (char_length(terms_version) between 1 and 40),
  privacy_version text not null check (char_length(privacy_version) between 1 and 40),
  wellness_version text not null check (char_length(wellness_version) between 1 and 40),
  locale text not null check (locale in ('de', 'en', 'tr')),
  accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, terms_version, privacy_version, wellness_version)
);

create index if not exists legal_acceptances_user_accepted_idx
  on public.legal_acceptances (user_id, accepted_at desc);

alter table public.legal_acceptances enable row level security;

drop policy if exists legal_acceptances_select_own on public.legal_acceptances;
create policy legal_acceptances_select_own
  on public.legal_acceptances
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.legal_acceptances from public, anon, authenticated;
grant select on table public.legal_acceptances to authenticated;
grant all on table public.legal_acceptances to service_role;

comment on table public.legal_acceptances is
  'Versioned mandatory terms, privacy acknowledgement and wellness disclaimer acceptance. Does not grant health-data processing consent.';
-- END SOURCE: supabase/migrations/20260715185547_v45_data_first_intelligence.sql

-- BEGIN SOURCE: supabase/migrations/20260716205819_v45_english_locale_default.sql
-- New accounts and locale-bearing records start in English unless the user
-- explicitly selected another supported locale. Existing rows are untouched.
alter table if exists public.profiles alter column locale set default 'en';
alter table if exists public.settings alter column locale set default 'en';
alter table if exists public.food_scan_sessions alter column locale set default 'en';
alter table if exists public.user_recipes alter column locale set default 'en';
-- END SOURCE: supabase/migrations/20260716205819_v45_english_locale_default.sql

-- BEGIN SOURCE: supabase/migrations/20260717220000_v47_adaptive_performance_os.sql
-- Kryvio V47: account-isolated intelligence records and provider-neutral billing.

create or replace function public.v47_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.v47_set_updated_at() from public, anon, authenticated;
grant execute on function public.v47_set_updated_at() to service_role;

create table if not exists public.personal_baselines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  signal_key text not null,
  unit text not null,
  measurement_method text not null default 'unknown',
  window_days integer not null default 28 check (window_days between 7 and 90),
  sample_count integer not null default 0 check (sample_count >= 0),
  center numeric,
  normal_low numeric,
  normal_high numeric,
  status text not null check (status in ('insufficient', 'personalizing', 'ready')),
  algorithm_version text not null,
  calculated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, signal_key, measurement_method)
);

create index if not exists personal_baselines_user_status_idx
  on public.personal_baselines (user_id, status, calculated_at desc);
alter table public.personal_baselines enable row level security;
revoke all on table public.personal_baselines from public, anon, authenticated;
grant select on table public.personal_baselines to authenticated;
grant select, insert, update, delete on table public.personal_baselines to service_role;
drop policy if exists personal_baselines_select_own on public.personal_baselines;
create policy personal_baselines_select_own on public.personal_baselines
  for select to authenticated using ((select auth.uid()) = user_id);
drop trigger if exists personal_baselines_updated_at on public.personal_baselines;
create trigger personal_baselines_updated_at
  before update on public.personal_baselines
  for each row execute function public.v47_set_updated_at();

create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  category text not null check (category in ('safety', 'data', 'recovery', 'training', 'nutrition', 'routine')),
  title_key text not null,
  summary_key text not null,
  evidence jsonb not null default '[]'::jsonb,
  missing_signals text[] not null default '{}',
  confidence numeric not null check (confidence between 0 and 1),
  relevance numeric not null check (relevance between 0 and 1),
  urgency numeric not null check (urgency between 0 and 1),
  actionability numeric not null check (actionability between 0 and 1),
  safety boolean not null default false,
  priority_score integer not null,
  rank integer not null check (rank > 0),
  state text not null default 'active' check (state in ('active', 'completed', 'dismissed', 'expired', 'superseded')),
  primary_action jsonb not null,
  secondary_action jsonb,
  generated_at timestamptz not null,
  expires_at timestamptz not null,
  rule_version text not null,
  model_version text,
  resolution text,
  resolved_at timestamptz,
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists recommendations_user_active_idx
  on public.recommendations (user_id, date_key desc, rank)
  where state = 'active';
create index if not exists recommendations_user_expires_idx
  on public.recommendations (user_id, expires_at)
  where state = 'active';
alter table public.recommendations enable row level security;
revoke all on table public.recommendations from public, anon, authenticated;
grant select on table public.recommendations to authenticated;
grant select, insert, update, delete on table public.recommendations to service_role;
drop policy if exists recommendations_select_own on public.recommendations;
create policy recommendations_select_own on public.recommendations
  for select to authenticated using ((select auth.uid()) = user_id);
drop trigger if exists recommendations_updated_at on public.recommendations;
create trigger recommendations_updated_at
  before update on public.recommendations
  for each row execute function public.v47_set_updated_at();

create table if not exists public.plan_adjustments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete set null,
  area text not null check (area in ('calories', 'protein', 'workout_volume', 'workout_intensity', 'exercise', 'mobility')),
  previous_value jsonb,
  proposed_value jsonb not null,
  reason_keys text[] not null default '{}',
  source text not null check (source in ('rule', 'coach')),
  status text not null default 'proposed' check (status in ('proposed', 'accepted', 'rejected', 'reverted')),
  requires_confirmation boolean not null default true check (requires_confirmation),
  reversible boolean not null default false,
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (user_id, idempotency_key)
);

create index if not exists plan_adjustments_user_status_idx
  on public.plan_adjustments (user_id, status, created_at desc);
create index if not exists plan_adjustments_recommendation_idx
  on public.plan_adjustments (recommendation_id)
  where recommendation_id is not null;
alter table public.plan_adjustments enable row level security;
revoke all on table public.plan_adjustments from public, anon, authenticated;
grant select on table public.plan_adjustments to authenticated;
grant select, insert, update, delete on table public.plan_adjustments to service_role;
drop policy if exists plan_adjustments_select_own on public.plan_adjustments;
create policy plan_adjustments_select_own on public.plan_adjustments
  for select to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  coverage numeric not null check (coverage between 0 and 1),
  insufficient_data boolean not null,
  focus text not null check (focus in ('build_data', 'nutrition', 'training', 'recovery', 'consistency')),
  headline_key text not null,
  insights jsonb not null default '[]'::jsonb,
  algorithm_version text not null,
  generated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period_start, period_end, algorithm_version)
);

create index if not exists weekly_reviews_user_period_idx
  on public.weekly_reviews (user_id, period_end desc);
alter table public.weekly_reviews enable row level security;
revoke all on table public.weekly_reviews from public, anon, authenticated;
grant select on table public.weekly_reviews to authenticated;
grant select, insert, update, delete on table public.weekly_reviews to service_role;
drop policy if exists weekly_reviews_select_own on public.weekly_reviews;
create policy weekly_reviews_select_own on public.weekly_reviews
  for select to authenticated using ((select auth.uid()) = user_id);
drop trigger if exists weekly_reviews_updated_at on public.weekly_reviews;
create trigger weekly_reviews_updated_at
  before update on public.weekly_reviews
  for each row execute function public.v47_set_updated_at();

create table if not exists public.billing_purchase_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('google_play', 'stripe')),
  provider_event_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  product_id text,
  purchase_token_hash text,
  state text not null,
  error_code text,
  occurred_at timestamptz,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

create index if not exists billing_purchase_events_user_created_idx
  on public.billing_purchase_events (user_id, created_at desc)
  where user_id is not null;
create index if not exists billing_purchase_events_token_idx
  on public.billing_purchase_events (provider, purchase_token_hash)
  where purchase_token_hash is not null;
alter table public.billing_purchase_events enable row level security;
revoke all on table public.billing_purchase_events from public, anon, authenticated;
grant select, insert, update, delete on table public.billing_purchase_events to service_role;

alter table public.subscriptions
  add column if not exists billing_provider text not null default 'none',
  add column if not exists store_product_id text,
  add column if not exists store_base_plan_id text,
  add column if not exists purchase_token_hash text,
  add column if not exists provider_account_id text,
  add column if not exists grace_period_end timestamptz,
  add column if not exists verified_at timestamptz;

create index if not exists subscriptions_provider_product_idx
  on public.subscriptions (billing_provider, store_product_id, status);
create unique index if not exists subscriptions_google_token_unique_idx
  on public.subscriptions (purchase_token_hash)
  where billing_provider = 'google_play' and purchase_token_hash is not null;

-- Quotas are shared by product family, while events retain their concrete feature kind.
create or replace function public.v47_consume_ai_quota(
  p_user_id uuid,
  p_kind text,
  p_request_id uuid,
  p_daily_limit integer,
  p_monthly_limit integer
)
returns table (
  allowed boolean,
  duplicate boolean,
  daily_used integer,
  monthly_used integer
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_day date := (timezone('utc', now()))::date;
  v_month text := to_char(timezone('utc', now()), 'YYYY-MM');
  v_existing public.ai_usage_events%rowtype;
  v_kinds text[];
  v_bucket text;
  v_daily integer;
  v_monthly integer;
  v_allowed boolean;
begin
  if p_user_id is null
     or p_kind not in ('coach', 'food_scan', 'recipe', 'meal_review')
     or p_daily_limit < 0
     or p_monthly_limit < 0 then
    raise exception 'invalid_ai_quota_input';
  end if;

  if p_kind in ('coach', 'recipe') then
    v_kinds := array['coach', 'recipe'];
    v_bucket := 'coach';
  else
    v_kinds := array['food_scan', 'meal_review'];
    v_bucket := 'food_scan';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || v_bucket, 0));

  select * into v_existing
  from public.ai_usage_events e
  where e.user_id = p_user_id and e.kind = p_kind and e.request_id = p_request_id;

  select count(*)::integer into v_daily
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = any(v_kinds) and e.day_key = v_day and e.allowed;
  select count(*)::integer into v_monthly
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = any(v_kinds) and e.month_key = v_month and e.allowed;

  if v_existing.id is not null then
    return query select v_existing.allowed, true, v_daily, v_monthly;
    return;
  end if;

  v_allowed := v_daily < p_daily_limit and v_monthly < p_monthly_limit;
  insert into public.ai_usage_events (user_id, kind, request_id, allowed, day_key, month_key)
  values (p_user_id, p_kind, p_request_id, v_allowed, v_day, v_month);

  if v_allowed then
    v_daily := v_daily + 1;
    v_monthly := v_monthly + 1;
    insert into public.ai_usage (user_id, month_key, messages_used, scans_used, updated_at)
    values (
      p_user_id,
      v_month,
      case when v_bucket = 'coach' then 1 else 0 end,
      case when v_bucket = 'food_scan' then 1 else 0 end,
      now()
    )
    on conflict (user_id, month_key) do update
      set messages_used = public.ai_usage.messages_used + excluded.messages_used,
          scans_used = public.ai_usage.scans_used + excluded.scans_used,
          updated_at = now();
  end if;

  return query select v_allowed, false, v_daily, v_monthly;
end;
$$;

revoke all on function public.v47_consume_ai_quota(uuid, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.v47_consume_ai_quota(uuid, text, uuid, integer, integer) to service_role;

comment on table public.billing_purchase_events is
  'Service-only billing reconciliation metadata. Raw purchase tokens are never stored here.';
comment on column public.recommendations.evidence is
  'Structured evidence required to explain a recommendation; no coach free text.';
-- END SOURCE: supabase/migrations/20260717220000_v47_adaptive_performance_os.sql

-- BEGIN SOURCE: supabase/migrations/20260718053515_v47_service_grants_hardening.sql
-- V47 follow-up: service APIs need CRUD, not schema-adjacent table privileges.

revoke all on table
  public.personal_baselines,
  public.recommendations,
  public.plan_adjustments,
  public.weekly_reviews,
  public.billing_purchase_events
from service_role;

grant select, insert, update, delete on table
  public.personal_baselines,
  public.recommendations,
  public.plan_adjustments,
  public.weekly_reviews,
  public.billing_purchase_events
to service_role;
-- END SOURCE: supabase/migrations/20260718053515_v47_service_grants_hardening.sql

-- BEGIN SOURCE: supabase/migrations/20260718053839_v47_plan_adjustments_fk_index.sql
-- Cover the nullable recommendation foreign key used during recommendation cleanup.

create index if not exists plan_adjustments_recommendation_idx
  on public.plan_adjustments (recommendation_id)
  where recommendation_id is not null;
-- END SOURCE: supabase/migrations/20260718053839_v47_plan_adjustments_fk_index.sql

-- BEGIN SOURCE: supabase/migrations/20260718134500_v48_intelligence_activity_source.sql
alter table public.recommendations
  add column if not exists source_event text not null default 'bootstrap';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'recommendations_source_event_check'
  ) then
    alter table public.recommendations
      add constraint recommendations_source_event_check
      check (source_event in ('bootstrap', 'meal', 'weight', 'workout', 'check_in', 'health_sync', 'supplement'));
  end if;
end $$;

create index if not exists recommendations_user_activity_idx
  on public.recommendations (user_id, generated_at desc);

comment on column public.recommendations.source_event is
  'Server-authored trigger for a material recommendation refresh. Used to explain Ultra Activity without exposing health values.';
-- END SOURCE: supabase/migrations/20260718134500_v48_intelligence_activity_source.sql

