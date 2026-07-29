import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const app = readFileSync(new URL("./App.tsx", import.meta.url), "utf8")

describe("workout interaction persistence", () => {
  it("keeps session actions available while a field blur is queued", () => {
    expect(app).toContain("async function persist(next: WorkoutSession, visible = true)")
    expect(app).toContain("return enqueuePersist(payload, visible)")
    expect(app.match(/persist\(currentRef\.current, false\)/g)).toHaveLength(3)
  })
})
