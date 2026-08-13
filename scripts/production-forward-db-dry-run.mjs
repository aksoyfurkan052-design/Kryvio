import { createRequire } from "node:module"
import { readFile, rm } from "node:fs/promises"
import { join, resolve } from "node:path"
import { tmpdir } from "node:os"
import { pathToFileURL } from "node:url"

const externalNodeModules = process.env.KRYVIO_DISPOSABLE_DB_NODE_MODULES
if (!externalNodeModules) throw new Error("KRYVIO_DISPOSABLE_DB_NODE_MODULES is required")

const requireFromHarness = createRequire(join(resolve(externalNodeModules), "package.json"))
const { default: EmbeddedPostgres } = await import(pathToFileURL(requireFromHarness.resolve("embedded-postgres")).href)

const root = resolve(process.cwd())
const baselinePath = join(root, "supabase", "baselines", "preview_schema_baseline_v1.sql")
const migrationPath = join(root, "supabase", "migrations", "20260813152724_production_web_launch_forward.sql")
const databaseDir = join(tmpdir(), `kryvio-production-forward-${process.pid}`)
const port = Number(process.env.KRYVIO_DISPOSABLE_DB_PORT || 55437)
const userA = "11111111-1111-4111-8111-111111111111"
const userB = "22222222-2222-4222-8222-222222222222"

const postgres = new EmbeddedPostgres({
  databaseDir,
  port,
  user: "postgres",
  password: "disposable-only",
  persistent: false,
  onLog: () => {},
})

let client
try {
  await postgres.initialise()
  await postgres.start()
  client = postgres.getPgClient("postgres")
  await client.connect()

  await client.query(createBootstrapSql())
  await client.query(await readFile(baselinePath, "utf8"))
  await client.query(productionOnlySchemaSql())

  const baseline = await snapshot(client)
  assertEqual(baseline.publicTables, 51, "baseline public table count")

  const migration = await readFile(migrationPath, "utf8")
  await client.query(migration)
  const firstApply = await snapshot(client)
  assertEqual(firstApply.publicTables, 73, "forward public table count")
  assertEqual(firstApply.missingRequiredTables, 0, "required tables")
  assertEqual(firstApply.newTablesWithoutRls, 0, "RLS enabled on every new table")
  assertEqual(firstApply.unsafeDefiners, 0, "SECURITY DEFINER search_path")
  assertEqual(firstApply.publicFunctionExecute, 0, "public/anon/authenticated execute grants")

  await client.query(migration)
  const afterSecondApply = await snapshot(client)
  assertEqual(afterSecondApply.publicTables, firstApply.publicTables, "second apply leaves schema intact")

  await client.query("insert into auth.users(id, email) values ($1, 'qa-a@example.invalid'), ($2, 'qa-b@example.invalid')", [userA, userB])
  await seedSyntheticAccounts(client)
  await runRlsMatrix(client)
  await runStripeOrderingMatrix(client)
  await runQuotaMatrix(client)
  const accountGoldenPath = await runAccountGoldenPath(client)
  const highVolumeExport = await runHighVolumeExportMatrix(client)
  const indexPlans = await runIndexPlanMatrix(client)
  const deleteContract = await runDeleteContractMatrix(client)

  console.log(JSON.stringify({
    engine: "embedded-postgres-18",
    baseline,
    firstApply,
    followUpApply: {
      result: "idempotent_reapply_pass",
      schemaIntact: afterSecondApply.publicTables === firstApply.publicTables,
    },
    rls: "pass",
    stripeOrdering: "pass",
    quotaIdempotency: "pass",
    accountGoldenPath,
    highVolumeExport,
    indexPlans,
    deleteContract,
  }, null, 2))
} finally {
  if (client) await client.end().catch(() => {})
  await postgres.stop().catch(() => {})
  await rm(databaseDir, { recursive: true, force: true }).catch(() => {})
}

