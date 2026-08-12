import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { createGoalSummary, createWeightSummary, getAccountCopy } from "./account-view"

const componentSource = readFileSync(new URL("./account.tsx", import.meta.url), "utf8")

describe("account presentation", () => {
  it("formats weight with the selected locale and never invents a weekly trend from one value", () => {
    const de = createWeightSummary({ locale: "de", currentWeightKg: 90 })
    const en = createWeightSummary({ locale: "en", currentWeightKg: 90 })

    expect(de.value).toContain("90,0")
    expect(en.value).toContain("90.0")
    expect(de.state).toBe("single")
    expect(de.detail).toContain("weiteren Messung")
  })

  it("shows a weekly statement only from at least two actual measurements", () => {
    const stable = createWeightSummary({
      locale: "en",
      entries: [
        { weightKg: 90, measuredAt: "2026-07-22T07:00:00.000Z" },
        { weightKg: 90, measuredAt: "2026-07-18T07:00:00.000Z" },
      ],
    })
    const lower = createWeightSummary({
      locale: "de",
      entries: [
        { weightKg: 89.4, measuredAt: "2026-07-22T07:00:00.000Z" },
        { weightKg: 90, measuredAt: "2026-07-18T07:00:00.000Z" },
      ],
    })

    expect(stable).toMatchObject({ state: "trend", detail: "No change this week" })
    expect(lower.state).toBe("trend")
    expect(lower.detail).toContain("weniger diese Woche")
  })

  it("keeps user-authored goal detail verbatim while localizing system goal labels", () => {
    const goal = createGoalSummary({ locale: "tr", goal: "Fettabbau", targetWeightKg: 84, userDetail: "My own TARGET Text" })

    expect(goal.value).toBe("Yağ kaybı")
    expect(goal.userDetail).toBe("My own TARGET Text")
  })

  it("presents the current plan as calm account context", () => {
    expect(componentSource).toContain('`${c.currentPlan} · Kryvio ${accountPlanName(plan)}`')
    expect(componentSource).not.toContain("ULTRA active")
    expect(componentSource).toContain("c.openMembership")
  })

  it("uses a localized German account heading", () => {
    expect(getAccountCopy("de").account).toBe("Konto")
    expect(getAccountCopy("en").account).toBe("Account")
    expect(getAccountCopy("tr").account).toBe("Hesap")
  })
})
