import { describe, expect, it } from "vitest"
import { initialState } from "@/lib/demo"

describe("production health fallback", () => {
  it("does not ship illustrative provider measurements", () => {
    expect(initialState.providers).toEqual([])
    expect(initialState.healthDailySummaries).toEqual([])
  })
})