async function snapshot(db) {
  const [{ public_tables: publicTables }] = (await db.query(`
    select count(*)::int as public_tables
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  `)).rows
  const [{ missing_required_tables: missingRequiredTables }] = (await db.query(`
    with required(name) as (values
      ('body_composition_measurements'), ('community_blocks'), ('community_friendships'),
      ('community_profiles'), ('community_relationship_operations'), ('exercise_response_profiles'),
      ('intelligence_audit_events'), ('intelligence_decisions'), ('intelligence_memory_entries'),
      ('intelligence_model_registry'), ('intelligence_outcomes'), ('intelligence_policy_registry'),
      ('intelligence_snapshots'), ('kryvio_knowledge_entries'), ('legal_document_acceptances'),
      ('onboarding_draft_operations'), ('onboarding_drafts'), ('personal_plans'),
      ('training_adaptation_events'), ('training_plan_versions'), ('training_profiles'),
      ('training_setup_receipts')
    )
    select count(*)::int as missing_required_tables
    from required r
    left join pg_catalog.pg_class c on c.relname = r.name
    left join pg_catalog.pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
    where c.oid is null or n.oid is null
  `)).rows
  const [{ new_tables_without_rls: newTablesWithoutRls }] = (await db.query(`
    with required(name) as (values
      ('body_composition_measurements'), ('community_blocks'), ('community_friendships'),
      ('community_profiles'), ('community_relationship_operations'), ('exercise_response_profiles'),
      ('intelligence_audit_events'), ('intelligence_decisions'), ('intelligence_memory_entries'),
      ('intelligence_model_registry'), ('intelligence_outcomes'), ('intelligence_policy_registry'),
      ('intelligence_snapshots'), ('kryvio_knowledge_entries'), ('legal_document_acceptances'),
      ('onboarding_draft_operations'), ('onboarding_drafts'), ('personal_plans'),
      ('training_adaptation_events'), ('training_plan_versions'), ('training_profiles'),
      ('training_setup_receipts')
    )
    select count(*)::int as new_tables_without_rls
    from required r
    join pg_catalog.pg_class c on c.relname = r.name
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
    where not c.relrowsecurity
  `)).rows
  const [{ unsafe_definers: unsafeDefiners }] = (await db.query(`
    select count(*)::int as unsafe_definers
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and (
        not exists (
          select 1
          from unnest(coalesce(p.proconfig, '{}')) c
          where pg_catalog.replace(c, '"', '') = 'search_path='
        )
        or exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%public%')
      )
  `)).rows
  const [{ public_function_execute: publicFunctionExecute }] = (await db.query(`
    select count(*)::int as public_function_execute
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and (
        p.proacl is null
        or pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE')
        or pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE')
      )
  `)).rows
  return { publicTables, missingRequiredTables, newTablesWithoutRls, unsafeDefiners, publicFunctionExecute }
}

async function runRlsMatrix(db) {
  await db.query("insert into public.legal_document_acceptances(user_id, document_type, version, document_hash, locale, published_at, effective_at, accepted_at, source) values ($1, 'terms', 'qa', repeat('a', 64), 'en', current_date, current_date, now(), 'migration'), ($2, 'terms', 'qa', repeat('b', 64), 'en', current_date, current_date, now(), 'migration')", [userA, userB])
  await db.query("set role authenticated")
  await db.query("select pg_catalog.set_config('request.jwt.claim.sub', $1, false)", [userA])
  const own = await db.query("select count(*)::int as count from public.legal_document_acceptances")
  assertEqual(own.rows[0].count, 1, "account A sees only own legal acceptance")
  await db.query("select pg_catalog.set_config('request.jwt.claim.sub', $1, false)", [userB])
  const other = await db.query("select count(*)::int as count from public.legal_document_acceptances")
  assertEqual(other.rows[0].count, 1, "account B sees only own legal acceptance")
  const denied = await expectFailure(db, "insert into public.legal_document_acceptances(user_id, document_type, version, document_hash, locale, published_at, effective_at, accepted_at, source) values ('11111111-1111-4111-8111-111111111111', 'terms', 'forbidden', repeat('c', 64), 'en', current_date, current_date, now(), 'web')")
  if (!/permission denied/i.test(denied)) throw new Error(`authenticated mutation was not denied: ${denied}`)
  await db.query("reset role")
}

