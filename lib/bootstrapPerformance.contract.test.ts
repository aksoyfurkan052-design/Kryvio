import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { serverTiming, timedOperation } from "./bootstrapPerformance"

const bootstrap = readFileSync(new URL("../app/api/app/bootstrap/route.ts", import.meta.url), "utf8")
const performanceBoundary = readFileSync(new URL("./bootstrapPerformance.ts", import.meta.url), "utf8")

describe("Bootstrap performance contract", () => {
  it("overlaps independent reads without reading derived current state before refresh", () => {
    const independentStart = bootstrap.indexOf("const independentReadsTask = timedOperation")
    const refreshAwait = bootstrap.indexOf("const domainRefresh = await domainRefreshTask")
    const currentStart = bootstrap.indexOf("const currentReadsTask = timedOperation")

    expect(independentStart).toBeGreaterThan(-1)
    expect(independentStart).toBeLessThan(refreshAwait)
    expect(currentStart).toBeGreaterThan(refreshAwait)
    expect(bootstrap).toContain('recalculateDailyLoop(context, dateKey, "bootstrap")')
  })

  it("reuses authorized access and exposes only privacy-safe timing metadata", () => {
    expect(bootstrap).toContain('response.headers.set("Server-Timing"')
    expect(bootstrap).toContain('response.headers.set("X-Kryvio-Base-Read-Count", "19")')
    expect(bootstrap).not.toContain("userId;dur=")
    expect(performanceBoundary).not.toContain("userId")
  })

  it("measures asynchronous work without exposing operation payloads", async () => {
    await expect(timedOperation(async () => "ready")).resolves.toMatchObject({ value: "ready" })
    expect(serverTiming("bootstrap", -1)).toBe("bootstrap;dur=0.00")
  })
})
