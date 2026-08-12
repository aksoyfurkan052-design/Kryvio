import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import {
  adaptiveTrainingPlanFromSnapshot,
  trainingApiFailure,
  trainingProfileFromSnapshot,
  trainingReceiptFromRow,
  trainingSetupReplay,
  trainingSetupRequestSchema,
  trainingSetupRpcInput,
} from "@/lib/adaptiveTrainingServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { deriveTrainingProfileFromOnboarding, parseTrainingOnboardingSnapshot } from "@kryvio/core"
import { materializePlanVersionChangedV1 } from "@/lib/intelligenceCanonicalEventsServer"
import { resolveIntelligenceV1Runtime } from "@/lib/intelligenceV1Server"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) return nativeJson(request, { error: "environment_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })

  const [profileResult, planResult, receiptResult, historyResult, onboardingResult] = await Promise.all([
    admin.from("training_profiles").select("*").eq("user_id", auth.user.id).eq("environment_key", environment).eq("status", "active").maybeSingle(),
    admin.from("training_plan_versions").select("*").eq("user_id", auth.user.id).eq("environment_key", environment).eq("status", "active").maybeSingle(),
    admin.from("training_setup_receipts").select("*").eq("user_id", auth.user.id).eq("environment_key", environment).maybeSingle(),
    admin.from("training_plan_versions").select("id,plan_version,status,created_at").eq("user_id", auth.user.id).eq("environment_key", environment).order("plan_version", { ascending: false }).limit(20),
    admin.from("onboarding_calibrations").select("answers").eq("user_id", auth.user.id).maybeSingle(),
  ])
  const failureResult = [profileResult, planResult, receiptResult, historyResult, onboardingResult].find((result) => result.error)
  if (failureResult?.error) {
    const failure = trainingApiFailure(failureResult.error)
    if (failure.error === "adaptive_training_contract_unavailable") {
      return nativeJson(request, { profile: null, activePlan: null, receipt: null, planHistory: [], schemaAvailable: false, traceId: guard.context.traceId })
    }
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  try {
    const storedProfile = profileResult.data ? trainingProfileFromSnapshot(profileResult.data.profile_snapshot) : null
    const onboarding = parseTrainingOnboardingSnapshot(onboardingResult.data?.answers)
    const prefillProfile = !storedProfile && onboarding
      ? deriveTrainingProfileFromOnboarding(onboarding, {
          accountId: auth.user.id,
          environment,
          requestId: guard.context.requestId,
          idempotencyKey: guard.context.requestId,
        })
      : null
    return nativeJson(request, {
      profile: storedProfile ?? prefillProfile,
      activePlan: planResult.data ? adaptiveTrainingPlanFromSnapshot(planResult.data.output_snapshot) : null,
      receipt: receiptResult.data ? trainingReceiptFromRow(receiptResult.data) : null,
      planHistory: (historyResult.data ?? []).map((row) => ({ id: row.id, planVersion: row.plan_version, status: row.status, createdAt: row.created_at })),
      schemaAvailable: true,
      traceId: guard.context.traceId,
    })
  } catch {
    return nativeJson(request, { error: "adaptive_training_contract_invalid", traceId: guard.context.traceId }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 16_384, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = trainingSetupRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_training_setup", traceId: guard.context.traceId }, { status: 400 })
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) return nativeJson(request, { error: "environment_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })

  const loadExistingReplay = async () => {
    const profile = await admin.from("training_profiles")
      .select("id,profile_snapshot")
      .eq("user_id", auth.user.id)
      .eq("environment_key", environment)
      .eq("idempotency_key", guard.context.requestId)
      .maybeSingle()
    if (profile.error) return { error: profile.error, replay: undefined }
    if (!profile.data) return { error: null, replay: undefined }
    const plan = await admin.from("training_plan_versions")
      .select("id,plan_version,output_snapshot,created_at,status")
      .eq("user_id", auth.user.id)
      .eq("environment_key", environment)
      .eq("training_profile_id", profile.data.id)
      .order("plan_version", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (plan.error || !plan.data) return { error: plan.error ?? new Error("training_plan_missing"), replay: undefined }
    try {
      return {
        error: null,
        planRow: plan.data as Record<string, unknown>,
        replay: trainingSetupReplay({
          requestId: guard.context.requestId,
          request: parsed.data,
          profileSnapshot: profile.data.profile_snapshot,
          planSnapshot: plan.data.output_snapshot,
        }),
      }
    } catch (error) {
      return { error, replay: undefined }
    }
  }
  const existing = await loadExistingReplay()
  if (existing.error) {
    const failure = trainingApiFailure(existing.error)
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  if (existing.replay === null) return nativeJson(request, { error: "idempotency_conflict", traceId: guard.context.traceId }, { status: 409 })
  if (existing.replay) {
    try {
      await materializeSetupPlanV1(admin, auth.user.id, environment, existing.planRow, guard.context.requestId, auth.timeZone)
    } catch {
      return nativeJson(request, { error: "intelligence_materialization_pending", traceId: guard.context.traceId }, { status: 503 })
    }
    return nativeJson(request, { ...existing.replay, traceId: guard.context.traceId })
  }

  const current = await admin.from("training_plan_versions").select("plan_version").eq("user_id", auth.user.id).eq("environment_key", environment).eq("status", "active").maybeSingle()
  if (current.error) {
    const failure = trainingApiFailure(current.error)
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  let generated
  try {
    generated = trainingSetupRpcInput({
      userId: auth.user.id,
      environment,
      requestId: guard.context.requestId,
      request: parsed.data,
      currentPlanVersion: Number(current.data?.plan_version ?? 0),
    })
  } catch {
    return nativeJson(request, { error: "invalid_training_setup", traceId: guard.context.traceId }, { status: 400 })
  }
  const result = await admin.rpc("v53_complete_training_setup", generated.rpc)
  if (result.error || !result.data) {
    const failure = trainingApiFailure(result.error)
    if (failure.error === "idempotency_conflict") {
      const raced = await loadExistingReplay()
      if (!raced.error && raced.replay) return nativeJson(request, { ...raced.replay, traceId: guard.context.traceId })
    }
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  const persistedPlan = await admin.from("training_plan_versions")
    .select("id,plan_version,output_snapshot,created_at,status")
    .eq("user_id", auth.user.id).eq("environment_key", environment)
    .eq("plan_version", Number((result.data as { planVersion?: unknown }).planVersion ?? generated.plan.version))
    .maybeSingle()
  if (persistedPlan.error || !persistedPlan.data) return nativeJson(request, { error: "adaptive_training_contract_invalid", traceId: guard.context.traceId }, { status: 503 })
  try {
    await materializeSetupPlanV1(admin, auth.user.id, environment, persistedPlan.data as Record<string, unknown>, guard.context.requestId, auth.timeZone)
  } catch {
    return nativeJson(request, { error: "intelligence_materialization_pending", traceId: guard.context.traceId }, { status: 503 })
  }
  return nativeJson(request, {
    profile: generated.profile,
    activePlan: { ...generated.plan, version: Number((result.data as { planVersion?: unknown }).planVersion ?? generated.plan.version) },
    receipt: {
      userId: auth.user.id,
      environment,
      setupVersion: generated.profile.setupVersion,
      completedAt: generated.profile.updatedAt,
      skippedAt: null,
      source: parsed.data.source,
      planVersion: Number((result.data as { planVersion?: unknown }).planVersion ?? generated.plan.version),
      currentPhase: "completed",
      draftSnapshot: null,
    },
    replayed: Boolean((result.data as { replayed?: unknown }).replayed),
    targetChanged: false,
    traceId: guard.context.traceId,
  })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, POST, OPTIONS")
}

async function materializeSetupPlanV1(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string,
  environment: NonNullable<ReturnType<typeof resolveRuntimeUsageEnvironment>>,
  planRow: Record<string, unknown> | undefined,
  requestId: string,
  timeZone: string,
) {
  const runtime = resolveIntelligenceV1Runtime()
  if (!runtime || runtime !== environment) return null
  if (!planRow) throw new Error("training_plan_missing")
  return materializePlanVersionChangedV1({ admin, userId, environment, planRow, requestId, timeZone })
}