async function runStripeOrderingMatrix(db) {
  await db.query("set role service_role")
  const event1 = await db.query("select public.v56_claim_stripe_event('evt_1', 'customer.subscription.updated', true, '2026-07-30', '2026-08-13T10:00:00Z', 'production') as result")
  assertEqual(event1.rows[0].result.claimed, true, "first Stripe event claim")
  await db.query("select public.v56_apply_stripe_subscription_event($1, 'pro', 'active', 'cus_a', 'sub_a', 'price_pro', 'monthly', false, '2026-09-13T10:00:00Z', 'evt_1', '2026-08-13T10:00:00Z', 'production', now())", [userA])
  await db.query("select public.v56_finish_stripe_event('evt_1', true, null)")
  const duplicate = await db.query("select public.v56_claim_stripe_event('evt_1', 'customer.subscription.updated', true, '2026-07-30', '2026-08-13T10:00:00Z', 'production') as result")
  assertEqual(duplicate.rows[0].result.reason, "processed", "Stripe duplicate replay")

  await db.query("select public.v56_claim_stripe_event('evt_old', 'customer.subscription.updated', true, '2026-07-30', '2026-08-13T09:00:00Z', 'production')")
  const stale = await db.query("select public.v56_apply_stripe_subscription_event($1, 'ultra', 'active', 'cus_a', 'sub_a', 'price_ultra', 'monthly', false, '2026-09-13T10:00:00Z', 'evt_old', '2026-08-13T09:00:00Z', 'production', now()) as result", [userA])
  assertEqual(stale.rows[0].result.applied, false, "out-of-order Stripe event")

  const conflict = await expectFailure(db, "select public.v56_apply_stripe_subscription_event('22222222-2222-4222-8222-222222222222', 'pro', 'active', 'cus_a', 'sub_b', 'price_pro', 'monthly', false, now(), 'evt_conflict', now(), 'production', now())")
  if (!/stripe_subscription_account_conflict/i.test(conflict)) throw new Error(`Stripe account conflict was not rejected: ${conflict}`)
  await db.query("reset role")
}

async function runQuotaMatrix(db) {
  await db.query("set role service_role")
  const requestId = "33333333-3333-4333-8333-333333333333"
  const first = await db.query("select * from public.v52_consume_route_quota($1, 'qa', $2, 2, 60, 'production')", [userA, requestId])
  const replay = await db.query("select * from public.v52_consume_route_quota($1, 'qa', $2, 2, 60, 'production')", [userA, requestId])
  assertEqual(first.rows[0].used, replay.rows[0].used, "quota replay does not increment")
  const separateEnvironment = await db.query("select * from public.v52_consume_route_quota($1, 'qa', $2, 2, 60, 'preview')", [userA, requestId])
  assertEqual(separateEnvironment.rows[0].used, 1, "quota environment isolation")
  await db.query("reset role")
}

async function seedSyntheticAccounts(db) {
  await db.query(`
    insert into public.profiles (
      id, name, email, age, sex, height_cm, weight_kg, target_weight_kg,
      activity_level, training_experience_months, training_days_per_week,
      preferred_split, equipment_access, sleep_goal_hours, diet_preference,
      goal, goal_deadline_weeks, calories_target, protein_target, carbs_target,
      fat_target, water_target, steps_target, locale, onboarding_done
    ) values
      ($1, 'QA A', 'qa-a@example.invalid', 30, 'unspecified', 175, 80, 75,
       'moderate', 24, 4, 'full_body', 'gym', 8, 'balanced', 'maintain', 12,
       2200, 150, 240, 70, 2.5, 8000, 'en', true),
      ($2, 'QA B', 'qa-b@example.invalid', 31, 'unspecified', 170, 70, 68,
       'moderate', 12, 3, 'full_body', 'home', 8, 'balanced', 'maintain', 12,
       2000, 130, 220, 65, 2.2, 7000, 'en', true)
  `, [userA, userB])
  await db.query("insert into public.settings(user_id, locale, weight_unit) values ($1, 'en', 'kg'), ($2, 'en', 'kg')", [userA, userB])
  await db.query("insert into public.subscriptions(user_id, plan, status) values ($1, 'free', 'inactive'), ($2, 'free', 'inactive') on conflict (user_id) do update set plan = excluded.plan, status = excluded.status", [userA, userB])
  await db.query("insert into public.health_providers(user_id, provider_id, name, short, connected, selected, status, last_sync) values ($1, 'qa', 'Synthetic source', 'QA', true, true, 'connected', 'Today'), ($2, 'qa', 'Synthetic source', 'QA', true, true, 'connected', 'Today')", [userA, userB])
}

