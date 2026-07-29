import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { performance } from "node:perf_hooks"
import { createClient } from "@supabase/supabase-js"

const root = resolve(import.meta.dirname, "..")
const apiBase = String(process.env.KRYVIO_QA_API_URL || "http://127.0.0.1:3010").replace(/\/$/, "")
const timeZone = "Europe/Vienna"
const expectedMigrationVersion = "20260729120000"
const results = {
  targetGuard: false,
  proposal: false,
  explicitConfirmation: false,
  apply: false,
  appliedReload: false,
  applyReplay: false,
  undo: false,
  undoneReload: false,
  undoReplay: false,
  accountIsolation: false,
  auditHistory: false,
  resultVersion: false,
  cleanup: false,
}
const timings = {}
let guardChecks = 0
let config
let admin
let clientA
let clientB
let sessionA
let sessionB
let userAId
let userBId
let dayKey
let monthKey
let recommendationId
let coachRequestId
let proposalId
let responseProposalIds = []
let originalProfile
let originalExpenditure
let originalRecommendations = []
let originalUsage
let fixturePrepared = false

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
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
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

function assert(condition, code) {
  if (!condition) throw new Error(code)
}

function assertNoError(result, operation) {
  if (!result.error) return result
  throw new Error(`${operation}_failed:${result.error.code || "unknown"}`)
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

async function loadConfiguration() {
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
  const current = await loadConfiguration()
  const expected = required(current.qa, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF")
  const refs = [
    required(current.app, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF"),
    projectRef(required(current.app, "NEXT_PUBLIC_SUPABASE_URL")),
    projectRef(required(current.mobile, "VITE_SUPABASE_URL")),
    current.cliRef,
  ]
  assert(refs.every((value) => value === expected), "target_not_confirmed_preview")
  assert(
    projectRef(required(current.production, "NEXT_PUBLIC_SUPABASE_URL")) !== expected,
    "production_target_matches_preview",
  )
  assert(!("SUPABASE_SERVICE_ROLE_KEY" in current.mobile), "mobile_service_role_exposure")
  const runtime = await fetch(`${apiBase}/api/env-check`, { cache: "no-store" })
  const payload = await runtime.json().catch(() => null)
  assert(runtime.ok && payload?.previewTargetConfirmed === true, "runtime_target_not_confirmed_preview")
  guardChecks += 1
  return current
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

async function signIn(client, email, password) {
  await assertPreviewTarget()
  const result = await client.auth.signInWithPassword({ email, password })
  if (result.error || !result.data.session || !result.data.user) {
    throw new Error(`qa_sign_in_failed:${result.error?.code || "missing_session"}`)
  }
  return result.data.session
}

function requestHeaders(session, extra = {}) {
  return {
    Authorization: `Bearer ${session.access_token}`,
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
    timeoutMs = 45_000,
  } = options
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const startedAt = performance.now()
  try {
    const response = await fetch(`${apiBase}${path}`, {
      method,
      headers: requestHeaders(session, {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      }),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal,
    })
    return {
      ok: response.ok,
      status: response.status,
      payload: await response.json().catch(() => null),
      durationMs: Math.round((performance.now() - startedAt) * 10) / 10,
    }
  } finally {
    clearTimeout(timer)
  }
}

async function requireApiSuccess(result, operation) {
  if (result.ok) return result.payload
  const code = typeof result.payload?.error === "string" ? result.payload.error : "request_failed"
  throw new Error(`${operation}_failed:${result.status}:${code}`)
}

async function profileCalories() {
  const result = assertNoError(
    await admin.from("profiles").select("calories_target").eq("id", userAId).single(),
    "profile_reload",
  )
  return Number(result.data.calories_target)
}

async function prepareFixture() {
  await assertPreviewTarget()
  const [profile, recommendations, expenditure, usage] = await Promise.all([
    admin.from("profiles").select("age,calories_target").eq("id", userAId).single(),
    admin.from("recommendations").select("id,rank").eq("user_id", userAId).eq("date_key", dayKey).eq("state", "active").order("rank"),
    admin.from("energy_expenditure_states").select("*").eq("user_id", userAId).eq("date_key", dayKey).maybeSingle(),
    admin.from("ai_usage").select("user_id,month_key,messages_used,scans_used,updated_at").eq("user_id", userAId).eq("month_key", monthKey).maybeSingle(),
  ])
  assertNoError(profile, "profile_snapshot")
  assertNoError(recommendations, "recommendation_snapshot")
  assertNoError(expenditure, "expenditure_snapshot")
  assertNoError(usage, "usage_snapshot")
  originalProfile = profile.data
  originalRecommendations = recommendations.data ?? []
  originalExpenditure = expenditure.data ?? null
  originalUsage = usage.data ?? null
  fixturePrepared = true
  assert(Number(originalProfile.age) >= 18, "qa_account_not_adult")
  const before = Number(originalProfile.calories_target)
  assert(Number.isInteger(before) && before >= 1200 && before <= 5000, "qa_calorie_target_invalid")
  const delta = before + 40 <= 5000 ? 40 : -40
  assert(before + delta >= 1200 && before + delta <= 5000, "qa_calorie_delta_invalid")

  for (let index = 0; index < originalRecommendations.length; index += 1) {
    assertNoError(
      await admin.from("recommendations").update({ rank: 1000 + index }).eq("id", originalRecommendations[index].id).eq("user_id", userAId),
      "recommendation_rank_fixture",
    )
  }

  recommendationId = randomUUID()
  coachRequestId = randomUUID()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000)
  assertNoError(await admin.from("recommendations").insert({
    id: recommendationId,
    user_id: userAId,
    date_key: dayKey,
    category: "nutrition",
    title_key: "qa.coach.calorie_target",
    summary_key: "qa.coach.calorie_target.summary",
    evidence: [],
    missing_signals: [],
    confidence: 0.9,
    relevance: 0.95,
    urgency: 0.8,
    actionability: 0.95,
    safety: false,
    priority_score: 95,
    rank: 1,
    state: "active",
    primary_action: { type: "open_nutrition", route: "/nutrition" },
    secondary_action: null,
    generated_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    rule_version: "qa-coach-nutrition-v1",
    model_version: null,
    resolution: null,
    resolved_at: null,
    idempotency_key: randomUUID(),
    source_event: "bootstrap",
  }), "recommendation_fixture")

  const expenditureValues = {
    status: "adapting",
    estimated_tdee: 2400 + delta,
    previous_tdee: 2400,
    trend_weight_kg: null,
    trend_rate_kg_per_day: null,
    confidence: "medium",
    coverage: 0.8,
    weight_days: 10,
    complete_nutrition_days: 10,
    elapsed_days: 14,
    reasons: ["synthetic_preview_coach_action"],
    algorithm_version: "v42.1",
    calculated_at: now.toISOString(),
  }
  if (originalExpenditure) {
    assertNoError(
      await admin.from("energy_expenditure_states").update(expenditureValues).eq("id", originalExpenditure.id).eq("user_id", userAId),
      "expenditure_fixture_update",
    )
  } else {
    assertNoError(await admin.from("energy_expenditure_states").insert({
      user_id: userAId,
      date_key: dayKey,
      ...expenditureValues,
    }), "expenditure_fixture_insert")
  }
  return { before, after: before + delta, delta }
}

async function restoreFixture() {
  if (!admin || !userAId) return
  await assertPreviewTarget()
  const cleanupErrors = []
  const attempt = async (operation, task) => {
    try {
      assertNoError(await task(), operation)
    } catch (error) {
      cleanupErrors.push(error instanceof Error ? error.message : `${operation}_failed`)
    }
  }

  if (originalProfile?.calories_target !== undefined) {
    await attempt("profile_cleanup", () => admin.from("profiles")
      .update({ calories_target: originalProfile.calories_target })
      .eq("id", userAId))
  }
  if (coachRequestId) {
    await attempt("adjustment_cleanup", () => admin.from("plan_adjustments")
      .delete()
      .eq("user_id", userAId)
      .eq("idempotency_key", coachRequestId))
  }
  if (responseProposalIds.length) {
    await attempt("proposal_cleanup", () => admin.from("coach_action_proposals")
      .delete()
      .eq("user_id", userAId)
      .in("id", responseProposalIds))
  }
  if (recommendationId) {
    await attempt("recommendation_cleanup", () => admin.from("recommendations")
      .delete()
      .eq("user_id", userAId)
      .eq("id", recommendationId))
  }
  for (const recommendation of originalRecommendations) {
    await attempt("recommendation_rank_cleanup", () => admin.from("recommendations")
      .update({ rank: recommendation.rank })
      .eq("id", recommendation.id)
      .eq("user_id", userAId))
  }
  if (fixturePrepared) {
    if (originalExpenditure) {
      const {
        id: _id,
        user_id: _userId,
        created_at: _createdAt,
        updated_at: _updatedAt,
        ...restorable
      } = originalExpenditure
      await attempt("expenditure_cleanup_restore", () => admin.from("energy_expenditure_states")
        .update(restorable)
        .eq("id", originalExpenditure.id)
        .eq("user_id", userAId))
    } else {
      await attempt("expenditure_cleanup_delete", () => admin.from("energy_expenditure_states")
        .delete()
        .eq("user_id", userAId)
        .eq("date_key", dayKey))
    }
  }
  if (coachRequestId) {
    await attempt("usage_event_cleanup", () => admin.from("ai_usage_events")
      .delete()
      .eq("user_id", userAId)
      .eq("environment_key", "preview")
      .eq("request_id", coachRequestId))
    if (originalUsage) {
      await attempt("usage_cleanup_restore", () => admin.from("ai_usage").upsert(originalUsage, {
        onConflict: "user_id,month_key",
      }))
    } else {
      await attempt("usage_cleanup_delete", () => admin.from("ai_usage")
        .delete()
        .eq("user_id", userAId)
        .eq("month_key", monthKey))
    }
  }
  if (cleanupErrors.length) throw new Error(`cleanup_failed:${cleanupErrors.join(",")}`)

  const [profile, proposalCount, adjustmentCount, recommendationCount] = await Promise.all([
    admin.from("profiles").select("calories_target").eq("id", userAId).single(),
    responseProposalIds.length
      ? admin.from("coach_action_proposals").select("id", { count: "exact", head: true }).eq("user_id", userAId).in("id", responseProposalIds)
      : Promise.resolve({ count: 0, error: null }),
    coachRequestId
      ? admin.from("plan_adjustments").select("id", { count: "exact", head: true }).eq("user_id", userAId).eq("idempotency_key", coachRequestId)
      : Promise.resolve({ count: 0, error: null }),
    recommendationId
      ? admin.from("recommendations").select("id", { count: "exact", head: true }).eq("user_id", userAId).eq("id", recommendationId)
      : Promise.resolve({ count: 0, error: null }),
  ])
  assertNoError(profile, "cleanup_profile_verify")
  assertNoError(proposalCount, "cleanup_proposal_verify")
  assertNoError(adjustmentCount, "cleanup_adjustment_verify")
  assertNoError(recommendationCount, "cleanup_recommendation_verify")
  assert(Number(profile.data.calories_target) === Number(originalProfile.calories_target), "cleanup_profile_mismatch")
  assert(proposalCount.count === 0, "cleanup_proposal_remaining")
  assert(adjustmentCount.count === 0, "cleanup_adjustment_remaining")
  assert(recommendationCount.count === 0, "cleanup_recommendation_remaining")
  results.cleanup = true
}

async function main() {
  config = await assertPreviewTarget()
  const supabaseUrl = required(config.app, "NEXT_PUBLIC_SUPABASE_URL")
  const publishableKey = config.app.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    || required(config.app, "NEXT_PUBLIC_SUPABASE_ANON_KEY")
  const serviceRoleKey = required(config.app, "SUPABASE_SERVICE_ROLE_KEY")
  clientA = createQaClient(supabaseUrl, publishableKey)
  clientB = createQaClient(supabaseUrl, publishableKey)
  admin = createQaClient(supabaseUrl, serviceRoleKey)
  sessionA = await signIn(
    clientA,
    required(config.qa, "KRYVIO_QA_A_EMAIL"),
    required(config.qa, "KRYVIO_QA_A_PASSWORD"),
  )
  sessionB = await signIn(
    clientB,
    required(config.qa, "KRYVIO_QA_B_EMAIL"),
    required(config.qa, "KRYVIO_QA_B_PASSWORD"),
  )
  userAId = sessionA.user.id
  userBId = sessionB.user.id
  assert(userAId !== userBId, "qa_accounts_not_distinct")
  dayKey = localDayKey()
  monthKey = dayKey.slice(0, 7)
  results.targetGuard = true

  const expected = await prepareFixture()
  const proposalResponse = await apiRequest(sessionA, "/api/ai/coach", {
    method: "POST",
    idempotencyKey: coachRequestId,
    body: {
      message: "Should today's calorie target adapt to the current expenditure estimate?",
      locale: "en",
    },
  })
  timings.proposalMs = proposalResponse.durationMs
  const proposalPayload = await requireApiSuccess(proposalResponse, "proposal")
  const productive = proposalPayload.actions?.find((action) => action.actionType === "adjust_calorie_target")
  assert(productive, "productive_proposal_missing")
  proposalId = productive.proposalId
  responseProposalIds = (proposalPayload.actions ?? []).map((action) => action.proposalId).filter(Boolean)
  assert(productive.status === "proposed", "proposal_status_invalid")
  assert(productive.requiresConfirmation === true, "proposal_confirmation_missing")
  assert(Number(productive.payload?.before) === expected.before, "proposal_before_mismatch")
  assert(Number(productive.payload?.after) === expected.after, "proposal_after_mismatch")
  assert(await profileCalories() === expected.before, "proposal_mutated_profile_before_confirmation")
  results.proposal = true
  results.explicitConfirmation = true

  const [bRead, bResolve, bUndo] = await Promise.all([
    clientB.from("coach_action_proposals").select("id").eq("id", proposalId),
    apiRequest(sessionB, `/api/coach/actions/${proposalId}/resolve`, {
      method: "POST",
      idempotencyKey: randomUUID(),
      body: { status: "accepted" },
    }),
    apiRequest(sessionB, `/api/coach/actions/${proposalId}/undo`, {
      method: "POST",
      idempotencyKey: randomUUID(),
      body: {},
    }),
  ])
  assertNoError(bRead, "account_b_proposal_read")
  assert((bRead.data ?? []).length === 0, "account_b_read_foreign_proposal")
  assert(bResolve.status === 404 && bResolve.payload?.error === "proposal_not_found", "account_b_resolve_not_isolated")
  assert(bUndo.status === 404 && bUndo.payload?.error === "proposal_not_found", "account_b_undo_not_isolated")
  assert(await profileCalories() === expected.before, "account_b_mutated_account_a")
  results.accountIsolation = true

  await assertPreviewTarget()
  const applyRequestId = randomUUID()
  const applyResponse = await apiRequest(sessionA, `/api/coach/actions/${proposalId}/resolve`, {
    method: "POST",
    idempotencyKey: applyRequestId,
    body: { status: "accepted" },
  })
  timings.applyMs = applyResponse.durationMs
  const applied = await requireApiSuccess(applyResponse, "apply")
  assert(applied.status === "applied" && applied.replayed === false, "apply_result_invalid")
  assert(applied.resultVersion === 1, "apply_result_version_invalid")
  assert(await profileCalories() === expected.after, "apply_profile_value_mismatch")
  results.apply = true

  const appliedReloadResponse = await apiRequest(sessionA, "/api/app/bootstrap")
  timings.appliedReloadMs = appliedReloadResponse.durationMs
  const appliedReload = await requireApiSuccess(appliedReloadResponse, "applied_reload")
  const appliedReloadProposal = appliedReload.coachProposals?.find((row) => row.id === proposalId)
  assert(Number(appliedReload.profile?.calories_target) === expected.after, "applied_reload_profile_mismatch")
  assert(appliedReloadProposal?.status === "applied" && Number(appliedReloadProposal?.result_version) === 1, "applied_reload_state_mismatch")
  results.appliedReload = true

  const appliedAudit = assertNoError(
    await admin.from("coach_action_proposals")
      .select("status,result_version,applied_request_id,undone_request_id,applied_at,undone_at")
      .eq("id", proposalId)
      .eq("user_id", userAId)
      .single(),
    "applied_audit",
  )
  const appliedAdjustments = assertNoError(
    await admin.from("plan_adjustments")
      .select("status,previous_value,proposed_value,idempotency_key")
      .eq("user_id", userAId)
      .eq("idempotency_key", coachRequestId),
    "applied_adjustment",
  )
  assert(appliedAdjustments.data.length === 1, "apply_adjustment_count_invalid")
  assert(appliedAdjustments.data[0].status === "accepted", "apply_adjustment_status_invalid")
  assert(appliedAudit.data.applied_request_id === applyRequestId, "apply_request_audit_mismatch")

  const applyReplayResponse = await apiRequest(sessionA, `/api/coach/actions/${proposalId}/resolve`, {
    method: "POST",
    idempotencyKey: applyRequestId,
    body: { status: "accepted" },
  })
  const applyReplay = await requireApiSuccess(applyReplayResponse, "apply_replay")
  assert(applyReplay.status === "applied" && applyReplay.replayed === true, "apply_replay_result_invalid")
  assert(applyReplay.resultVersion === 1, "apply_replay_version_changed")
  assert(await profileCalories() === expected.after, "apply_replay_mutated_profile")
  const applyReplayAdjustments = assertNoError(
    await admin.from("plan_adjustments").select("id", { count: "exact", head: true })
      .eq("user_id", userAId)
      .eq("idempotency_key", coachRequestId),
    "apply_replay_adjustment",
  )
  assert(applyReplayAdjustments.count === 1, "apply_replay_created_duplicate")
  results.applyReplay = true

  await assertPreviewTarget()
  const undoRequestId = randomUUID()
  const undoResponse = await apiRequest(sessionA, `/api/coach/actions/${proposalId}/undo`, {
    method: "POST",
    idempotencyKey: undoRequestId,
    body: {},
  })
  timings.undoMs = undoResponse.durationMs
  const undone = await requireApiSuccess(undoResponse, "undo")
  assert(undone.status === "undone" && undone.replayed === false, "undo_result_invalid")
  assert(undone.resultVersion === 2, "undo_result_version_invalid")
  assert(await profileCalories() === expected.before, "undo_did_not_restore_exact_value")
  results.undo = true

  const undoneReloadResponse = await apiRequest(sessionA, "/api/app/bootstrap")
  timings.undoneReloadMs = undoneReloadResponse.durationMs
  const undoneReload = await requireApiSuccess(undoneReloadResponse, "undone_reload")
  const undoneReloadProposal = undoneReload.coachProposals?.find((row) => row.id === proposalId)
  assert(Number(undoneReload.profile?.calories_target) === expected.before, "undone_reload_profile_mismatch")
  assert(undoneReloadProposal?.status === "undone" && Number(undoneReloadProposal?.result_version) === 2, "undone_reload_state_mismatch")
  results.undoneReload = true

  const undoReplayResponse = await apiRequest(sessionA, `/api/coach/actions/${proposalId}/undo`, {
    method: "POST",
    idempotencyKey: undoRequestId,
    body: {},
  })
  const undoReplay = await requireApiSuccess(undoReplayResponse, "undo_replay")
  assert(undoReplay.status === "undone" && undoReplay.replayed === true, "undo_replay_result_invalid")
  assert(undoReplay.resultVersion === 2, "undo_replay_version_changed")
  assert(await profileCalories() === expected.before, "undo_replay_mutated_profile")
  results.undoReplay = true

  const finalProposal = assertNoError(
    await admin.from("coach_action_proposals")
      .select("status,result_version,applied_request_id,undone_request_id,applied_at,undone_at")
      .eq("id", proposalId)
      .eq("user_id", userAId)
      .single(),
    "final_proposal_audit",
  )
  const finalAdjustments = assertNoError(
    await admin.from("plan_adjustments")
      .select("status,previous_value,proposed_value,idempotency_key")
      .eq("user_id", userAId)
      .eq("idempotency_key", coachRequestId),
    "final_adjustment_audit",
  )
  assert(finalProposal.data.status === "undone", "final_proposal_status_invalid")
  assert(finalProposal.data.result_version === 2, "final_result_version_invalid")
  assert(finalProposal.data.applied_request_id === applyRequestId, "final_apply_request_changed")
  assert(finalProposal.data.undone_request_id === undoRequestId, "final_undo_request_changed")
  assert(Boolean(finalProposal.data.applied_at) && Boolean(finalProposal.data.undone_at), "audit_timestamps_missing")
  assert(finalAdjustments.data.length === 1 && finalAdjustments.data[0].status === "reverted", "final_adjustment_audit_invalid")
  assert(Number(finalAdjustments.data[0].previous_value?.caloriesTarget) === expected.before, "audit_before_value_mismatch")
  assert(Number(finalAdjustments.data[0].proposed_value?.caloriesTarget) === expected.after, "audit_after_value_mismatch")
  results.auditHistory = true
  results.resultVersion = true

  await restoreFixture()
  await Promise.allSettled([clientA.auth.signOut(), clientB.auth.signOut()])
  console.log(JSON.stringify({
    verdict: "PASS",
    migrationVersion: expectedMigrationVersion,
    target: "PREVIEW_CONFIRMED",
    results,
    timings,
    guardChecks,
    mutationSummary: {
      applyCount: 1,
      applyReplayCount: 1,
      undoCount: 1,
      undoReplayCount: 1,
      adjustmentRowsAtPeak: 1,
      finalResultVersion: 2,
      exactBeforeValueRestored: true,
    },
    privacy: {
      secretsPrinted: false,
      emailsPrinted: false,
      userIdsPrinted: false,
      healthValuesPrinted: false,
      productionMutationCalled: false,
      accountDeleteCalled: false,
    },
  }, null, 2))
}

try {
  await main()
} catch (error) {
  const message = error instanceof Error ? error.message : "unknown_failure"
  try {
    await restoreFixture()
  } catch {
    results.cleanup = false
  }
  await Promise.allSettled([clientA?.auth.signOut(), clientB?.auth.signOut()])
  console.error(JSON.stringify({
    verdict: "FAIL",
    error: message,
    results,
    guardChecks,
    privacy: {
      secretsPrinted: false,
      emailsPrinted: false,
      userIdsPrinted: false,
      healthValuesPrinted: false,
      productionMutationCalled: false,
      accountDeleteCalled: false,
    },
  }, null, 2))
  process.exitCode = 1
}
