import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");
const manifestPath = path.join(
  repositoryRoot,
  "supabase",
  "baselines",
  "preview_schema_baseline_v1.sources.json",
);
const outputPath = path.join(
  repositoryRoot,
  "supabase",
  "baselines",
  "preview_schema_baseline_v1.sql",
);
const hashPath = `${outputPath}.sha256`;

function parseArguments(argv) {
  const [command = "audit", ...rest] = argv;
  const options = {};
  for (let index = 0; index < rest.length; index += 1) {
    const item = rest[index];
    if (!item.startsWith("--")) continue;
    const key = item.slice(2);
    options[key] = rest[index + 1];
    index += 1;
  }
  return { command, options };
}

async function loadManifest() {
  return JSON.parse(await readFile(manifestPath, "utf8"));
}

function absoluteSource(relativePath) {
  const resolved = path.resolve(repositoryRoot, relativePath);
  const rootWithSeparator = `${repositoryRoot}${path.sep}`;
  if (!resolved.startsWith(rootWithSeparator)) {
    throw new Error(`Baseline source escapes repository root: ${relativePath}`);
  }
  return resolved;
}

async function renderBaseline(manifest) {
  const chunks = [
    "-- GENERATED FILE. DO NOT EDIT DIRECTLY.",
    `-- Baseline: ${manifest.baselineId}`,
    `-- Production-equivalent through: ${manifest.productionEquivalentThrough}`,
    "-- Target: empty, isolated Kryvio Preview project only.",
    "-- Generation: node scripts/preview-schema-baseline.mjs generate",
    "",
  ];

  for (const relativePath of manifest.sources) {
    const sourcePath = absoluteSource(relativePath);
    if (!existsSync(sourcePath)) {
      throw new Error(`Missing baseline source: ${relativePath}`);
    }
    const sql = (await readFile(sourcePath, "utf8")).trim();
    chunks.push(
      `-- BEGIN SOURCE: ${relativePath}`,
      sql,
      `-- END SOURCE: ${relativePath}`,
      "",
    );
  }

  return `${chunks.join("\n")}\n`;
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex").toUpperCase();
}

function stripDollarQuotedBodies(sql) {
  return sql.replace(
    /\$([A-Za-z_][A-Za-z0-9_]*)?\$[\s\S]*?\$\1\$/g,
    "$$BODY_REMOVED$$",
  );
}

function extractNames(sql, pattern) {
  return [...sql.matchAll(pattern)].map((match) => match[1]).filter(Boolean);
}

