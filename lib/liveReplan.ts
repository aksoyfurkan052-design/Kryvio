import "server-only"

import type { IntelligenceEvent, IntelligenceRefreshResult } from "@kryvio/core"
import type { AuthenticatedRequest } from "@/lib/serverAuth"
import { recalculateDailyLoop } from "@/lib/recoveryServer"
import { recalculateEnergyExpenditure } from "@/lib/expenditureServer"
import { refreshIntelligence } from "@/lib/intelligence/server"

export type LiveReplanEvent = "meal_saved" | "check_in_saved" | "workout_finished" | "health_synced" | "supplement_logged"

type DailyLoopTrigger = "meal_changed" | "check_in" | "workout_completed" | "health_sync"

export type LiveReplanPlan = {
  intelligenceEvent: IntelligenceEvent
  dailyLoopTrigger: DailyLoopTrigger | null
  recalculateEnergy: boolean
}

type Dependencies = {
  recalculateDailyLoop: typeof recalculateDailyLoop
  recalculateEnergyExpenditure: typeof recalculateEnergyExpenditure
  refreshIntelligence: typeof refreshIntelligence
}

const dependencies: Dependencies = { recalculateDailyLoop, recalculateEnergyExpenditure, refreshIntelligence }

export function liveReplanPlan(event: LiveReplanEvent): LiveReplanPlan {
  switch (event) {
    case "meal_saved":
      return { intelligenceEvent: "meal", dailyLoopTrigger: "meal_changed", recalculateEnergy: true }
    case "check_in_saved":
      return { intelligenceEvent: "check_in", dailyLoopTrigger: "check_in", recalculateEnergy: false }
    case "workout_finished":
      return { intelligenceEvent: "workout", dailyLoopTrigger: "workout_completed", recalculateEnergy: false }
    case "health_synced":
      return { intelligenceEvent: "health_sync", dailyLoopTrigger: "health_sync", recalculateEnergy: true }
    case "supplement_logged":
      return { intelligenceEvent: "supplement", dailyLoopTrigger: null, recalculateEnergy: false }
  }
}

export async function runLiveReplan(
  context: AuthenticatedRequest,
  event: LiveReplanEvent,
  requestId: string,
  dateKey: string,
  overrides: Partial<Dependencies> = {},
) {
  const plan = liveReplanPlan(event)
  const services = { ...dependencies, ...overrides }
  const failures: Array<"daily_loop" | "energy" | "intelligence"> = []

  const dailyLoop = plan.dailyLoopTrigger
    ? await services.recalculateDailyLoop(context, dateKey, plan.dailyLoopTrigger).catch(() => {
      failures.push("daily_loop")
      return null
    })
    : null

  const energyExpenditure = plan.recalculateEnergy
    ? await services.recalculateEnergyExpenditure(context, dateKey).catch(() => {
      failures.push("energy")
      return null
    })
    : null

  const intelligence = await services.refreshIntelligence(context, plan.intelligenceEvent, requestId, dateKey, { skipDomainRecalculation: true }).catch(() => {
    failures.push("intelligence")
    return null as IntelligenceRefreshResult | null
  })

  return { event, dateKey, plan, dailyLoop, energyExpenditure, intelligence, failures }
}
