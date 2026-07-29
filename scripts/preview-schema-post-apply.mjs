import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = resolve(import.meta.dirname, "..");

function parseEnv(contents) {
  const values = {};
  for (const rawLine of contents.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function requireValue(env, key) {
  const value = env[key];
  if (!value) throw new Error(`Required setting ${key} is missing`);
  return value;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertNoError(error, operation) {
  if (!error) return;
  const code =
    typeof error === "object" && error && "code" in error
      ? String(error.code)
      : "unknown";
  throw new Error(`${operation} failed (${code})`);
}

function createQaClient(url, key) {
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

function localDayKey(timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts.filter(({ type }) => type !== "literal").map(({ type, value }) => [
      type,
      value,
    ]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

const qaEnv = parseEnv(
  await readFile(resolve(root, ".env.qa.local"), "utf8"),
);
const appEnv = parseEnv(
  await readFile(resolve(root, ".env.development.local"), "utf8"),
);

const expectedRef = requireValue(
  qaEnv,
  "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF",
);
const appExpectedRef = requireValue(
  appEnv,
  "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF",
);
const supabaseUrl = requireValue(appEnv, "NEXT_PUBLIC_SUPABASE_URL");
const publishableKey =
  appEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  requireValue(appEnv, "NEXT_PUBLIC_SUPABASE_ANON_KEY");
const serviceRoleKey = requireValue(appEnv, "SUPABASE_SERVICE_ROLE_KEY");

const configuredRef = new URL(supabaseUrl).hostname.split(".")[0];
assert(expectedRef === appExpectedRef, "Preview ref sources do not match");
assert(configuredRef === expectedRef, "Configured Supabase URL is not Preview");

const qaA = createQaClient(supabaseUrl, publishableKey);
const qaB = createQaClient(supabaseUrl, publishableKey);
const admin = createQaClient(supabaseUrl, serviceRoleKey);

const runTag = `qa-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
const versions = {
  terms: `${runTag}-t`,
  privacy: `${runTag}-p`,
  wellness: `${runTag}-w`,
};
const workoutIds = {
  a: `${runTag}-workout-a`,
  duplicate: `${runTag}-workout-duplicate`,
  b: `${runTag}-workout-b`,
};
const usageRequestId = randomUUID();
const dayKey = localDayKey("Europe/Vienna");
const monthKey = dayKey.slice(0, 7);
let userAId;
let userBId;
let previousUsage = [];
let testUsageStarted = false;

const results = {
  targetGuard: false,
  qaAccountsDistinct: false,
  legalOwnRead: false,
  legalCrossAccountIsolation: false,
  legalAuthenticatedMutationBlocked: false,
  usageFirstAllowed: false,
  usageDuplicateIdempotent: false,
  usageAccountIsolation: false,
  usageClientAccessBlocked: false,
  workoutFirstLiveSession: false,
  workoutSecondLiveSessionBlocked: false,
  workoutCrossAccountIsolation: false,
  cleanup: false,
};

async function cleanup() {
  if (!userAId || !userBId) return;

  const userIds = [userAId, userBId];
  const versionValues = Object.values(versions);

  const workoutCleanup = await admin
    .from("workouts")
    .delete()
    .in("id", Object.values(workoutIds));
  assertNoError(workoutCleanup.error, "Workout cleanup");

  const legalDocumentCleanup = await admin
    .from("legal_document_acceptances")
    .delete()
    .in("user_id", userIds)
    .in("version", versionValues);
  assertNoError(legalDocumentCleanup.error, "Legal audit cleanup");

  const legalCleanup = await admin
    .from("legal_acceptances")
    .delete()
    .in("user_id", userIds)
    .eq("terms_version", versions.terms)
    .eq("privacy_version", versions.privacy)
    .eq("wellness_version", versions.wellness);
  assertNoError(legalCleanup.error, "Legal gate cleanup");

  if (testUsageStarted) {
    const eventCleanup = await admin
      .from("ai_usage_events")
      .delete()
      .in("user_id", userIds)
      .eq("environment_key", "preview")
      .eq("request_id", usageRequestId);
    assertNoError(eventCleanup.error, "Usage event cleanup");

    const previousByUser = new Map(
      previousUsage.map((row) => [row.user_id, row]),
    );
    for (const userId of userIds) {
      const previous = previousByUser.get(userId);
      if (previous) {
        const restore = await admin.from("ai_usage").upsert({
          user_id: previous.user_id,
          month_key: previous.month_key,
          messages_used: previous.messages_used,
          scans_used: previous.scans_used,
          updated_at: previous.updated_at,
        });
        assertNoError(restore.error, "Usage aggregate restore");
      } else {
        const removeAggregate = await admin
          .from("ai_usage")
          .delete()
          .eq("user_id", userId)
          .eq("month_key", monthKey);
        assertNoError(removeAggregate.error, "Usage aggregate cleanup");
      }
    }
  }
}

try {
  results.targetGuard = true;

  const signInA = await qaA.auth.signInWithPassword({
    email: requireValue(qaEnv, "KRYVIO_QA_A_EMAIL"),
    password: requireValue(qaEnv, "KRYVIO_QA_A_PASSWORD"),
  });
  assertNoError(signInA.error, "QA A sign-in");
  const signInB = await qaB.auth.signInWithPassword({
    email: requireValue(qaEnv, "KRYVIO_QA_B_EMAIL"),
    password: requireValue(qaEnv, "KRYVIO_QA_B_PASSWORD"),
  });
  assertNoError(signInB.error, "QA B sign-in");

  userAId = signInA.data.user?.id;
  userBId = signInB.data.user?.id;
  assert(userAId && userBId, "QA account identities are unavailable");
  assert(userAId !== userBId, "QA accounts are not distinct");
  results.qaAccountsDistinct = true;

  const existingLive = await admin
    .from("workouts")
    .select("id")
    .in("user_id", [userAId, userBId])
    .in("status", ["active", "paused"])
    .limit(1);
  assertNoError(existingLive.error, "Existing workout guard");
  assert(
    existingLive.data.length === 0,
    "QA accounts already have a live workout; no data was changed",
  );

  const usageSnapshot = await admin
    .from("ai_usage")
    .select("user_id,month_key,messages_used,scans_used,updated_at")
    .in("user_id", [userAId, userBId])
    .eq("month_key", monthKey);
  assertNoError(usageSnapshot.error, "Usage aggregate snapshot");
  previousUsage = usageSnapshot.data ?? [];

  const legalArguments = {
    p_terms_version: versions.terms,
    p_privacy_version: versions.privacy,
    p_wellness_version: versions.wellness,
    p_locale: "en",
    p_accepted_at: new Date().toISOString(),
    p_source: "api",
    p_published_at: dayKey,
    p_effective_at: dayKey,
    p_terms_hash: "a".repeat(64),
    p_privacy_hash: "b".repeat(64),
    p_health_ai_hash: "c".repeat(64),
  };
  for (const userId of [userAId, userBId]) {
    const legalResult = await admin.rpc("accept_legal_documents", {
      p_user_id: userId,
      ...legalArguments,
    });
    assertNoError(legalResult.error, "Legal acceptance RPC");
  }

  const legalA = await qaA
    .from("legal_document_acceptances")
    .select("user_id,document_type,version")
    .in("version", Object.values(versions))
    .order("document_type");
  assertNoError(legalA.error, "QA A legal read");
  assert(legalA.data.length === 3, "QA A did not read its three legal records");
  assert(
    legalA.data.every((row) => row.user_id === userAId),
    "QA A read another account legal record",
  );
  results.legalOwnRead = true;
  results.legalCrossAccountIsolation = true;

  const forbiddenLegal = await qaA
    .from("legal_document_acceptances")
    .insert({
      user_id: userAId,
      document_type: "terms",
      version: `${runTag}-forbidden`,
      locale: "en",
      published_at: dayKey,
      effective_at: dayKey,
      accepted_at: new Date().toISOString(),
      document_hash: "d".repeat(64),
      source: "web",
    });
  assert(
    forbiddenLegal.error,
    "Authenticated legal mutation was unexpectedly allowed",
  );
  results.legalAuthenticatedMutationBlocked = true;

  const usageCall = (userId) =>
    admin.rpc("v48_consume_ai_usage", {
      p_user_id: userId,
      p_kind: "food_scan",
      p_request_id: usageRequestId,
      p_policy_mode: "daily_limit",
      p_daily_limit: 3,
      p_monthly_limit: null,
      p_day_key: dayKey,
      p_environment_key: "preview",
      p_abuse_window_seconds: 60,
      p_abuse_limit: 30,
    });

  testUsageStarted = true;
  const firstUsage = await usageCall(userAId);
  assertNoError(firstUsage.error, "First usage call");
  const duplicateUsage = await usageCall(userAId);
  assertNoError(duplicateUsage.error, "Duplicate usage call");
  const otherAccountUsage = await usageCall(userBId);
  assertNoError(otherAccountUsage.error, "Other-account usage call");

  const first = firstUsage.data?.[0];
  const duplicate = duplicateUsage.data?.[0];
  const otherAccount = otherAccountUsage.data?.[0];
  assert(first?.allowed === true, "First usage was not allowed");
  assert(first?.duplicate === false, "First usage was marked duplicate");
  assert(
    duplicate?.duplicate === true,
    "Repeated request was not idempotent",
  );
  assert(
    otherAccount?.duplicate === false,
    "Usage request leaked across accounts",
  );
  results.usageFirstAllowed = true;
  results.usageDuplicateIdempotent = true;
  results.usageAccountIsolation = true;

  const blockedUsageRead = await qaA
    .from("ai_usage_events")
    .select("id")
    .eq("request_id", usageRequestId);
  assert(
    blockedUsageRead.error,
    "Authenticated usage-event access was unexpectedly allowed",
  );
  results.usageClientAccessBlocked = true;

  const firstWorkout = await qaA.from("workouts").insert({
    id: workoutIds.a,
    user_id: userAId,
    name: "QA live session",
    type: "Strength",
    activity_type: "strength",
    duration_min: 30,
    status: "active",
  });
  assertNoError(firstWorkout.error, "First live workout");
  results.workoutFirstLiveSession = true;

  const duplicateWorkout = await qaA.from("workouts").insert({
    id: workoutIds.duplicate,
    user_id: userAId,
    name: "QA concurrent session",
    type: "Strength",
    activity_type: "strength",
    duration_min: 30,
    status: "paused",
  });
  assert(
    duplicateWorkout.error?.code === "23505",
    "Second live workout was not blocked by the unique guard",
  );
  results.workoutSecondLiveSessionBlocked = true;

  const otherAccountWorkout = await qaB.from("workouts").insert({
    id: workoutIds.b,
    user_id: userBId,
    name: "QA other-account session",
    type: "Strength",
    activity_type: "strength",
    duration_min: 30,
    status: "active",
  });
  assertNoError(otherAccountWorkout.error, "Other-account live workout");

  const visibleToA = await qaA
    .from("workouts")
    .select("id,user_id")
    .in("id", Object.values(workoutIds));
  assertNoError(visibleToA.error, "QA A workout read");
  assert(
    visibleToA.data.length === 1 &&
      visibleToA.data[0].id === workoutIds.a &&
      visibleToA.data[0].user_id === userAId,
    "Workout RLS account isolation failed",
  );
  results.workoutCrossAccountIsolation = true;
} finally {
  await cleanup();
  results.cleanup = true;
  await Promise.allSettled([qaA.auth.signOut(), qaB.auth.signOut()]);
}

assert(
  Object.values(results).every(Boolean),
  "One or more Preview post-apply checks failed",
);

console.log(
  JSON.stringify(
    {
      verdict: "PASS",
      checks: results,
      secretsPrinted: false,
      persistentQaDataChanged: false,
    },
    null,
    2,
  ),
);
