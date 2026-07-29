import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const route = readFileSync(
  new URL("../app/api/ai/coach/route.ts", import.meta.url),
  "utf8",
)

describe("productive Coach action persistence", () => {
  it("persists productive and navigation proposals in homogeneous PostgREST groups", () => {
    expect(route).toContain("const rowGroups = [")
    expect(route).toContain("Boolean(actions[index].productiveContract)")
    expect(route).toContain("!actions[index].productiveContract")
    expect(route).toContain(".upsert(rows, { onConflict: \"id\", ignoreDuplicates: true })")
  })
})
