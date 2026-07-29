import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { coachProductiveActionCopy } from "./coach-copy"
import { formatCoachActionValue } from "./coach-action"

const component = readFileSync(new URL("./coach-experience.tsx", import.meta.url), "utf8")

describe("productive Coach action presentation", () => {
  it("explains effect and duration before confirmation in every locale", () => {
    for (const locale of ["de", "en", "tr"] as const) {
      const copy = coachProductiveActionCopy(locale)
      expect(copy.effect).toBeTruthy()
      expect(copy.effectBody).toBeTruthy()
      expect(copy.duration).toBeTruthy()
      expect(copy.durationBody).toBeTruthy()
    }
  })

  it("formats the target diff with localized tabular values", () => {
    expect(formatCoachActionValue(2_100, "kcal", "de")).toBe("2.100 kcal")
    expect(formatCoachActionValue(2_150, "kcal", "en")).toBe("2,150 kcal")
  })

  it("renders applied and undone states from the shared server-result component", () => {
    expect(component).toContain("export function CoachProductiveActionResult")
    expect(component).toContain('role="status"')
    expect(component).toContain('result.status === "undone"')
    expect(component).toContain("result.beforeSnapshot.caloriesTarget")
    expect(component).toContain("result.afterSnapshot.caloriesTarget")
  })

  it("shows undo only while the server state remains applied", () => {
    expect(component).toContain("!undone && onUndo")
    expect(component).toContain("disabled={busy}")
    expect(component).toContain("aria-busy={busy || undefined}")
  })
})
