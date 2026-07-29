import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { createClient } from "@supabase/supabase-js"
import sharp from "sharp"

const root = resolve(import.meta.dirname, "..")
const apiBase = String(process.env.KRYVIO_QA_API_URL || "http://127.0.0.1:3010").replace(/\/$/, "")
const timeZone = "Europe/Vienna"
let targetChecks = 0

function parseEnv(contents) {
  const values = {}
  for (const rawLine of contents.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith("#")) continue
    const separator = line.indexOf("=")
    if (separator < 1) continue
    const key = line.slice(0, separator).trim()
    let value = line.slice(separator + 1).trim()
    if (
      value.length >= 2
      && (value.startsWith("\"") && value.endsWith("\"") || value.startsWith("'") && value.endsWith("'"))
    ) value = value.slice(1, -1)
    values[key] = value
  }
  return values
}

function required(values, key) {
  const value = String(values[key] || "").trim()
  if (!value) throw new Error(`required_setting_missing:${key}`)
  return value
}

function projectRef(url) {
  return new URL(url).hostname.split(".")[0]
}

async function configuration() {
  const [qaContents, appContents, mobileContents, productionContents, cliContents] = await Promise.all([
    readFile(resolve(root, ".env.qa.local"), "utf8"),
    readFile(resolve(root, ".env.development.local"), "utf8"),
    readFile(resolve(root, "mobile/.env.qa.local"), "utf8"),
    readFile(resolve(root, ".env.local"), "utf8"),
    readFile(resolve(root, "supabase/.temp/project-ref"), "utf8"),
  ])
  return {
    qa: parseEnv(qaContents),
    app: parseEnv(appContents),
    mobile: parseEnv(mobileContents),
    production: parseEnv(productionContents),
    cliRef: cliContents.trim(),
  }
}