async function runAccountGoldenPath(db) {
  await db.query("set role authenticated")
  await db.query("select pg_catalog.set_config('request.jwt.claim.sub', $1, false)", [userA])

  const profile = await db.query("select id, display_name, locale from public.profiles where id = $1", [userA])
  assertEqual(profile.rowCount, 1, "account profile load")
  const settings = await db.query("select locale, weight_unit from public.settings where user_id = $1", [userA])
  assertEqual(settings.rowCount, 1, "account settings load")
  const membership = await db.query("select plan, status from public.subscriptions where user_id = $1", [userA])
  assertEqual(membership.rowCount, 1, "account membership load")
  const devices = await db.query("select provider_id from public.health_providers where user_id = $1", [userA])
  assertEqual(devices.rowCount, 1, "account devices load")

  await db.query("update public.profiles set display_name = 'QA A Updated', locale = 'de' where id = $1", [userA])
  await db.query("update public.settings set locale = 'de', weight_unit = 'kg' where user_id = $1", [userA])
  const crossAccount = await db.query("select id from public.profiles where id = $1", [userB])
  assertEqual(crossAccount.rowCount, 0, "account B profile is hidden from account A")

  await db.query("reset role")
  await db.query("set role authenticated")
  await db.query("select pg_catalog.set_config('request.jwt.claim.sub', $1, false)", [userA])
  const persisted = await db.query("select display_name, locale from public.profiles where id = $1", [userA])
  assertEqual(persisted.rows[0].display_name, "QA A Updated", "profile update survives re-login")
  assertEqual(persisted.rows[0].locale, "de", "locale update survives re-login")
  await db.query("reset role")

  return {
    profile: "pass",
    settings: "pass",
    membership: "pass",
    devices: "pass",
    persistence: "pass",
    crossAccountRead: "denied",
  }
}

async function runHighVolumeExportMatrix(db) {
  await db.query(`
    insert into public.meals(id, user_id, meal, name, calories, protein, created_at)
    select 'qa-a-meal-' || pg_catalog.lpad(value::text, 5, '0'), $1, 'lunch',
           'Synthetic meal ' || value, 500, 35, '2026-01-01T00:00:00Z'::timestamptz + value * interval '1 minute'
    from pg_catalog.generate_series(1, 1205) value
  `, [userA])
  await db.query(`
    insert into public.meals(id, user_id, meal, name, calories, protein, created_at)
    select 'qa-b-meal-' || pg_catalog.lpad(value::text, 5, '0'), $1, 'lunch',
           'Synthetic meal ' || value, 500, 35, '2026-01-01T00:00:00Z'::timestamptz + value * interval '1 minute'
    from pg_catalog.generate_series(1, 17) value
  `, [userB])

  await db.query("set role authenticated")
  await db.query("select pg_catalog.set_config('request.jwt.claim.sub', $1, false)", [userA])
  const firstPage = await db.query("select id from public.meals where user_id = $1 order by created_at, id limit 1000 offset 0", [userA])
  const secondPage = await db.query("select id from public.meals where user_id = $1 order by created_at, id limit 1000 offset 1000", [userA])
  const visible = await db.query("select count(*)::int as count from public.meals")
  await db.query("reset role")

  assertEqual(firstPage.rowCount, 1000, "first export page")
  assertEqual(secondPage.rowCount, 205, "second export page")
  assertEqual(visible.rows[0].count, 1205, "export account scope")
  assertEqual(new Set([...firstPage.rows, ...secondPage.rows].map((row) => row.id)).size, 1205, "export rows are unique")

  return { records: 1205, pages: 2, truncated: false, crossAccountRows: 0, deterministicOrder: true }
}

