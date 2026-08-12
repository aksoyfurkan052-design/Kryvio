import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import {
  bodyCompositionApiFailure,
  bodyCompositionMeasurementFromRow,
  bodyCompositionMeasurementsFromRows,
  bodyCompositionRequestSchema,
  bodyCompositionRpcInput,
} from "@/lib/bodyCompositionServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildBodyCompositionTruth } from "@/lib/bodyTrainingTruthServer"
import { rowToBodyWeight, rowToEnergyExpenditure } from "@/lib/expenditureServer"
import { validateBodyCompositionMeasurement } from "@kryvio/core"
import { materializeBodyCompositionChangedV1 } from "@/lib/intelligenceCanonicalEventsServer"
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

  const [result, profile, weight, expenditure] = await Promise.all([
    admin.from("body_composition_measurements").select("*").eq("user_id", auth.user.id).eq("environment_key", environment).order("measured_at", { ascending: false }).order("created_at", { ascending: false }).limit(100),
    auth.supabase.from("profiles").select("age,sex,height_cm,weight_kg,calories_target").eq("id", auth.user.id).maybeSingle(),
    auth.supabase.from("body_weight_entries").select("id,date_key,measured_at,weight_kg,source,source_record_id").eq("user_id", auth.user.id).order("measured_at", { ascending: false }).limit(1).maybeSingle(),
    auth.supabase.from("energy_expenditure_states").select("*").eq("user_id", auth.user.id).order("date_key", { ascending: false }).limit(1).maybeSingle(),
  ])
  if (profile.error || weight.error || expenditure.error) return nativeJson(request, { error: "body_composition_context_unavailable", traceId: guard.context.traceId }, { status: 503 })
  if (result.error) {
    const failure = bodyCompositionApiFailure(result.error)
    if (failure.error === "body_composition_contract_unavailable") {
      return nativeJson(request, {
        measurements: [],
        current: null,
        snapshot: buildBodyCompositionTruth({ schemaAvailable: false, profile: profile.data, latestWeight: weight.data ? rowToBodyWeight(weight.data) : null, currentMeasurement: null, observedExpenditure: rowToEnergyExpenditure(expenditure.data), calculatedAt: new Date().toISOString() }),
        schemaAvailable: false,
        traceId: guard.context.traceId,
      })
    }
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  try {
    const measurements = bodyCompositionMeasurementsFromRows(result.data ?? [])
    return nativeJson(request, {
      measurements,
      current: measurements[0] ?? null,
      snapshot: buildBodyCompositionTruth({ schemaAvailable: true, profile: profile.data, latestWeight: weight.data ? rowToBodyWeight(weight.data) : null, currentMeasurement: measurements[0] ?? null, observedExpenditure: rowToEnergyExpenditure(expenditure.data), calculatedAt: new Date().toISOString() }),
      schemaAvailable: true,
      traceId: guard.context.traceId,
    })
  } catch {
    return nativeJson(request, { error: "body_composition_contract_invalid", traceId: guard.context.traceId }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 4_096, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = bodyCompositionRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_body_composition", traceId: guard.context.traceId }, { status: 400 })
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) return nativeJson(request, { error: "environment_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const profile = await auth.supabase.from("profiles").select("age").eq("id", auth.user.id).maybeSingle()
  if (profile.error) return nativeJson(request, { error: "body_composition_context_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const validation = validateBodyCompositionMeasurement({
    ...parsed.data,
    requestId: guard.context.requestId,
    idempotencyKey: guard.context.requestId,
  }, typeof profile.data?.age === "number" ? profile.data.age : null)
  if (!validation.valid) return nativeJson(request, { error: "invalid_body_composition", traceId: guard.context.traceId }, { status: 400 })

  const result = await admin.rpc("v53_save_body_composition", bodyCompositionRpcInput({
    userId: auth.user.id,
    environment,
    requestId: guard.context.requestId,
    payload: parsed.data,
  }))
  if (result.error || !result.data) {
    const failure = bodyCompositionApiFailure(result.error)
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  try {
    const measurement = bodyCompositionMeasurementFromRow(result.data)
    let intelligenceMaterializationPending = false
    const intelligenceRuntime = resolveIntelligenceV1Runtime()
    if (intelligenceRuntime === environment) {
      try {
        await materializeBodyCompositionChangedV1({
          admin,
          userId: auth.user.id,
          environment,
          measurementId: measurement.id,
          measuredAt: measurement.measuredAt,
          requestId: guard.context.requestId,
          timeZone: auth.timeZone,
        })
      } catch {
        // The measurement is already durable. Bootstrap is the canonical repair
        // path, so a secondary materialization failure must not invite a duplicate save.
        intelligenceMaterializationPending = true
      }
    }
    return nativeJson(request, {
      measurement,
      replayed: Boolean((result.data as { replayed?: unknown }).replayed),
      targetChanged: false,
      intelligenceMaterializationPending,
      warnings: validation.warnings,
      traceId: guard.context.traceId,
    })
  } catch {
    return nativeJson(request, { error: "body_composition_contract_invalid", traceId: guard.context.traceId }, { status: 503 })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, POST, OPTIONS")
}
