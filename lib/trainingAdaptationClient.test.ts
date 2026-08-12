import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const source = readFileSync(resolve(process.cwd(), "lib/trainingAdaptationClient.ts"), "utf8")

describe("web training adaptation client", () => {
  it("uses authenticated server routes and explicit idempotency keys", () => {
    expect(source).toContain('Authorization: `Bearer ${session.access_token}`')
    expect(source).toContain('"Idempotency-Key": options.requestId')
    expect(source).toContain("timeZoneHeaders()")
    expect(source).not.toContain("service_role")
  })

  it("never writes the adaptation table directly", () => {
    expect(source).toContain('"/api/training/post-workout/resolve"')
    expect(source).toContain("/api/training/adaptations/")
    expect(source).not.toContain('.from("training_adaptation_events")')
  })
})