async function assertPreviewTarget() {
  const config = await configuration()
  const expected = required(config.qa, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF")
  const refs = [
    required(config.app, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF"),
    projectRef(required(config.app, "NEXT_PUBLIC_SUPABASE_URL")),
    projectRef(required(config.mobile, "VITE_SUPABASE_URL")),
    config.cliRef,
  ]
  if (
    refs.some((value) => value !== expected)
    || projectRef(required(config.production, "NEXT_PUBLIC_SUPABASE_URL")) === expected
    || "SUPABASE_SERVICE_ROLE_KEY" in config.mobile
  ) throw new Error("BLOCKED — TARGET IS NOT CONFIRMED PREVIEW")
  const runtime = await fetch(`${apiBase}/api/env-check`, { cache: "no-store" }).then((response) => response.json())
  if (runtime?.previewTargetConfirmed !== true) throw new Error("BLOCKED — TARGET IS NOT CONFIRMED PREVIEW")
  targetChecks += 1
  return config
}

function client(url, key) {
  return createClient(url, key, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  })
}

function headers(session, extra = {}) {
  return {
    Authorization: `Bearer ${session.access_token}`,
    Origin: "capacitor://localhost",
    "X-Kryvio-Platform": "android",
    "X-Kryvio-Timezone": timeZone,
    ...extra,
  }
}

async function request(session, path, options = {}) {
  const { body, idempotencyKey, method = "GET", mutating = false, testNow, timeoutMs = 55_000 } = options
  if (mutating) await assertPreviewTarget()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${apiBase}${path}`, {
      method,
      headers: headers(session, {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        ...(testNow ? { "X-Kryvio-Test-Now": testNow } : {}),
      }),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal,
    })
    const payload = await response.json().catch(() => null)
    return {
      ok: response.ok,
      status: response.status,
      payload,
      retryAfter: response.headers.get("retry-after"),
      testClock: response.headers.get("x-kryvio-test-clock"),
    }
  } finally {
    clearTimeout(timer)
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function count(admin, table, userId, configure = (query) => query) {
  const result = await configure(admin.from(table).select("id", { count: "exact", head: true }).eq("user_id", userId))
  if (result.error) throw new Error(`${table}_count_failed`)
  return result.count ?? 0
}

function localDayKey(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(value)
  const values = Object.fromEntries(parts.filter(({ type }) => type !== "literal").map(({ type, value: part }) => [type, part]))
  return `${values.year}-${values.month}-${values.day}`
}

async function syntheticFoodImage() {
  const imagePath = process.env.KRYVIO_QA_FOOD_IMAGE || resolve(
    root,
    "docs/kryvio-wow/evidence/preview-remaining-blockers-2026-07-27/synthetic-food-scan-input.png",
  )
  return sharp(await readFile(imagePath)).resize(960, 720, { fit: "inside", withoutEnlargement: true }).png().toBuffer()
}

async function syntheticNonFoodImage() {
  return sharp({
    create: {
      width: 640,
      height: 480,
      channels: 3,
      background: { r: 32, g: 38, b: 46 },
    },
  }).png().toBuffer()
}

async function runFoodScan(admin, session) {
  const dayKey = localDayKey()
  const usageBefore = await count(admin, "ai_usage_events", session.user.id, (query) => query
    .eq("kind", "food_scan")
    .eq("day_key", dayKey)
    .eq("environment_key", "preview")
    .eq("allowed", true))
  const mealCountBefore = await count(admin, "meals", session.user.id)
  const image = await syntheticFoodImage()
  const scanRequestId = randomUUID()
  const scan = await request(session, "/api/ai/food-scan", {
    method: "POST",
    mutating: true,
    idempotencyKey: scanRequestId,
    body: { image: `data:image/png;base64,${image.toString("base64")}`, locale: "en" },
  })
  const usageAfter = await count(admin, "ai_usage_events", session.user.id, (query) => query
    .eq("kind", "food_scan")
    .eq("day_key", dayKey)
    .eq("environment_key", "preview")
    .eq("allowed", true))
  assert(usageAfter - usageBefore === 1, "food_scan_quota_not_exactly_once")
  if (!scan.ok) {
    assert(await count(admin, "meals", session.user.id) === mealCountBefore, "failed_food_scan_saved_meal")
    return {
      status: "BLOCKED",
      httpStatus: scan.status,
      classification: scan.payload?.providerFailure?.classification || "unknown",
      retryAfterPresent: Boolean(scan.retryAfter),
      providerRequestIdPresent: Boolean(scan.payload?.providerFailure?.providerRequestId),
      quotaDelta: usageAfter - usageBefore,
      mealSaved: false,
    }
  }

  const items = Array.isArray(scan.payload?.items) ? scan.payload.items : []
  const referenced = items.find((item) => item?.referenceToken || item?.reference?.referenceToken)
  if (!referenced || scan.payload?.needsRetake) {
    assert(await count(admin, "meals", session.user.id) === mealCountBefore, "unconfirmed_food_scan_saved_meal")
    return {
      status: "ANALYSIS_PASSED_NO_PERSISTABLE_REFERENCE",
      quotaDelta: usageAfter - usageBefore,
      mealSaved: false,
      needsRetake: Boolean(scan.payload?.needsRetake),
    }
  }

  const originalGrams = Math.max(1, Number(referenced.estimatedGrams || 100))
  const confirmedGrams = Math.min(3000, Math.max(1, Math.round(originalGrams * 1.1)))
  const saveRequestId = randomUUID()
  const mealBody = {
    locale: "en",
    mealType: "dinner",
    dateKey: dayKey,
    timezone: timeZone,
    items: [{
      id: referenced.reference?.sourceFoodId || referenced.componentId || `scan-${saveRequestId}`,
      name: referenced.name,
      originalName: referenced.name,
      grams: confirmedGrams,
      referenceToken: referenced.referenceToken || referenced.reference.referenceToken,
      availableNutrients: referenced.reference?.availableNutrients || [],
      estimatedGrams: originalGrams,
    }],
  }
  const save = await request(session, "/api/meals/confirm", {
    method: "POST",
    mutating: true,
    idempotencyKey: saveRequestId,
    body: mealBody,
  })
  assert(save.ok, `food_scan_confirmation_failed:${save.status}`)
  const replay = await request(session, "/api/meals/confirm", {
    method: "POST",
    mutating: true,
    idempotencyKey: saveRequestId,
    body: mealBody,
  })
  assert(replay.ok && replay.payload?.duplicate === true, "food_scan_confirmation_not_idempotent")
  const mealId = `food-${saveRequestId}-0`
  const persisted = await admin.from("meals").select("id,grams").eq("user_id", session.user.id).eq("id", mealId)
  assert(!persisted.error && persisted.data.length === 1, "food_scan_duplicate_or_missing")
  assert(Number(persisted.data[0].grams) === confirmedGrams, "food_scan_portion_edit_missing")
  const bootstrap = await request(session, "/api/app/bootstrap")
  assert(bootstrap.ok && bootstrap.payload?.mealHistory?.some((meal) => meal.id === mealId), "food_scan_history_reload_failed")

  return {
    status: "PASS",
    quotaDelta: usageAfter - usageBefore,
    reviewed: true,
    portionEdited: confirmedGrams !== originalGrams,
    confirmationReplayDuplicate: true,
    reload: true,
    history: true,
    mealId,
    dayKey,
  }
}

async function runNonFoodRejection(admin, session) {
  const mealsBefore = await count(admin, "meals", session.user.id)
  const image = await syntheticNonFoodImage()
  const scan = await request(session, "/api/ai/food-scan", {
    method: "POST",
    mutating: true,
    idempotencyKey: randomUUID(),
    body: { image: `data:image/png;base64,${image.toString("base64")}`, locale: "en" },
  })
  const items = Array.isArray(scan.payload?.items) ? scan.payload.items : []
  const rejected = scan.ok && (scan.payload?.needsRetake === true || items.length === 0)
  assert(rejected, "non_food_image_not_safely_rejected")
  assert(await count(admin, "meals", session.user.id) === mealsBefore, "non_food_image_saved_meal")
  return { status: "PASS", noMealSaved: true, itemCount: items.length, needsRetake: Boolean(scan.payload?.needsRetake) }
}

async function runDayRollover(admin, session, foodResult) {
  if (foodResult.status !== "PASS") return { status: "BLOCKED", reason: "persisted_food_artifact_required" }
  const templatesBefore = await count(admin, "workout_templates", session.user.id)
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
  const tomorrowDayKey = localDayKey(tomorrow)
  assert(tomorrowDayKey !== foodResult.dayKey, "test_clock_did_not_cross_local_day")
  const bootstrap = await request(session, "/api/app/bootstrap", { testNow: tomorrow.toISOString() })
  assert(bootstrap.ok, `day_rollover_bootstrap_failed:${bootstrap.status}`)
  assert(bootstrap.testClock === "active", "server_did_not_validate_test_clock")
  assert(bootstrap.payload?.truth?.dayContext?.dayKey === tomorrowDayKey, "today_did_not_advance")
  assert(!bootstrap.payload?.meals?.some((meal) => meal.id === foodResult.mealId), "day_n_meal_moved_into_day_n_plus_1")
  assert(bootstrap.payload?.mealHistory?.some((meal) => meal.id === foodResult.mealId), "day_n_meal_missing_from_history")
  assert(await count(admin, "workout_templates", session.user.id) === templatesBefore, "day_rollover_duplicated_starter_plan")
  return {
    status: "PASS",
    serverValidated: true,
    todayAdvanced: true,
    dayNHistoryPreserved: true,
    dayNMealNotMoved: true,
    starterDataNotDuplicated: true,
  }
}

async function main() {
  const config = await assertPreviewTarget()
  const supabaseUrl = required(config.app, "NEXT_PUBLIC_SUPABASE_URL")
  const publishableKey = config.app.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || required(config.app, "NEXT_PUBLIC_SUPABASE_ANON_KEY")
  const serviceRoleKey = required(config.app, "SUPABASE_SERVICE_ROLE_KEY")
  const qaClient = client(supabaseUrl, publishableKey)
  const admin = client(supabaseUrl, serviceRoleKey)
  const signIn = await qaClient.auth.signInWithPassword({
    email: required(config.qa, "KRYVIO_QA_A_EMAIL"),
    password: required(config.qa, "KRYVIO_QA_A_PASSWORD"),
  })
  if (signIn.error || !signIn.data.session) throw new Error("qa_sign_in_failed")
  const session = signIn.data.session

  const foodScan = await runFoodScan(admin, session)
  const nonFood = foodScan.status === "BLOCKED"
    ? { status: "BLOCKED", reason: "provider_unavailable" }
    : await runNonFoodRejection(admin, session)
  const dayRollover = await runDayRollover(admin, session, foodScan)
  await qaClient.auth.signOut()

  console.log(JSON.stringify({
    target: "PREVIEW_CONFIRMED",
    targetChecks,
    foodScan: foodScan.mealId ? { ...foodScan, mealId: "synthetic_qa_meal" } : foodScan,
    nonFood,
    dayRollover,
    privacy: {
      secretsPrinted: false,
      identitiesPrinted: false,
      projectRefsPrinted: false,
      accountDeleteCalled: false,
      productionMutationCalled: false,
    },
  }, null, 2))
}

try {
  await main()
} catch (error) {
  console.error(JSON.stringify({
    verdict: "FAIL",
    error: error instanceof Error ? error.message : "unknown_failure",
    targetChecks,
    privacy: {
      secretsPrinted: false,
      identitiesPrinted: false,
      projectRefsPrinted: false,
      accountDeleteCalled: false,
      productionMutationCalled: false,
    },
  }, null, 2))
  process.exitCode = 1
}
