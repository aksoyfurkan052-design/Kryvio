-- Kryvio V19 Production Core
-- Run this file in Supabase SQL Editor before deploying.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Athlete',
  email text,
  creator_email text not null default 'aksoyfurkan052@gmail.com',
  age int not null default 15,
  sex text not null default 'male',
  height_cm numeric not null default 185.5,
  weight_kg numeric not null default 93.4,
  target_weight_kg numeric not null default 80,
  activity_level text not null default 'medium',
  training_experience_months int not null default 0,
  training_days_per_week int not null default 3,
  preferred_split text not null default 'Full Body',
  equipment_access text not null default 'Gym',
  injuries text not null default '',
  sleep_goal_hours numeric not null default 8,
  diet_preference text not null default 'normal',
  food_dislikes text not null default '',
  goal text not null default 'Fettabbau',
  goal_detail text not null default '',
  goal_deadline_weeks int not null default 24,
  calories_target int not null default 2100,
  protein_target int not null default 180,
  carbs_target int not null default 220,
  fat_target int not null default 65,
  water_target numeric not null default 3,
  steps_target int not null default 10000,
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
  last_sync text not null default 'Bereit',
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
