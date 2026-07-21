import { describe, expect, it, vi } from "vitest"
import { liveReplanPlan, runLiveReplan, type LiveReplanEvent } from "./liveReplan"
import type { AuthenticatedRequest } from "./serverAuth"

vi.mock("server-only", () => ({}))

const context = { user: { id: "qa-user" }, timeZone: "Europe/Vienna" } as AuthenticatedRequest

const paths: Array<[LiveReplanEvent, string | null, string, boolean]> = [
  ["meal_saved", "meal_changed", "meal", true],
  ["check_in_saved", "check_in", "check_in", false],
  ["workout_finished", "workout_completed", "workout", false],
  ["health_synced", "health_sync", "health_sync", true],
  ["supplement_logged", null, "supplement", false],
]

describe("live replan golden paths", () => {
  it.each(paths)("maps %s to the expected domain refresh", (event, dailyLoopTrigger, intelligenceEvent, recalculateEnergy) => {
    expect(liveReplanPlan(event)).toEqual({ dailyLoopTrigger, intelligenceEvent, recalculateEnergy })
  })

  it.each(paths)("runs %s once with the original day and request id", async (event, dailyLoopTrigger, intelligenceEvent, recalculateEnergy) => {
    const calls: string[] = []
    const daily = vi.fn(async (_context, dateKey, trigger) => { calls.push(`daily:${dateKey}:${trigger}`); return { decision: { id: "decision" } } })
    const energy = vi.fn(async (_context, dateKey) => { calls.push(`energy:${dateKey}`); return { dateKey } })
    const intelligence = vi.fn(async (_context, trigger, requestId, dateKey, options) => {
      calls.push(`intelligence:${dateKey}:${trigger}:${requestId}:${String(options.skipDomainRecalculation)}`)
      return { primaryRecommendation: null }
    })

    const result = await runLiveReplan(context, event, "request-1", "2026-10-25", {
      recalculateDailyLoop: daily as never,
      recalculateEnergyExpenditure: energy as never,
      refreshIntelligence: intelligence as never,
    })

    expect(daily).toHaveBeenCalledTimes(dailyLoopTrigger ? 1 : 0)
    expect(energy).toHaveBeenCalledTimes(recalculateEnergy ? 1 : 0)
    expect(intelligence).toHaveBeenCalledTimes(1)
    expect(calls.at(-1)).toBe(`intelligence:2026-10-25:${intelligenceEvent}:request-1:true`)
    expect(result.failures).toEqual([])
  })

  it("keeps a persisted action usable when one derived refresh fails", async () => {
    const result = await runLiveReplan(context, "meal_saved", "request-2", "2026-07-19", {
      recalculateDailyLoop: vi.fn(async () => { throw new Error("private database detail") }) as never,
      recalculateEnergyExpenditure: vi.fn(async () => null) as never,
      refreshIntelligence: vi.fn(async () => null) as never,
    })

    expect(result.dailyLoop).toBeNull()
    expect(result.failures).toEqual(["daily_loop"])
    expect(JSON.stringify(result)).not.toContain("private database detail")
  })
})
