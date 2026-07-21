import { z } from "zod"
import { authenticateRequest, getEntitlement } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { validateApiRequest } from "@/lib/apiSecurity"
import { getHealthConsentState } from "@/lib/healthConsent"
import { getWearableConsentState } from "@/lib/wearableConsent"
import { runLiveReplan } from "@/lib/liveReplan"
import { currentHealthSyncDayKey } from "@/lib/healthSyncDay"
import { addDaysToDayKey, dayKeyAt } from "@kryvio/core"

const summarySchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: z.enum(["healthkit", "health_connect"]),
  sourceRecordId: z.string().max(200).optional(),
  timezone: z.string().min(1).max(100),
  steps: z.number().int().min(0).max(200_000),
  activeEnergyKcal: z.number().min(0).max(20_000),
  sleepMinutes: z.number().int().min(0).max(1440),
  deepSleepMinutes: z.number().int().min(0).max(1440),
  remSleepMinutes: z.number().int().min(0).max(1440),
  hrvMs: z.number().positive().max(500).nullable(),
  hrvMethod: z.enum(["sdnn", "rmssd", "unknown"]),
  restingHeartRate: z.number().min(20).max(250).nullable(),
  workoutLoad: z.number().min(0).max(10_000),
  coverage: z.number().min(0).max(1),
  sourceUpdatedAt: z.string().datetime(),
})
const deviceSchema = z.object({
  provider: z.enum(["health_connect", "healthkit"]),
  platform: z.enum(["android", "ios"]),
  permissionStatus: z.record(z.string(), z.string()).default({}),
  measurementMethods: z.record(z.string(), z.string()).default({}),
})
const weightSchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), measuredAt: z.string().datetime(), weightKg: z.number().min(30).max(350),
  source: z.enum(["healthkit", "health_connect"]), sourceRecordId: z.string().min(1).max(240), timezone: z.string().min(1).max(100), measurementMethod: z.literal("scale"),
})
const payloadSchema = z.object({ summaries: z.array(summarySchema).max(35), weights: z.array(weightSchema).max(200).default([]), device: deviceSchema.optional() }).refine((value) => value.summaries.length > 0 || value.weights.length > 0 || Boolean(value.device))

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required" }, { status: 403 })
  if (!(await getWearableConsentState(context)).granted) return nativeJson(request, { error: "wearable_consent_required" }, { status: 403 })
  const entitlement = await getEntitlement(context)
  if (!entitlement.deviceSync) return nativeJson(request, { error: "upgrade_required" }, { status: 403 })

  const since = addDaysToDayKey(dayKeyAt(new Date(), context.timeZone), -34)
  const { data, error } = await context.supabase.from("health_daily_summaries").select("*").eq("user_id", context.user.id).gte("date_key", since).order("date_key", { ascending: false })
  if (error) return nativeJson(request, { error: "health_read_failed" }, { status: 500 })
  return nativeJson(request, { summaries: data ?? [], entitlement })
}

export async function PUT(request: Request) {
  const guard = validateApiRequest(request, { methods: "PUT", contentTypes: ["application/json"], maxBytes: 1_000_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required" }, { status: 403 })
  if (!(await getWearableConsentState(context)).granted) return nativeJson(request, { error: "wearable_consent_required" }, { status: 403 })
  const entitlement = await getEntitlement(context)
  if (!entitlement.deviceSync) return nativeJson(request, { error: "upgrade_required" }, { status: 403 })

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_health_summary" }, { status: 400 })
  const rows = parsed.data.summaries.map((summary) => ({
    user_id: context.user.id,
    date_key: summary.dateKey,
    source: summary.source,
    source_record_id: summary.sourceRecordId ?? null,
    timezone: summary.timezone,
    steps: summary.steps,
    active_energy_kcal: summary.activeEnergyKcal,
    sleep_minutes: summary.sleepMinutes,
    deep_sleep_minutes: summary.deepSleepMinutes,
    rem_sleep_minutes: summary.remSleepMinutes,
    hrv_ms: summary.hrvMs,
    hrv_method: summary.hrvMethod,
    resting_heart_rate: summary.restingHeartRate,
    workout_load: summary.workoutLoad,
    coverage: summary.coverage,
    source_updated_at: summary.sourceUpdatedAt,
  }))
  const healthWrite = rows.length
    ? await context.supabase.from("health_daily_summaries").upsert(rows, { onConflict: "user_id,date_key,source,hrv_method" }).select("id,date_key,source,updated_at")
    : { data: [] as Array<Record<string, unknown>>, error: null }
  if (healthWrite.error) return nativeJson(request, { error: "health_sync_failed" }, { status: 500 })
  let weightSynced = 0
  if (parsed.data.weights.length) {
    const admin = getSupabaseAdmin()
    if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
    const weightRows = parsed.data.weights.map((weight) => ({ user_id: context.user.id, date_key: weight.dateKey, measured_at: weight.measuredAt, weight_kg: weight.weightKg, source: weight.source, source_record_id: weight.sourceRecordId, timezone: weight.timezone, measurement_method: weight.measurementMethod }))
    const savedWeights = await admin.from("body_weight_entries").upsert(weightRows, { onConflict: "user_id,source,source_record_id" }).select("id")
    if (savedWeights.error) return nativeJson(request, { error: "weight_sync_failed", traceId: guard.context.traceId }, { status: 500 })
    weightSynced = savedWeights.data?.length ?? 0
  }
  if (parsed.data.device) {
    const device = parsed.data.device
    const { error: deviceError } = await context.supabase.from("device_connections").upsert({
      id: `${context.user.id}:${device.provider}`,
      user_id: context.user.id,
      provider: device.provider,
      platform: device.platform,
      status: "connected",
      permission_status: device.permissionStatus,
      measurement_methods: device.measurementMethods,
      scopes: Object.keys(device.permissionStatus).filter((key) => device.permissionStatus[key] === "granted"),
      last_sync_at: new Date().toISOString(),
      last_error: null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,provider" })
    if (deviceError) return nativeJson(request, { error: "device_status_sync_failed" }, { status: 500 })
  }

  const dateKey = currentHealthSyncDayKey(context.timeZone)
  await getSupabaseAdmin()?.from("daily_decisions").update({ completed_at: new Date().toISOString() })
    .eq("user_id", context.user.id).eq("date_key", dateKey).eq("route", "/connect")
  const replan = await runLiveReplan(context, "health_synced", guard.context.requestId, dateKey)
  if (!replan.dailyLoop) return nativeJson(request, { error: "recovery_state_failed" }, { status: 500 })

  await context.supabase.from("user_events").upsert({
    id: `v36-${context.user.id}-${dateKey}-${parsed.data.device?.platform ?? "web"}-health_sync_succeeded`,
    user_id: context.user.id,
    event_type: "health_sync_succeeded",
    title: "health_sync_succeeded",
    payload: { platform: parsed.data.device?.platform ?? "web" },
  }, { onConflict: "id", ignoreDuplicates: true })

  return nativeJson(request, { synced: healthWrite.data?.length ?? 0, weightSynced, records: healthWrite.data ?? [], energyExpenditure: replan.energyExpenditure, intelligence: replan.intelligence, replanFailures: replan.failures, ...replan.dailyLoop })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, PUT, OPTIONS")
}
