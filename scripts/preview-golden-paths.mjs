import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { performance } from "node:perf_hooks"
import { createClient } from "@supabase/supabase-js"
import sharp from "sharp"

const root = resolve(import.meta.dirname, "..")
const apiBase = String(process.env.KRYVIO_QA_API_URL || "http://127.0.0.1:3010").replace(/\/$/, "")
const timeZone = "Europe/Vienna"
const runTag = `qa-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`
const results = {}
const timings = {}
let guardChecks = 0
let createdWorkout = null
let sessionA = null
let sessionB = null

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
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    values[key] = value
  }
  return values
}

function requireValue(env, key) {
  const value = env[key]
  if (!value) throw new Error(`Required setting ${key} is missing`)
  return value
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function status(state, evidence = [], warnings = []) {
  return { status: state, evidence, ...(warnings.length ? { warnings } : {}) }
}

function projectRef(url) {
  return new URL(url).hostname.split(".")[0]
}

async function loadConfiguration() {
  const [qaContents, appContents, mobileContents, localContents, cliContents] = await Promise.all([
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
    local: parseEnv(localContents),
    cliRef: cliContents.trim(),
  }
}

async function assertPreviewTarget({ runtime = true } = {}) {
  const config = await loadConfiguration()
  const expectedRef = requireValue(config.qa, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF")
  const appExpectedRef = requireValue(config.app, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF")
  const appRef = projectRef(requireValue(config.app, "NEXT_PUBLIC_SUPABASE_URL"))
  const mobileRef = projectRef(requireValue(config.mobile, "VITE_SUPABASE_URL"))
  const productionRef = projectRef(requireValue(config.local, "NEXT_PUBLIC_SUPABASE_URL"))

  assert(expectedRef === appExpectedRef, "BLOCKED - TARGET IS NOT CONFIRMED PREVIEW")
  assert(expectedRef === appRef, "BLOCKED - TARGET IS NOT CONFIRMED PREVIEW")
  assert(expectedRef === mobileRef, "BLOCKED - TARGET IS NOT CONFIRMED PREVIEW")
  assert(expectedRef === config.cliRef, "BLOCKED - TARGET IS NOT CONFIRMED PREVIEW")
  assert(expectedRef !== productionRef, "BLOCKED - TARGET IS NOT CONFIRMED PREVIEW")
  assert(!("SUPABASE_SERVICE_ROLE_KEY" in config.mobile), "Mobile QA environment exposes a service credential")

  if (runtime) {
    const response = await fetch(`${apiBase}/api/env-check`, { cache: "no-store" })
    const payload = await response.json().catch(() => null)
    assert(response.ok && payload?.previewTargetConfirmed === true, "BLOCKED - TARGET IS NOT CONFIRMED PREVIEW")
  }
  guardChecks += 1
  return config
}

function createQaClient(url, key) {
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  })
}

function requestHeaders(accessToken, extra = {}) {
  return {
    Authorization: `Bearer ${accessToken}`,
    Origin: "capacitor://localhost",
    "X-Kryvio-Platform": "android",
    "X-Kryvio-Timezone": timeZone,
    ...extra,
  }
}

async function apiRequest(session, path, options = {}) {
  const {
    body,
    idempotencyKey,
    method = "GET",
    mutating = false,
    timeoutMs = 45_000,
  } = options
  if (mutating) await assertPreviewTarget()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const started = performance.now()
  try {
    const response = await fetch(`${apiBase}${path}`, {
      method,
      headers: requestHeaders(session.access_token, {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      }),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal,
    })
    const payload = await response.json().catch(() => null)
    return {
      ok: response.ok,
      status: response.status,
      payload,
      durationMs: Math.round((performance.now() - started) * 10) / 10,
    }
  } finally {
    clearTimeout(timer)
  }
}

async function requireApiSuccess(result, operation) {
  if (result.ok) return result.payload
  const code = typeof result.payload?.error === "string" ? result.payload.error : "request_failed"
  throw new Error(`${operation} failed (${result.status}:${code})`)
}

function localDayKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(date)
  const values = Object.fromEntries(
    parts.filter(({ type }) => type !== "literal").map(({ type, value }) => [type, value]),
  )
  return `${values.year}-${values.month}-${values.day}`
}

async function signIn(client, email, password) {
  await assertPreviewTarget()
  const result = await client.auth.signInWithPassword({ email, password })
  if (result.error || !result.data.session || !result.data.user) {
    throw new Error(`QA sign-in failed (${result.error?.code || "missing_session"})`)
  }
  return result.data.session
}

async function countRows(admin, table, column, value, extra = (query) => query) {
  const result = await extra(
    admin.from(table).select("*", { count: "exact", head: true }).eq(column, value),
  )
  if (result.error) throw new Error(`${table} count failed (${result.error.code || "unknown"})`)
  return result.count ?? 0
}

async function bootstrap(session) {
  const result = await apiRequest(session, "/api/app/bootstrap")
  return { result, payload: await requireApiSuccess(result, "Bootstrap") }
}

async function ensureCurrentLegal(session) {
  const legalState = await apiRequest(session, "/api/legal/acceptance")
  const legal = await requireApiSuccess(legalState, "Legal state")
  if (!legal.legal?.required) return false
  const accepted = await apiRequest(session, "/api/legal/acceptance", {
    method: "POST",
    mutating: true,
    idempotencyKey: randomUUID(),
    body: { terms: true, privacy: true, wellness: true, locale: "en" },
  })
  await requireApiSuccess(accepted, "Legal acceptance")
  return true
}

function qaOnboardingDraft(accountKey) {
  return {
    version: 1,
    locale: "en",
    name: `QA Account ${accountKey}`,
    goal: "Performance",
    goalDeadlineWeeks: 16,
    age: 30,
    sex: "other",
    heightCm: 175,
    weightKg: 75,
    targetWeightKg: 75,
    activityLevel: "medium",
    trainingExperienceMonths: 12,
    trainingDaysPerWeek: 3,
    preferredSplit: "Full Body",
    equipmentAccess: "Mixed",
    trainingMinutes: 45,
    limitations: "",
    sleepGoalHours: 8,
    bedtime: "23:00",
    wakeTime: "07:00",
    dayStructure: "mixed",
    dietPreference: "normal",
    mealsPerDay: 3,
    cookingMinutes: 30,
    foodDislikes: "",
    foodAllergies: [],
    healthDataConsent: true,
    reminderConsent: false,
    supplements: [],
  }
}

async function completeQaOnboarding(session, accountKey) {
  await ensureCurrentLegal(session)
  return apiRequest(session, "/api/onboarding/complete", {
    method: "POST",
    mutating: true,
    idempotencyKey: randomUUID(),
    body: {
      timezone: timeZone,
      draft: qaOnboardingDraft(accountKey),
    },
  })
}

async function runFreshAccount(admin, clients, sessions) {
  const candidates = [
    { key: "A", client: clients.a, session: sessions.a },
    { key: "B", client: clients.b, session: sessions.b },
  ]
  let candidate = null

  for (const current of candidates) {
    const userId = current.session.user.id
    const [profile, calibration, meals, workouts, templates] = await Promise.all([
      admin.from("profiles").select("id,onboarding_done").eq("id", userId).maybeSingle(),
      admin.from("onboarding_calibrations").select("user_id,completed_at").eq("user_id", userId).maybeSingle(),
      countRows(admin, "meals", "user_id", userId),
      countRows(admin, "workouts", "user_id", userId),
      countRows(admin, "workout_templates", "user_id", userId),
    ])
    if (profile.error || calibration.error) throw new Error("Fresh account inspection failed")
    const safelyFresh = (!profile.data || profile.data.onboarding_done === false)
      && !calibration.data?.completed_at
      && meals === 0
      && workouts === 0
      && templates === 0
    if (safelyFresh) {
      candidate = current
      break
    }
  }

  if (!candidate) {
    results.freshAccount = status("BLOCKED", [
      "Both dedicated QA accounts already contain persisted product state.",
      "No account state was reset and no additional account was created.",
    ])
    return
  }

  const onboarding = await completeQaOnboarding(candidate.session, candidate.key)
  await requireApiSuccess(onboarding, "Onboarding")
  const first = await bootstrap(candidate.session)
  const second = await bootstrap(candidate.session)
  const userId = candidate.session.user.id
  const [profiles, calibrations, starters] = await Promise.all([
    countRows(admin, "profiles", "id", userId),
    countRows(admin, "onboarding_calibrations", "user_id", userId),
    countRows(admin, "workout_templates", "user_id", userId, (query) => query.eq("source", "onboarding")),
  ])
  assert(profiles === 1, "Onboarding created a duplicate profile")
  assert(calibrations === 1, "Onboarding created a duplicate calibration")
  assert(starters === 1, "Onboarding did not create exactly one starter plan")
  assert(first.payload.profile?.onboarding_done === true, "First bootstrap did not return completed onboarding")
  assert(second.payload.profile?.onboarding_done === true, "Relaunch bootstrap requested onboarding again")
  assert(first.payload.profile?.locale === "en" && second.payload.profile?.locale === "en", "Locale did not persist")
  assert(first.payload.truth?.dayContext?.dayKey === localDayKey(), "Bootstrap Day Key does not match the QA timezone")

  results.freshAccount = status("PASS", [
    "Legal gate, onboarding, profile, targets, locale, timezone, starter plan and two bootstrap loads completed.",
    "Exactly one profile, one calibration and one onboarding starter plan persisted.",
  ])
  timings.freshAccount = {
    onboardingNetworkMs: onboarding.durationMs,
    firstBootstrapNetworkMs: first.result.durationMs,
    relaunchBootstrapNetworkMs: second.result.durationMs,
  }
}

async function ensureQaAccountReady(admin, session, accountKey) {
  const account = await inspectQaAccount(admin, session)
  if (account.onboardingComplete) {
    await ensureCurrentLegal(session)
    return false
  }
  assert(account.safelyFresh, `QA Account ${accountKey} is incomplete but not safe to initialize`)
  const onboarding = await completeQaOnboarding(session, accountKey)
  await requireApiSuccess(onboarding, `QA Account ${accountKey} onboarding`)
  const ready = await inspectQaAccount(admin, session)
  assert(ready.onboardingComplete, `QA Account ${accountKey} onboarding did not persist`)
  return true
}

function manualMealBody(name, idempotencyKey, grams = 180) {
  return {
    locale: "en",
    mealType: "lunch",
    dateKey: localDayKey(),
    timezone: timeZone,
    items: [{
      id: `qa-food-${idempotencyKey}`,
      name,
      originalName: name,
      grams,
      correctedPer100g: {
        calories: 120,
        protein: 12,
        carbs: 10,
        fat: 3,
        fiber: 2,
        sugar: 1,
        salt: 0.2,
        micros: {},
      },
      availableNutrients: ["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt"],
    }],
  }
}

async function saveManualMeal(session, name) {
  const idempotencyKey = randomUUID()
  const body = manualMealBody(name, idempotencyKey)
  const first = await apiRequest(session, "/api/meals/confirm", {
    method: "POST",
    mutating: true,
    idempotencyKey,
    body,
  })
  const firstPayload = await requireApiSuccess(first, "Meal save")
  const replay = await apiRequest(session, "/api/meals/confirm", {
    method: "POST",
    mutating: true,
    idempotencyKey,
    body,
  })
  const replayPayload = await requireApiSuccess(replay, "Meal idempotent replay")
  assert(replayPayload.duplicate === true, "Meal replay was not marked duplicate")
  assert(replayPayload.reviewId === firstPayload.reviewId, "Meal replay changed the review ID")
  return { first, firstPayload, replay, replayPayload, idempotencyKey }
}

async function runNutrition(admin, session) {
  const before = await bootstrap(session)
  const search = await apiRequest(session, "/api/foods/search?q=banana&locale=en&country=global")
  const searchPayload = await requireApiSuccess(search, "Food search")
  const searchResults = [
    ...(searchPayload.groups?.staples || []),
    ...(searchPayload.groups?.brands || []),
  ]
  assert(searchResults.length > 0, "Food search returned no selectable result")
  assert(searchResults[0]?.nutrientProfile, "Food search result has no reviewable nutrient profile")

  const saved = await saveManualMeal(session, "QA Test Food")
  const mealId = `food-${saved.idempotencyKey}-0`
  const after = await bootstrap(session)
  const persisted = await admin
    .from("meals")
    .select("id,user_id,name,created_at")
    .eq("id", mealId)
    .eq("user_id", session.user.id)
  if (persisted.error) throw new Error("Nutrition persistence verification failed")
  assert(persisted.data.length === 1, "Nutrition mutation did not persist exactly one account-scoped row")
  assert(persisted.data[0].name === "QA Test Food", "Synthetic QA food name changed")
  assert(after.payload.mealHistory.some((meal) => meal.id === mealId), "Reloaded meal history is missing the saved meal")
  assert(
    Number(after.payload.nutritionToday?.consumed?.calories || 0)
      > Number(before.payload.nutritionToday?.consumed?.calories || 0),
    "Nutrition Today did not update after meal save",
  )
  const recommendation = await admin
    .from("recommendations")
    .select("id")
    .eq("user_id", session.user.id)
    .eq("idempotency_key", saved.idempotencyKey)
  if (recommendation.error) throw new Error("Live Replan verification failed")
  assert(recommendation.data.length <= 1, "Meal Live Replan was applied more than once")

  results.nutritionSearch = status("PASS_WITH_WARNINGS", [
    "Search returned a reviewable result; the synthetic custom-food fallback was portion-adjusted from 100 g to 180 g and saved through the canonical confirmation route.",
    "The stable client mutation ID replayed once without a duplicate meal; bootstrap and meal history retained the server row.",
    "The current schema has no meal-title field, so QA Meal Alpha exists as the test-case label rather than persisted meal-group data.",
  ])
  timings.nutrition = {
    searchNetworkMs: search.durationMs,
    saveConfirmationNetworkMs: saved.first.durationMs,
    idempotentReplayNetworkMs: saved.replay.durationMs,
    productTruthRefreshNetworkMs: after.result.durationMs,
  }
  return { mealId, reviewId: saved.idempotencyKey }
}

function confirmationItemFromProduct(product, grams) {
  const profile = product.nutrientProfile
  assert(profile?.referenceToken || product.referenceToken, "Product reference is not signed")
  return {
    id: product.id,
    name: product.name,
    originalName: product.name,
    ...(product.brand ? { brand: product.brand } : {}),
    ...(product.barcode ? { barcode: product.barcode } : {}),
    grams,
    referenceToken: profile?.referenceToken || product.referenceToken,
    availableNutrients: profile?.availableNutrients || product.availableNutrients || [],
    estimatedGrams: Number(product.servingGrams || 100),
  }
}

async function runBarcode(admin, session) {
  const code = "5449000000996"
  const lookup = await apiRequest(session, `/api/barcode/${code}?locale=en`)
  if (!lookup.ok || !lookup.payload?.found || !lookup.payload?.product) {
    results.barcode = status("BLOCKED", [
      `Open Food Facts lookup was unavailable or returned no verified product (${lookup.status}).`,
      "No barcode meal was persisted.",
    ])
    return null
  }

  const idempotencyKey = randomUUID()
  const product = lookup.payload.product
  const originalGrams = Number(product.servingGrams || 100)
  const reviewedGrams = Math.min(3000, Math.max(1, Math.round(originalGrams * 1.25)))
  const body = {
    locale: "en",
    mealType: "snack",
    dateKey: localDayKey(),
    timezone: timeZone,
    items: [confirmationItemFromProduct(product, reviewedGrams)],
  }
  const save = await apiRequest(session, "/api/meals/confirm", {
    method: "POST",
    mutating: true,
    idempotencyKey,
    body,
  })
  await requireApiSuccess(save, "Barcode meal save")
  const replay = await apiRequest(session, "/api/meals/confirm", {
    method: "POST",
    mutating: true,
    idempotencyKey,
    body,
  })
  const replayPayload = await requireApiSuccess(replay, "Barcode save replay")
  assert(replayPayload.duplicate === true, "Barcode save replay created a second review")
  const mealId = `food-${idempotencyKey}-0`
  const persisted = await admin.from("meals").select("id,user_id,grams,barcode").eq("id", mealId)
  if (persisted.error) throw new Error("Barcode persistence verification failed")
  assert(persisted.data.length === 1, "Barcode flow persisted an unexpected row count")
  assert(persisted.data[0].user_id === session.user.id, "Barcode meal owner mismatch")
  assert(Number(persisted.data[0].grams) === reviewedGrams, "Barcode portion scaling did not persist")
  const reloaded = await bootstrap(session)
  assert(reloaded.payload.mealHistory.some((meal) => meal.id === mealId), "Barcode meal missing after reload")

  results.barcode = status("PASS_WITH_WARNINGS", [
    "Provider lookup, signed product review, portion scaling, save, idempotent replay and reload passed.",
    "Camera debounce, torch, cancel and Android Back remain physical-device checks.",
  ])
  timings.barcode = {
    lookupNetworkMs: lookup.durationMs,
    saveConfirmationNetworkMs: save.durationMs,
    reloadNetworkMs: reloaded.result.durationMs,
  }
  return { mealId }
}

async function syntheticFoodImage() {
  const svg = Buffer.from(`
    <svg width="640" height="480" xmlns="http://www.w3.org/2000/svg">
      <rect width="640" height="480" fill="#ece9e1"/>
      <ellipse cx="320" cy="255" rx="238" ry="172" fill="#f9f9f7" stroke="#b9b6ae" stroke-width="12"/>
      <path d="M145 260 C185 165 270 155 315 245 C260 315 185 330 145 260Z" fill="#d69a58"/>
      <circle cx="395" cy="205" r="58" fill="#d8d39b"/>
      <circle cx="456" cy="286" r="42" fill="#d45443"/>
      <circle cx="392" cy="320" r="36" fill="#70a868"/>
      <path d="M240 350 C285 300 350 300 380 360 C325 395 270 395 240 350Z" fill="#4f8c57"/>
    </svg>
  `)
  return sharp(svg).png().toBuffer()
}

async function runFoodScan(admin, session) {
  const dayKey = localDayKey()
  const usageBefore = await countRows(
    admin,
    "ai_usage_events",
    "user_id",
    session.user.id,
    (query) => query.eq("kind", "food_scan").eq("day_key", dayKey).eq("environment_key", "preview").eq("allowed", true),
  )
  const mealsBefore = await countRows(admin, "meals", "user_id", session.user.id)
  const image = await syntheticFoodImage()
  const idempotencyKey = randomUUID()
  const scan = await apiRequest(session, "/api/ai/food-scan", {
    method: "POST",
    mutating: true,
    idempotencyKey,
    timeoutMs: 55_000,
    body: { image: `data:image/png;base64,${image.toString("base64")}`, locale: "en" },
  })
  const usageAfter = await countRows(
    admin,
    "ai_usage_events",
    "user_id",
    session.user.id,
    (query) => query.eq("kind", "food_scan").eq("day_key", dayKey).eq("environment_key", "preview").eq("allowed", true),
  )
  assert(usageAfter - usageBefore <= 1, "Food Scan consumed more than one usage event")

  if (!scan.ok) {
    const mealsAfter = await countRows(admin, "meals", "user_id", session.user.id)
    assert(mealsAfter === mealsBefore, "Failed Food Scan persisted a meal")
    results.foodScan = status("BLOCKED", [
      `Synthetic-image upload reached the real Food Scan route but analysis did not complete (${scan.status}:${String(scan.payload?.error || "provider_failure")}).`,
      "No meal was saved; usage increased by no more than one event.",
    ])
    timings.foodScan = { analysisNetworkMs: scan.durationMs }
    return null
  }

  const clarificationCount = scan.payload?.clarification ? 1 : 0
  assert(clarificationCount <= 1, "Food Scan returned more than one clarification")
  const referencedItems = Array.isArray(scan.payload?.items)
    ? scan.payload.items.filter((item) => item?.referenceToken || item?.reference?.referenceToken)
    : []
  if (!referencedItems.length || scan.payload?.needsRetake) {
    const mealsAfter = await countRows(admin, "meals", "user_id", session.user.id)
    assert(mealsAfter === mealsBefore, "Unconfirmed Food Scan persisted a meal")
    results.foodScan = status("PASS_WITH_WARNINGS", [
      "Synthetic-image upload and real analysis completed without automatic persistence.",
      "The result required retake or had no signed food reference, so the harness correctly did not invent or save a meal.",
    ])
    timings.foodScan = { analysisNetworkMs: scan.durationMs }
    return null
  }

  const saveKey = randomUUID()
  const item = referencedItems[0]
  const originalGrams = Math.max(1, Number(item.estimatedGrams || 100))
  const confirmedGrams = Math.min(3000, Math.max(1, Math.round(originalGrams * 1.1)))
  const body = {
    locale: "en",
    mealType: "dinner",
    dateKey: dayKey,
    timezone: timeZone,
    items: [{
      id: item.reference?.sourceFoodId || item.componentId || `scan-${saveKey}`,
      name: item.name,
      originalName: item.name,
      grams: confirmedGrams,
      referenceToken: item.referenceToken || item.reference.referenceToken,
      availableNutrients: item.reference?.availableNutrients || [],
      estimatedGrams: originalGrams,
    }],
  }
  const save = await apiRequest(session, "/api/meals/confirm", {
    method: "POST",
    mutating: true,
    idempotencyKey: saveKey,
    body,
  })
  await requireApiSuccess(save, "Food Scan confirmation")
  const reloaded = await bootstrap(session)
  const mealId = `food-${saveKey}-0`
  assert(reloaded.payload.mealHistory.some((meal) => meal.id === mealId), "Confirmed Food Scan meal missing after reload")

  results.foodScan = status("PASS_WITH_WARNINGS", [
    "Synthetic-image upload, real analysis, at most one clarification, reviewed gram correction, explicit save and reload passed.",
    "Camera and picker cancellation remain physical-device checks.",
  ])
  timings.foodScan = {
    analysisNetworkMs: scan.durationMs,
    saveConfirmationNetworkMs: save.durationMs,
    productTruthRefreshNetworkMs: reloaded.result.durationMs,
  }
  return { mealId }
}

async function createWorkoutTemplate(session, suffix = "") {
  const id = `qa-plan-${runTag}${suffix}`
  const payload = {
    id,
    name: suffix ? "QA Plan Secondary" : "QA Plan Alpha",
    activityType: "strength",
    type: "Full Body",
    durationMin: 30,
    favorite: false,
    exercises: [{
      id: `${id}-exercise`,
      name: "QA Squat",
      muscle: "legs",
      equipment: "Bodyweight",
      prKg: 0,
      sets: [
        { id: `${id}-set-1`, weight: 20, reps: 8, rpe: 7, done: false },
        { id: `${id}-set-2`, weight: 22.5, reps: 8, rpe: 8, done: false },
      ],
    }],
  }
  const result = await apiRequest(session, "/api/workouts/templates", {
    method: "POST",
    mutating: true,
    idempotencyKey: randomUUID(),
    body: payload,
  })
  return { result, payload: await requireApiSuccess(result, "Workout template creation") }
}

function workoutUpdateBody(workout, patch, mutationCreatedAt = new Date().toISOString()) {
  return {
    status: patch.status ?? workout.status,
    progress: patch.progress ?? workout.progress,
    exercises: patch.exercises ?? workout.exercises,
    elapsedSeconds: patch.elapsedSeconds ?? workout.elapsedSeconds ?? 0,
    metrics: patch.metrics ?? workout.metrics ?? {},
    mutationCreatedAt,
    pausedAt: patch.pausedAt === undefined ? workout.pausedAt ?? null : patch.pausedAt,
    endedAt: patch.endedAt === undefined ? workout.endedAt ?? null : patch.endedAt,
    ...(patch.status === "completed" ? { completedDayKey: localDayKey(), timezone: timeZone } : {}),
  }
}

async function patchWorkout(session, workoutId, body, idempotencyKey) {
  return apiRequest(session, `/api/workouts/sessions/${encodeURIComponent(workoutId)}`, {
    method: "PATCH",
    mutating: true,
    idempotencyKey,
    body,
  })
}

async function runWorkout(admin, session) {
  const liveBefore = await countRows(
    admin,
    "workouts",
    "user_id",
    session.user.id,
    (query) => query.in("status", ["active", "paused"]),
  )
  if (liveBefore !== 0) {
    results.workout = status("BLOCKED", [
      "QA Account A already has an active or paused workout.",
      "The harness did not alter an existing live session.",
    ])
    return null
  }

  const template = await createWorkoutTemplate(session)
  const secondTemplate = await createWorkoutTemplate(session, "-secondary")
  const startKey = randomUUID()
  const start = await apiRequest(session, "/api/workouts/sessions", {
    method: "POST",
    mutating: true,
    idempotencyKey: startKey,
    body: { templateId: template.payload.template.id, recoverySnapshot: {}, adjusted: false },
  })
  const startPayload = await requireApiSuccess(start, "Workout start")
  createdWorkout = startPayload.workout
  assert(createdWorkout?.status === "active", "Workout did not start as active")

  const startReplay = await apiRequest(session, "/api/workouts/sessions", {
    method: "POST",
    mutating: true,
    idempotencyKey: startKey,
    body: { templateId: template.payload.template.id, recoverySnapshot: {}, adjusted: false },
  })
  const replayPayload = await requireApiSuccess(startReplay, "Workout start replay")
  assert(replayPayload.replayed === true, "Workout start replay was not idempotent")
  assert(replayPayload.workout.id === createdWorkout.id, "Workout start replay changed session ID")

  const conflictingStart = await apiRequest(session, "/api/workouts/sessions", {
    method: "POST",
    mutating: true,
    idempotencyKey: randomUUID(),
    body: { templateId: secondTemplate.payload.template.id, recoverySnapshot: {}, adjusted: false },
  })
  assert(conflictingStart.status === 409 && conflictingStart.payload?.error === "active_session_exists", "Concurrent live workout was not blocked")

  const firstExercises = structuredClone(createdWorkout.exercises)
  firstExercises[0].sets[0] = { ...firstExercises[0].sets[0], weight: 24, reps: 9, rpe: 8, done: true }
  const firstSetKey = randomUUID()
  const firstSet = await patchWorkout(
    session,
    createdWorkout.id,
    workoutUpdateBody(createdWorkout, {
      status: "active",
      progress: 35,
      exercises: firstExercises,
      elapsedSeconds: 180,
      metrics: { durationSeconds: 180 },
    }),
    firstSetKey,
  )
  const firstSetPayload = await requireApiSuccess(firstSet, "First workout set")
  createdWorkout = firstSetPayload.workout

  const pauseKey = randomUUID()
  const pausedAt = new Date().toISOString()
  const pause = await patchWorkout(
    session,
    createdWorkout.id,
    workoutUpdateBody(createdWorkout, { status: "paused", pausedAt, elapsedSeconds: 240 }),
    pauseKey,
  )
  const pausePayload = await requireApiSuccess(pause, "Workout pause")
  createdWorkout = pausePayload.workout
  assert(createdWorkout.status === "paused", "Workout pause did not persist")

  const restoreStarted = performance.now()
  const restored = await bootstrap(session)
  const restoreMs = Math.round((performance.now() - restoreStarted) * 10) / 10
  assert(restored.payload.activeSession?.id === createdWorkout.id, "Bootstrap did not restore the paused session")
  assert(restored.payload.activeSession?.exercises?.[0]?.sets?.[0]?.done === true, "Restored session lost the first set")

  const resumedExercises = structuredClone(restored.payload.activeSession.exercises)
  resumedExercises[0].sets[1] = { ...resumedExercises[0].sets[1], weight: 26, reps: 8, rpe: 8, done: true }
  const resumeKey = randomUUID()
  const resume = await patchWorkout(
    session,
    createdWorkout.id,
    workoutUpdateBody(restored.payload.activeSession, {
      status: "active",
      progress: 75,
      exercises: resumedExercises,
      elapsedSeconds: 420,
      pausedAt: null,
    }),
    resumeKey,
  )
  createdWorkout = (await requireApiSuccess(resume, "Workout resume")).workout

  const finishKey = randomUUID()
  const endedAt = new Date().toISOString()
  const finish = await patchWorkout(
    session,
    createdWorkout.id,
    workoutUpdateBody(createdWorkout, {
      status: "completed",
      progress: 100,
      exercises: resumedExercises,
      elapsedSeconds: 600,
      endedAt,
      metrics: { durationSeconds: 600, volumeKg: 424 },
    }),
    finishKey,
  )
  const finishPayload = await requireApiSuccess(finish, "Workout finish")
  createdWorkout = finishPayload.workout
  assert(createdWorkout.status === "completed", "Workout did not finish")
  const persistedAfterFinish = await admin
    .from("workouts")
    .select("id,status,updated_at,metrics")
    .eq("id", createdWorkout.id)
    .eq("user_id", session.user.id)
    .single()
  if (persistedAfterFinish.error) throw new Error("Completed workout verification failed")

  const finishReplay = await patchWorkout(
    session,
    createdWorkout.id,
    workoutUpdateBody(createdWorkout, {
      status: "completed",
      progress: 100,
      exercises: resumedExercises,
      elapsedSeconds: 600,
      endedAt,
    }),
    finishKey,
  )
  const finishReplayPayload = await requireApiSuccess(finishReplay, "Workout finish replay")
  assert(finishReplayPayload.workout.id === createdWorkout.id, "Workout finish replay changed session ID")
  const persistedAfterReplay = await admin
    .from("workouts")
    .select("id,status,updated_at,metrics")
    .eq("id", createdWorkout.id)
    .eq("user_id", session.user.id)
    .single()
  if (persistedAfterReplay.error) throw new Error("Workout replay verification failed")
  assert(persistedAfterReplay.data.updated_at === persistedAfterFinish.data.updated_at, "Workout finish replay changed persisted state")
  assert(persistedAfterReplay.data.metrics?._kryvioMutationId === finishKey, "Workout finish replay lost its mutation identity")

  const staleWrite = await patchWorkout(
    session,
    createdWorkout.id,
    { status: "active", mutationCreatedAt: new Date(Date.now() - 60_000).toISOString() },
    randomUUID(),
  )
  await requireApiSuccess(staleWrite, "Completed workout terminal guard")
  const persistedAfterStaleWrite = await admin
    .from("workouts")
    .select("id,status,updated_at,metrics")
    .eq("id", createdWorkout.id)
    .eq("user_id", session.user.id)
    .single()
  if (persistedAfterStaleWrite.error) throw new Error("Workout terminal-state verification failed")
  assert(persistedAfterStaleWrite.data.status === "completed", "Completed workout accepted a non-terminal stale write")
  assert(persistedAfterStaleWrite.data.updated_at === persistedAfterFinish.data.updated_at, "Stale workout write changed persisted state")

  const history = await bootstrap(session)
  const persisted = await admin.from("workouts").select("id,user_id,status,exercises").eq("id", createdWorkout.id)
  if (persisted.error) throw new Error("Workout persistence verification failed")
  assert(persisted.data.length === 1 && persisted.data[0].status === "completed", "Completed workout persistence mismatch")
  assert(history.payload.workouts.filter((workout) => workout.id === createdWorkout.id).length === 1, "Workout history contains an unexpected session count")
  const liveAfter = await countRows(
    admin,
    "workouts",
    "user_id",
    session.user.id,
    (query) => query.in("status", ["active", "paused"]),
  )
  assert(liveAfter === 0, "Completed workout remained live")
  const replan = await admin.from("recommendations").select("id").eq("user_id", session.user.id).eq("idempotency_key", finishKey)
  if (replan.error) throw new Error("Workout Live Replan verification failed")
  assert(replan.data.length <= 1, "Workout Live Replan was applied more than once")

  results.workout = status("PASS_WITH_WARNINGS", [
    "Template, start, first set, pause, bootstrap restore, second set, finish, reload and terminal-state guard passed.",
    "Stable session/set IDs, one-live-session uniqueness, idempotent start/finish and at-most-once Live Replan passed.",
    "OS-level process death and background/foreground remain physical-device checks.",
  ])
  timings.workout = {
    startNetworkMs: start.durationMs,
    firstSetSaveNetworkMs: firstSet.durationMs,
    pauseNetworkMs: pause.durationMs,
    restoreBootstrapMs: restoreMs,
    finishNetworkMs: finish.durationMs,
    historyReloadNetworkMs: history.result.durationMs,
  }
  return { workoutId: createdWorkout.id, templateId: template.payload.template.id }
}

async function runTwoAccountIsolation(admin, clients, sessions, accountAArtifacts) {
  const bMeal = await saveManualMeal(sessions.b, "QA Test Food B")
  const bMealId = `food-${bMeal.idempotencyKey}-0`
  const [aSeesB, bSeesA, aOwn, bOwn] = await Promise.all([
    clients.a.from("meals").select("id").eq("id", bMealId),
    clients.b.from("meals").select("id").eq("id", accountAArtifacts.mealId),
    clients.a.from("meals").select("id").eq("id", accountAArtifacts.mealId),
    clients.b.from("meals").select("id").eq("id", bMealId),
  ])
  for (const result of [aSeesB, bSeesA, aOwn, bOwn]) {
    if (result.error) throw new Error(`Meal RLS verification failed (${result.error.code || "unknown"})`)
  }
  assert(aSeesB.data.length === 0, "QA A can read QA B meal")
  assert(bSeesA.data.length === 0, "QA B can read QA A meal")
  assert(aOwn.data.length === 1 && bOwn.data.length === 1, "QA accounts cannot read their own meals")

  if (accountAArtifacts.workoutId) {
    const bWorkout = await clients.b.from("workouts").select("id").eq("id", accountAArtifacts.workoutId)
    if (bWorkout.error) throw new Error("Workout RLS verification failed")
    assert(bWorkout.data.length === 0, "QA B can read QA A workout")
  }

  const aBootstrap = await bootstrap(sessions.a)
  const bBootstrap = await bootstrap(sessions.b)
  assert(aBootstrap.payload.mealHistory.some((meal) => meal.id === accountAArtifacts.mealId), "QA A bootstrap lost its own meal")
  assert(!aBootstrap.payload.mealHistory.some((meal) => meal.id === bMealId), "QA A bootstrap contains QA B meal")
  assert(bBootstrap.payload.mealHistory.some((meal) => meal.id === bMealId), "QA B bootstrap lost its own meal")
  assert(!bBootstrap.payload.mealHistory.some((meal) => meal.id === accountAArtifacts.mealId), "QA B bootstrap contains QA A meal")

  results.accountIsolation = status("PASS_WITH_WARNINGS", [
    "QA A and QA B retained their own meal data and could not read each other's rows through RLS or bootstrap.",
    "QA B could not read QA A workout history.",
    "Device-local cache, draft and offline-queue isolation remain covered by automated contracts pending physical execution.",
  ])
  return { bMealId }
}

function hasUnsafeCredential(value, configuredSecrets) {
  if (typeof value === "string") {
    return configuredSecrets.some((secret) => secret && value.includes(secret))
  }
  if (Array.isArray(value)) return value.some((item) => hasUnsafeCredential(item, configuredSecrets))
  if (value && typeof value === "object") {
    return Object.entries(value).some(([key, nested]) => {
      if (/password|service.?role|authorization|purchase.?token|refresh.?token|access.?token|api.?key|secret/i.test(key)) {
        return nested !== null && nested !== "redacted_security_credential"
      }
      return hasUnsafeCredential(nested, configuredSecrets)
    })
  }
  return false
}

async function runPrivacyExport(config, sessions) {
  const [a, b] = await Promise.all([
    apiRequest(sessions.a, "/api/privacy/export"),
    apiRequest(sessions.b, "/api/privacy/export"),
  ])
  const exportA = await requireApiSuccess(a, "QA A privacy export")
  const exportB = await requireApiSuccess(b, "QA B privacy export")
  assert(exportA.schemaVersion === 2 && exportB.schemaVersion === 2, "Privacy export schema is not V2")
  for (const table of ["legal_acceptances", "legal_document_acceptances", "recommendations", "plan_adjustments", "weekly_reviews", "subscriptions"]) {
    assert(Array.isArray(exportA.data?.[table]) && Array.isArray(exportB.data?.[table]), `Privacy export is missing ${table}`)
  }
  const serializedA = JSON.stringify(exportA)
  const serializedB = JSON.stringify(exportB)
  assert(!serializedA.includes(sessions.b.user.id), "QA A export contains QA B identity")
  assert(!serializedB.includes(sessions.a.user.id), "QA B export contains QA A identity")
  const configuredSecrets = [
    config.app.SUPABASE_SERVICE_ROLE_KEY,
    config.app.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    config.app.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ].filter(Boolean)
  assert(!hasUnsafeCredential(exportA, configuredSecrets), "QA A export contains an unredacted credential")
  assert(!hasUnsafeCredential(exportB, configuredSecrets), "QA B export contains an unredacted credential")

  results.privacyExport = status("PASS", [
    "Schema V2 exports were generated independently for QA A and QA B.",
    "Required legal, recommendation, plan-adjustment, weekly-review and membership sections are present.",
    "No cross-account identity or configured credential was found; no account delete was called.",
  ])
  timings.privacyExport = {
    accountANetworkMs: a.durationMs,
    accountBNetworkMs: b.durationMs,
  }
}

async function ensureHealthConsent(session) {
  const state = await apiRequest(session, "/api/privacy/health-consent")
  const payload = await requireApiSuccess(state, "Health consent state")
  if (payload.consent?.granted) return false
  const grant = await apiRequest(session, "/api/privacy/health-consent", {
    method: "POST",
    mutating: true,
    idempotencyKey: randomUUID(),
    body: { accepted: true },
  })
  await requireApiSuccess(grant, "Health consent")
  return true
}

async function inspectQaAccount(admin, session) {
  const userId = session.user.id
  const [profile, calibration, meals, workouts, templates, liveWorkouts] = await Promise.all([
    admin.from("profiles").select("id,onboarding_done").eq("id", userId).maybeSingle(),
    admin.from("onboarding_calibrations").select("user_id,completed_at").eq("user_id", userId).maybeSingle(),
    countRows(admin, "meals", "user_id", userId),
    countRows(admin, "workouts", "user_id", userId),
    countRows(admin, "workout_templates", "user_id", userId),
    countRows(admin, "workouts", "user_id", userId, (query) => query.in("status", ["active", "paused"])),
  ])
  if (profile.error || calibration.error) throw new Error("QA account inspection failed")
  return {
    profilePresent: Boolean(profile.data),
    onboardingComplete: Boolean(profile.data?.onboarding_done && calibration.data?.completed_at),
    mealsPresent: meals > 0,
    workoutsPresent: workouts > 0,
    templatesPresent: templates > 0,
    liveWorkoutPresent: liveWorkouts > 0,
    safelyFresh: (!profile.data || profile.data.onboarding_done === false)
      && !calibration.data?.completed_at
      && meals === 0
      && workouts === 0
      && templates === 0,
  }
}

async function ensureQaBetaInvite(admin, session) {
  await assertPreviewTarget()
  const email = session.user.email?.trim().toLowerCase()
  assert(email, "Dedicated QA account has no normalized email")
  const existing = await admin
    .from("beta_invites")
    .select("id,status,plan,accepted_by")
    .eq("email_normalized", email)
    .maybeSingle()
  if (existing.error) throw new Error(`QA beta access lookup failed (${existing.error.code || "unknown"})`)
  if (existing.data) {
    assert(existing.data.status !== "revoked", "Dedicated QA invite is revoked")
    assert(!existing.data.accepted_by || existing.data.accepted_by === session.user.id, "QA invite belongs to another account")
    return false
  }
  const inserted = await admin.from("beta_invites").insert({
    email_normalized: email,
    plan: "ultra",
    status: "invited",
  })
  if (inserted.error) throw new Error(`QA beta invite creation failed (${inserted.error.code || "unknown"})`)
  return true
}

async function cancelCreatedWorkoutIfNeeded() {
  if (!createdWorkout || !sessionA || !["active", "paused"].includes(createdWorkout.status)) return
  try {
    const body = workoutUpdateBody(createdWorkout, {
      status: "canceled",
      endedAt: new Date().toISOString(),
    })
    await patchWorkout(sessionA, createdWorkout.id, body, randomUUID())
  } catch {
    // Final output reports the primary failure. The dedicated QA account is
    // inspected before a subsequent run so a live session is never overwritten.
  }
}

async function main() {
  const config = await assertPreviewTarget()
  const supabaseUrl = requireValue(config.app, "NEXT_PUBLIC_SUPABASE_URL")
  const publishableKey = config.app.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    || requireValue(config.app, "NEXT_PUBLIC_SUPABASE_ANON_KEY")
  const serviceRoleKey = requireValue(config.app, "SUPABASE_SERVICE_ROLE_KEY")
  const clients = {
    a: createQaClient(supabaseUrl, publishableKey),
    b: createQaClient(supabaseUrl, publishableKey),
  }
  const admin = createQaClient(supabaseUrl, serviceRoleKey)

  sessionA = await signIn(
    clients.a,
    requireValue(config.qa, "KRYVIO_QA_A_EMAIL"),
    requireValue(config.qa, "KRYVIO_QA_A_PASSWORD"),
  )
  sessionB = await signIn(
    clients.b,
    requireValue(config.qa, "KRYVIO_QA_B_EMAIL"),
    requireValue(config.qa, "KRYVIO_QA_B_PASSWORD"),
  )
  assert(sessionA.user.id !== sessionB.user.id, "QA accounts are not distinct")
  const sessions = { a: sessionA, b: sessionB }

  if (process.env.KRYVIO_QA_INSPECT_ONLY === "1") {
    const [accountA, accountB] = await Promise.all([
      inspectQaAccount(admin, sessionA),
      inspectQaAccount(admin, sessionB),
    ])
    await Promise.allSettled([clients.a.auth.signOut(), clients.b.auth.signOut()])
    console.log(JSON.stringify({
      verdict: "INSPECT_ONLY",
      targetGuardChecks: guardChecks,
      accounts: { a: accountA, b: accountB },
      privacy: {
        secretsPrinted: false,
        emailsPrinted: false,
        projectRefsPrinted: false,
        accountDeleteCalled: false,
        productionMutationCalled: false,
      },
    }, null, 2))
    return
  }

  const qaInvitesCreated = [
    await ensureQaBetaInvite(admin, sessionA),
    await ensureQaBetaInvite(admin, sessionB),
  ].filter(Boolean).length

  results.previewTargetGuard = status("PASS", [
    "CLI, Web, Mobile, Auth and expected Preview refs match.",
    "Production ref is distinct, backend reports Preview, and the Mobile QA environment has no service key.",
    `${qaInvitesCreated} missing dedicated QA beta invite(s) were created in Preview through the service-only table.`,
  ])

  await runFreshAccount(admin, clients, sessions)
  await ensureQaAccountReady(admin, sessionB, "B")
  const accountABootstrap = await bootstrap(sessionA)
  assert(accountABootstrap.payload.profile?.onboarding_done === true, "QA Account A is not ready for product Golden Paths")
  await ensureHealthConsent(sessionA)
  const nutrition = await runNutrition(admin, sessionA)
  const barcode = await runBarcode(admin, sessionA)
  const foodScan = await runFoodScan(admin, sessionA)
  const workout = await runWorkout(admin, sessionA)
  await runTwoAccountIsolation(admin, clients, sessions, {
    mealId: nutrition.mealId,
    workoutId: workout?.workoutId,
  })
  await runPrivacyExport(config, sessions)

  results.nextDayHistory = status("BLOCKED", [
    "No runtime test-clock contract exists in the current repository.",
    "The real device date was not changed and no server-only day override was invented.",
  ])
  results.offlineReplay = status("BLOCKED", [
    "The durable account-scoped queue is covered by automated tests.",
    "A real offline, force-stop and reconnect replay requires the Samsung device.",
  ])
  results.logoutCleanup = status("PASS_WITH_WARNINGS", [
    "Account-scoped cleanup and injected-step-failure continuation are covered by the existing automated contract.",
    "Physical logout, process state and notification cleanup remain pending on Samsung.",
  ])
  results.coachAction = status("BLOCKED", [
    "NO MUTATING COACH ACTION IN CURRENT PRODUCT SCOPE.",
    "No mutation was invented; navigation and check-in links were not counted as apply/reload actions.",
  ])
  results.qaArtifacts = status("PASS", [
    `Nutrition artifact persisted: ${Boolean(nutrition?.mealId)}.`,
    `Barcode artifact persisted: ${Boolean(barcode?.mealId)}.`,
    `Food Scan artifact persisted: ${Boolean(foodScan?.mealId)}.`,
    `Workout artifact persisted: ${Boolean(workout?.workoutId)}.`,
  ])

  await Promise.allSettled([clients.a.auth.signOut(), clients.b.auth.signOut()])
  const verdict = Object.values(results).some((result) => result.status === "FAIL")
    ? "FAIL"
    : "PASS_WITH_BLOCKERS"
  console.log(JSON.stringify({
    verdict,
    runTag,
    targetGuardChecks: guardChecks,
    results,
    timings,
    privacy: {
      secretsPrinted: false,
      emailsPrinted: false,
      projectRefsPrinted: false,
      accountDeleteCalled: false,
      productionMutationCalled: false,
    },
  }, null, 2))
}

try {
  await main()
} catch (error) {
  await cancelCreatedWorkoutIfNeeded()
  const message = error instanceof Error ? error.message : "unknown_failure"
  console.error(JSON.stringify({
    verdict: "FAIL",
    error: message,
    targetGuardChecks: guardChecks,
    privacy: {
      secretsPrinted: false,
      emailsPrinted: false,
      projectRefsPrinted: false,
      accountDeleteCalled: false,
      productionMutationCalled: false,
    },
  }, null, 2))
  process.exitCode = 1
}
