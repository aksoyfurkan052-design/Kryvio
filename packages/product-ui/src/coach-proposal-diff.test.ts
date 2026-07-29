import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { formatCoachActionValue } from "./coach-action"

const source = readFileSync(new URL("./coach-experience.tsx", import.meta.url), "utf8")
const mobileSource = readFileSync(new URL("../../../mobile/src/App.tsx", import.meta.url), "utf8")

describe("Coach proposal diff", () => {
  it("formats localized numeric before/after values", () => {
    expect(formatCoachActionValue(42, "g", "de")).toBe("42 g")
    expect(formatCoachActionValue(18.5, "g", "en")).toBe("18.5 g")
  })

  it("localizes known workflow states", () => {
    expect(formatCoachActionValue("planned", undefined, "de")).toBe("Geplant")
    expect(formatCoachActionValue("open", undefined, "tr")).toBe("Akışı aç")
  })

  it("renders the shared diff before the confirmation controls", () => {
    expect(source).toContain("export function CoachProposalDiff")
    expect(source).toContain("formatCoachActionValue(payload.before")
    expect(source).toContain("formatCoachActionValue(payload.after")
    expect(mobileSource.indexOf("<CoachProposalDiff")).toBeGreaterThan(-1)
    expect(mobileSource.indexOf("<CoachProposalDiff")).toBeLessThan(mobileSource.indexOf('className="kui-coach-proposal-actions"'))
  })
})
