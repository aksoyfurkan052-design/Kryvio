import { describe, expect, it } from "vitest"
import { buildSystemHealthSnapshot } from "./systemHealth"

describe("public system health", () => {
  it("reports API and database readiness without configuration details", async () => {
    const result = await buildSystemHealthSnapshot(async () => undefined, new Date("2026-08-13T10:00:00.000Z"))
    expect(result).toEqual({ status: "ok", checks: { api: "ok", database: "ok" }, checkedAt: "2026-08-13T10:00:00.000Z" })
    expect(JSON.stringify(result)).not.toMatch(/supabase|project|secret|token|user/i)
  })

  it("fails safely when the dependency probe rejects or times out", async () => {
    await expect(buildSystemHealthSnapshot(async () => { throw new Error("private upstream detail") })).resolves.toMatchObject({ status: "degraded", checks: { database: "unavailable" } })
    await expect(buildSystemHealthSnapshot(() => new Promise<void>(() => undefined), new Date(), 1)).resolves.toMatchObject({ status: "degraded", checks: { database: "unavailable" } })
  })
})