function auditSql(sql, manifest) {
  const outsideBodies = stripDollarQuotedBodies(sql);
  const structuralForbiddenPatterns = [
    ["DROP TABLE", /\bdrop\s+table\b/i],
    ["DROP SCHEMA", /\bdrop\s+schema\b/i],
    ["DROP COLUMN", /\bdrop\s+column\b/i],
    ["TRUNCATE", /^\s*truncate(?:\s+table)?\b/im],
    ["TOP-LEVEL DELETE", /^\s*delete\s+from\b/im],
  ];
  const sensitiveForbiddenPatterns = [
    ["SUPABASE URL", /https:\/\/[a-z0-9-]+\.supabase\.co/i],
    [
      "EMAIL ADDRESS",
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    ],
    ["SECRET API KEY", /\bsb_secret_[A-Za-z0-9_-]+/i],
    ["JWT", /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/],
  ];
  const violations = structuralForbiddenPatterns
    .filter(([, pattern]) => pattern.test(outsideBodies))
    .map(([label]) => label);
  violations.push(
    ...sensitiveForbiddenPatterns
      .filter(([, pattern]) => pattern.test(sql))
      .map(([label]) => label),
  );

  const profileDefinition =
    sql.match(
      /\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?public\.profiles\s*\(([\s\S]*?)\n\);/i,
    )?.[1] ?? "";
  const explicitProfileFields = [
    "name",
    "age",
    "sex",
    "height_cm",
    "weight_kg",
    "target_weight_kg",
    "activity_level",
    "training_experience_months",
    "training_days_per_week",
    "preferred_split",
    "equipment_access",
    "sleep_goal_hours",
    "diet_preference",
    "goal",
    "goal_deadline_weeks",
    "calories_target",
    "protein_target",
    "carbs_target",
    "fat_target",
    "water_target",
    "steps_target",
  ];
  if (
    explicitProfileFields.some((column) =>
      new RegExp(`^\\s*${column}\\b[^\\n,]*\\bdefault\\b`, "im").test(
        profileDefinition,
      ),
    )
  ) {
    violations.push("PERSONAL PROFILE DEFAULT");
  }
  if (
    /^\s*creator_email\b[^\n,]*\b(?:default|not\s+null)\b/im.test(
      profileDefinition,
    )
  ) {
    violations.push("LEGACY CREATOR IDENTITY REQUIREMENT");
  }

  const securityDefinerCount = (sql.match(/\bsecurity\s+definer\b/gi) ?? [])
    .length;
  const searchPathCount = (sql.match(/\bset\s+search_path\b/gi) ?? []).length;
  if (searchPathCount < securityDefinerCount) {
    violations.push("SECURITY DEFINER WITHOUT EXPLICIT SEARCH_PATH");
  }

  const sourceMarkers = extractNames(
    sql,
    /^-- BEGIN SOURCE: (.+)$/gm,
  );
  if (JSON.stringify(sourceMarkers) !== JSON.stringify(manifest.sources)) {
    violations.push("SOURCE ORDER DOES NOT MATCH MANIFEST");
  }

  const additiveIncluded = manifest.additiveMigrations.filter((source) =>
    sourceMarkers.includes(source),
  );
  if (additiveIncluded.length > 0) {
    violations.push("ADDITIVE MIGRATION INCLUDED IN BASELINE");
  }

  return {
    baselineId: manifest.baselineId,
    bytes: Buffer.byteLength(sql),
    sha256: sha256(sql),
    sourceCount: sourceMarkers.length,
    tableDefinitions: new Set(
      extractNames(
        sql,
        /\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-zA-Z0-9_]+)/gi,
      ),
    ).size,
    functionDefinitions: new Set(
      extractNames(
        sql,
        /\bcreate\s+(?:or\s+replace\s+)?function\s+(?:public\.)?([a-zA-Z0-9_]+)/gi,
      ),
    ).size,
    triggerDefinitions: new Set(
      extractNames(
        sql,
        /\bcreate\s+(?:or\s+replace\s+)?trigger\s+([a-zA-Z0-9_]+)/gi,
      ),
    ).size,
    policyDefinitions: (sql.match(/\bcreate\s+policy\b/gi) ?? []).length,
    indexDefinitions: new Set(
      extractNames(
        sql,
        /\bcreate\s+(?:unique\s+)?index\s+(?:if\s+not\s+exists\s+)?([a-zA-Z0-9_]+)/gi,
      ),
    ).size,
    securityDefinerCount,
    searchPathCount,
    violations,
  };
}

async function generate() {
  const manifest = await loadManifest();
  const sql = await renderBaseline(manifest);
  const audit = auditSql(sql, manifest);
  if (audit.violations.length > 0) {
    throw new Error(`Baseline audit failed: ${audit.violations.join(", ")}`);
  }
  await writeFile(outputPath, sql, "utf8");
  await writeFile(hashPath, `${audit.sha256}  preview_schema_baseline_v1.sql\n`);
  return audit;
}

async function audit() {
  const manifest = await loadManifest();
  const expected = await renderBaseline(manifest);
  if (!existsSync(outputPath)) {
    throw new Error("Generated baseline is missing. Run the generate command.");
  }
  const actual = await readFile(outputPath, "utf8");
  if (actual !== expected) {
    throw new Error("Generated baseline differs from its source manifest.");
  }
  const result = auditSql(actual, manifest);
  if (result.violations.length > 0) {
    throw new Error(`Baseline audit failed: ${result.violations.join(", ")}`);
  }
  return result;
}

async function importPglite(pgliteRoot) {
  if (!pgliteRoot) {
    throw new Error("dry-run requires --pglite-root <temporary install path>");
  }
  const modulePath = path.resolve(
    pgliteRoot,
    "node_modules",
    "@electric-sql",
    "pglite",
    "dist",
    "index.js",
  );
  if (!existsSync(modulePath)) {
    throw new Error(`PGlite module not found under ${pgliteRoot}`);
  }
  const pgcryptoPath = path.resolve(
    pgliteRoot,
    "node_modules",
    "@electric-sql",
    "pglite",
    "dist",
    "contrib",
    "pgcrypto.js",
  );
  const [{ PGlite }, { pgcrypto }] = await Promise.all([
    import(pathToFileURL(modulePath).href),
    import(pathToFileURL(pgcryptoPath).href),
  ]);
  return { PGlite, pgcrypto };
}

