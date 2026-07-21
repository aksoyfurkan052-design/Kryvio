import { z } from "zod"
import { authenticateRequest } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { validateApiRequest } from "@/lib/apiSecurity"
import { assessRecoverySafety } from "@kryvio/core"
import { bodyConcernSchema } from "@/lib/recoverySafety"
import { urgentRecoverySignals } from "@kryvio/core"
import { runLiveReplan } from "@/lib/liveReplan"
import { dayKeyAt } from "@kryvio/core"

const schema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sleepHours: z.number().min(0).max(16),
  energy: z.number().int().min(1).max(5),
  stress: z.number().int().min(1).max(5),
  soreness: z.number().int().min(1).max(5),
  sleepQuality: z.number().int().min(1).max(5).optional(),
  sleepRegularity: z.number().int().min(1).max(5).optional(),
  bodyConcerns: z.array(bodyConcernSchema).max(25).optional(),
  urgentSignals: z.array(z.enum(urgentRecoverySignals)).max(urgentRecoverySignals.length).optional(),
  notes: z.string().max(1000).default(""),
  eveningOutcome: z.enum(["followed", "adjusted", "missed"]).optional(),
  platform: z.enum(["web", "android", "ios"]).default("web"),
  locale: z.enum(["de", "en", "tr"]).default("en"),
}).strict()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 8_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_check_in" }, { status: 400 })

  const input = parsed.data
  const dateKey = input.dateKey ?? dayKeyAt(new Date(), context.timeZone)
  const now = new Date().toISOString()
  const row: Record<string, unknown> = {
    id: `checkin-${context.user.id}-${dateKey}`,
    user_id: context.user.id,
    date_key: dateKey,
    sleep_hours: input.sleepHours,
    energy: input.energy,
    stress: input.stress,
    soreness: input.soreness,
    notes: input.notes,
    source: "manual",
    created_at: now,
  }
  if (input.sleepQuality !== undefined) row.sleep_quality = input.sleepQuality
  if (input.sleepRegularity !== undefined) row.sleep_regularity = input.sleepRegularity
  if (input.bodyConcerns !== undefined || input.urgentSignals !== undefined) {
    const safety = assessRecoverySafety({ bodyConcerns: input.bodyConcerns ?? [], urgentSignals: input.urgentSignals ?? [] })
    row.body_concerns = input.bodyConcerns ?? []
    row.urgent_signals = input.urgentSignals ?? []
    row.safety_status = safety.disposition
    row.safety_reasons = safety.reasons
    row.excluded_body_regions = safety.excludedRegions
  }
  if (input.eveningOutcome) {
    row.evening_outcome = input.eveningOutcome
    row.evening_recorded_at = now
  }

  const { data, error } = await context.supabase.from("daily_checkins").upsert(row, { onConflict: "user_id,date_key" }).select("*").single()
  if (error) return nativeJson(request, { error: "check_in_write_failed" }, { status: 500 })

  try {
    const replan = await runLiveReplan(context, "check_in_saved", guard.context.requestId, dateKey)
    if (!replan.dailyLoop) return nativeJson(request, { error: "daily_loop_failed" }, { status: 500 })
    const dailyLoop = replan.dailyLoop
    const eventType = input.eveningOutcome ? "evening_reflection" : "checkin_completed"
    if (input.eveningOutcome) {
      await getSupabaseAdmin()?.from("daily_decisions").update({
        outcome: input.eveningOutcome,
        completed_at: input.eveningOutcome === "followed" ? now : null,
      }).eq("user_id", context.user.id).eq("date_key", dateKey)
    }
    const events: Array<{ id: string; user_id: string; event_type: string; title: string; payload: Record<string, unknown> }> = [{
      id: `v36-${context.user.id}-${dateKey}-${input.platform}-${eventType}`,
      user_id: context.user.id,
      event_type: eventType,
      title: eventType,
      payload: { platform: input.platform, locale: input.locale, outcome: input.eveningOutcome ?? null },
    }]
    if (!input.eveningOutcome || input.eveningOutcome === "followed") {
      events.push({
        id: `v36-${context.user.id}-${dateKey}-${input.platform}-daily_decision_completed`,
        user_id: context.user.id,
        event_type: "daily_decision_completed",
        title: "daily_decision_completed",
        payload: { platform: input.platform, locale: input.locale, outcome: input.eveningOutcome ?? "check_in" },
      })
    }
    await context.supabase.from("user_events").upsert(events, { onConflict: "id", ignoreDuplicates: true })
    return nativeJson(request, { checkIn: data, intelligence: replan.intelligence, replanFailures: replan.failures, ...dailyLoop })
  } catch (loopError) {
    return nativeJson(request, { error: loopError instanceof Error ? loopError.message : "daily_loop_failed" }, { status: 500 })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