async function runIndexPlanMatrix(db) {
  await db.query("analyze public.meals")
  await db.query("set enable_seqscan = off")
  const queries = {
    accountProfile: ["select * from public.profiles where id = $1", [userA]],
    membership: ["select * from public.subscriptions where user_id = $1", [userA]],
    exportHistory: ["select id from public.meals where user_id = $1 order by created_at desc limit 50", [userA]],
    webhookEvent: ["select id from public.stripe_events where id = 'evt_1'", []],
    bodyCurrent: ["select id from public.body_composition_measurements where user_id = $1 and environment_key = 'production' order by measured_at desc limit 1", [userA]],
    trainingCurrent: ["select id from public.training_plan_versions where user_id = $1 and environment_key = 'production' order by plan_version desc limit 1", [userA]],
    intelligenceCurrent: ["select id from public.intelligence_memory_entries where user_id = $1 and environment_key = 'production' order by updated_at desc limit 1", [userA]],
  }
  const result = {}
  for (const [name, [sql, values]] of Object.entries(queries)) {
    const plan = await db.query(`explain (analyze, format json) ${sql}`, values)
    const serialized = JSON.stringify(plan.rows[0]["QUERY PLAN"])
    if (!/Index (?:Only )?Scan|Bitmap Index Scan/i.test(serialized)) throw new Error(`${name} did not use an eligible index`)
    result[name] = "index_scan"
  }
  await db.query("reset enable_seqscan")
  return result
}

async function runDeleteContractMatrix(db) {
  const requiredTables = [
    "body_composition_measurements", "community_blocks", "community_friendships",
    "community_profiles", "community_relationship_operations", "exercise_response_profiles",
    "intelligence_audit_events", "intelligence_decisions", "intelligence_memory_entries",
    "intelligence_model_registry", "intelligence_outcomes", "intelligence_policy_registry",
    "intelligence_snapshots", "kryvio_knowledge_entries", "legal_document_acceptances",
    "onboarding_draft_operations", "onboarding_drafts", "personal_plans",
    "training_adaptation_events", "training_plan_versions", "training_profiles",
    "training_setup_receipts",
  ]
  const result = await db.query(`
    select c.relname as table_name, confdeltype
    from pg_catalog.pg_constraint constraint_row
    join pg_catalog.pg_class c on c.oid = constraint_row.conrelid
    where constraint_row.contype = 'f'
      and constraint_row.confrelid = 'auth.users'::regclass
      and c.relname = any($1::text[])
  `, [requiredTables])
  const unsafe = result.rows.filter((row) => row.confdeltype !== "c")
  assertEqual(unsafe.length, 0, "new account-owned foreign keys cascade on auth deletion")
  const coveredTables = new Set(result.rows.map((row) => row.table_name))
  for (const globalTable of ["intelligence_model_registry", "intelligence_policy_registry"]) {
    if (coveredTables.has(globalTable)) throw new Error(`${globalTable} must remain a global registry`)
  }
  return {
    accountOwnedTablesWithCascade: coveredTables.size,
    globalRegistryTables: 2,
    destructiveDeleteExecuted: false,
  }
}

async function expectFailure(db, sql) {
  try {
    await db.query(sql)
  } catch (error) {
    return String(error?.message || error)
  }
  throw new Error("query unexpectedly succeeded")
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, received ${actual}`)
}

function createBootstrapSql() {
  return `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema storage;
create table auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant select on auth.users to service_role;
create table storage.buckets (
  id text primary key,
  name text not null unique,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets(id),
  name text not null,
  owner uuid references auth.users(id),
  created_at timestamptz not null default now()
);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$
  select regexp_split_to_array(name, '/')
$$;
grant usage on schema storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to authenticated, service_role;
grant select, insert, update, delete on storage.buckets to service_role;
`
}

function productionOnlySchemaSql() {
  return `
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
alter table public.profiles
  add column if not exists display_name text,
  add column if not exists avatar_emoji text not null default 'QA',
  add column if not exists bio text not null default '';
alter table public.friends
  add column if not exists friend_user_id uuid references auth.users(id) on delete set null,
  add column if not exists friend_email text,
  add column if not exists status text not null default 'accepted';
alter table public.health_providers alter column last_sync set default 'Ready';
create index if not exists friends_friend_user_id_idx on public.friends(friend_user_id);
create or replace function public.search_kryvio_users(search_text text)
returns table(id uuid, name text, email text, level integer, streak integer, aura integer)
language sql security definer set search_path = public as $$
  select p.id, coalesce(nullif(p.display_name, ''), p.name), p.email, p.level, p.streak, p.aura
  from public.profiles p
  where auth.uid() is not null and p.id <> auth.uid() and pg_catalog.length(pg_catalog.btrim(search_text)) >= 2
  order by p.level desc, p.streak desc limit 12
$$;
revoke all on function public.search_kryvio_users(text) from public, anon, authenticated;
grant execute on function public.search_kryvio_users(text) to service_role;
`
}