const bootstrapSql = `
create extension if not exists pgcrypto;

do $roles$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end
$roles$;

create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key,
  email text,
  created_at timestamptz not null default now()
);
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create or replace function auth.role()
returns text
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.role', true), '')
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant execute on function auth.role() to anon, authenticated, service_role;

create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key,
  name text not null unique,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets(id) on delete cascade,
  name text not null,
  owner uuid,
  created_at timestamptz not null default now()
);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text)
returns text[]
language sql
immutable
as $$
  select string_to_array(name, '/')
$$;
grant usage on schema storage to anon, authenticated, service_role;
grant select on storage.buckets to anon, authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
`;

async function executeSources(database, paths) {
  for (const relativePath of paths) {
    const sql = await readFile(absoluteSource(relativePath), "utf8");
    try {
      await database.exec(sql);
    } catch (error) {
      throw new Error(`${relativePath}: ${error.message}`, { cause: error });
    }
  }
}

async function withRole(database, role, userId, callback) {
  await database.exec(`set role ${role};`);
  try {
    await database.query(
      "select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.role', $2, false)",
      [userId ?? "", role],
    );
    return await callback();
  } finally {
    await database.exec("reset role;");
  }
}

async function dryRun(options) {
  const manifest = await loadManifest();
  await audit();
  const { PGlite, pgcrypto } = await importPglite(options["pglite-root"]);
  const database = new PGlite({
    dataDir: "memory://",
    extensions: { pgcrypto },
  });
  const qaA = "00000000-0000-4000-8000-00000000000a";
  const qaB = "00000000-0000-4000-8000-00000000000b";
  const usageRequest = "00000000-0000-4000-8000-0000000000aa";

  try {
    await database.waitReady;
    await database.exec(bootstrapSql);
    const baselineSql = await readFile(outputPath, "utf8");
    await database.exec(baselineSql);
    await executeSources(database, manifest.additiveMigrations);
    await executeSources(database, manifest.verificationMigrations);

    // The exact same baseline and additive set must remain safe on an empty,
    // already-initialized Preview schema.
    await database.exec(baselineSql);
    await executeSources(database, manifest.additiveMigrations);
    await executeSources(database, manifest.verificationMigrations);

    await database.query(
      "insert into auth.users (id, email) values ($1, 'qa-a.invalid'), ($2, 'qa-b.invalid')",
      [qaA, qaB],
    );

    const legalArguments = [
      "terms-v1",
      "privacy-v1",
      "wellness-v1",
      "en",
      "2026-07-27T10:00:00.000Z",
      "api",
      "2026-07-27",
      "2026-07-27",
      "a".repeat(64),
      "b".repeat(64),
      "c".repeat(64),
    ];
    for (const userId of [qaA, qaB]) {
      await withRole(database, "service_role", userId, () =>
        database.query(
          `select public.accept_legal_documents(
            $1::uuid, $2, $3, $4, $5, $6::timestamptz, $7,
            $8::date, $9::date, $10, $11, $12
          )`,
          [userId, ...legalArguments],
        ),
      );
    }

    const ownLegalRows = await withRole(
      database,
      "authenticated",
      qaA,
      async () => {
        const result = await database.query(
          "select user_id from public.legal_document_acceptances order by document_type",
        );
        return result.rows;
      },
    );
    if (
      ownLegalRows.length !== 3 ||
      ownLegalRows.some((row) => row.user_id !== qaA)
    ) {
      throw new Error("RLS isolation failed for legal_document_acceptances");
    }

    let unauthorizedMutationBlocked = false;
    try {
      await withRole(database, "authenticated", qaA, () =>
        database.query(
          `insert into public.legal_document_acceptances (
            user_id, document_type, version, locale, published_at, effective_at,
            accepted_at, document_hash, source
          ) values ($1, 'terms', 'forbidden', 'en', current_date, current_date, now(), $2, 'web')`,
          [qaA, "d".repeat(64)],
        ),
      );
    } catch {
      unauthorizedMutationBlocked = true;
    }
    if (!unauthorizedMutationBlocked) {
      throw new Error("Authenticated legal mutation was not blocked");
    }

    const usageCall = (userId) =>
      withRole(database, "service_role", userId, () =>
        database.query(
          `select * from public.v48_consume_ai_usage(
            $1::uuid, 'food_scan', $2::uuid, 'daily_limit',
            3, null, current_date, 'preview', 60, 30
          )`,
          [userId, usageRequest],
        ),
      );
    const usageFirst = (await usageCall(qaA)).rows[0];
    const usageDuplicate = (await usageCall(qaA)).rows[0];
    const usageOtherAccount = (await usageCall(qaB)).rows[0];
    if (
      usageFirst.duplicate !== false ||
      usageDuplicate.duplicate !== true ||
      usageOtherAccount.duplicate !== false
    ) {
      throw new Error("Usage idempotency or account isolation failed");
    }

    await database.query(
      `insert into public.workouts (id, user_id, name, type, status)
       values ('qa-live-a', $1, 'QA live session', 'strength', 'active')`,
      [qaA],
    );
    let secondLiveSessionBlocked = false;
    try {
      await database.query(
        `insert into public.workouts (id, user_id, name, type, status)
         values ('qa-live-b', $1, 'QA concurrent session', 'strength', 'paused')`,
        [qaA],
      );
    } catch {
      secondLiveSessionBlocked = true;
    }
    if (!secondLiveSessionBlocked) {
      throw new Error("Workout one-live-session guard failed");
    }

    const catalog = await database.query(`
      select
        (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'p')) as tables,
        (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname ~ '^v[0-9]+_' or p.proname in ('has_paid_entitlement', 'accept_legal_documents'))) as functions,
        (select count(*)::int from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and not t.tgisinternal) as triggers,
        (select count(*)::int from pg_policies where schemaname in ('public', 'storage')) as policies,
        (select count(*)::int from pg_indexes where schemaname = 'public') as indexes,
        (select count(*)::int from storage.buckets) as storage_buckets,
        (select count(*)::int from information_schema.role_table_grants where table_schema in ('public', 'storage') and grantee in ('anon', 'authenticated', 'service_role')) as table_grants,
        (select count(*)::int from information_schema.role_routine_grants where routine_schema = 'public' and grantee in ('anon', 'authenticated', 'service_role')) as function_grants,
        (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('v', 'm')) as views,
        (select count(*)::int from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typtype = 'e') as enums
    `);
    const rlsDisabled = await database.query(`
      select c.relname
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relkind in ('r', 'p')
        and not c.relrowsecurity
      order by c.relname
    `);
    if (rlsDisabled.rows.length > 0) {
      throw new Error(
        `Public tables without RLS: ${rlsDisabled.rows
          .map((row) => row.relname)
          .join(", ")}`,
      );
    }

    const profileColumns = await database.query(`
      select column_name, column_default, is_nullable
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'profiles'
        and column_name in (
          'creator_email', 'age', 'height_cm', 'weight_kg',
          'target_weight_kg', 'calories_target', 'protein_target'
        )
      order by column_name
    `);
    const creatorEmail = profileColumns.rows.find(
      (row) => row.column_name === "creator_email",
    );
    if (
      !creatorEmail ||
      creatorEmail.is_nullable !== "YES" ||
      creatorEmail.column_default !== null ||
      profileColumns.rows.some(
        (row) =>
          row.column_name !== "creator_email" && row.column_default !== null,
      )
    ) {
      throw new Error("Personal profile defaults were not sanitized");
    }

    return {
      status: "PASS",
      repeatedApplication: "PASS",
      personalProfileDefaultsSanitized: "PASS",
      rlsAccountIsolation: "PASS",
      authenticatedLegalMutationBlocked: "PASS",
      usageIdempotency: "PASS",
      usageAccountIsolation: "PASS",
      workoutSingleLiveSession: "PASS",
      catalog: catalog.rows[0],
    };
  } finally {
    await database.close();
  }
}

const { command, options } = parseArguments(process.argv.slice(2));
let result;
if (command === "generate") {
  result = await generate();
} else if (command === "audit") {
  result = await audit();
} else if (command === "dry-run") {
  result = await dryRun(options);
} else {
  throw new Error(`Unknown command: ${command}`);
}
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
