import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const dailyView = readFileSync(resolve(process.cwd(), "packages/product-ui/src/daily-intelligence.ts"), "utf8")
const webToday = readFileSync(resolve(process.cwd(), "components/screens/DashboardScreen.tsx"), "utf8")
const webTraining = readFileSync(resolve(process.cwd(), "components/screens/WorkoutsScreen.tsx"), "utf8")
const mobile = readFileSync(resolve(process.cwd(), "mobile/src/App.tsx"), "utf8")

describe("starter plan display integration", () => {
  it("passes stored template metadata into the shared Today view model", () => {
    expect(dailyView).toContain("workoutTemplates?: WorkoutDisplayMetadata[]")
    expect(dailyView).toContain("localizedWorkoutName(workoutDisplaySource, locale)")
    expect(webToday).toContain("workoutTemplates: state.workoutTemplates")
    expect(webToday).toContain("workoutDisplayLocale: locale")
    expect(mobile).toContain("workoutTemplates: data.templates")
    expect(mobile).toContain("workoutDisplayLocale: locale")
  })

  it("uses the shared display resolver in plan lists, history and workout sessions", () => {
    expect(webTraining.match(/localizedWorkoutName\(/g)?.length).toBeGreaterThanOrEqual(6)
    expect(mobile.match(/localizedWorkoutName\(/g)?.length).toBeGreaterThanOrEqual(7)
    expect(webTraining).toContain('aria-label={`${localizedWorkoutName(plan, locale)}. ${c.start}`}')
    expect(mobile).toContain('aria-label={`${localizedWorkoutName(template, locale)}. ${c.start}`}')
  })

  it("keeps display localization out of stored system plan names", () => {
    expect(webTraining).toContain("workoutNameForPersistence(existing, editor.name, locale)")
    expect(mobile).toContain("workoutNameForPersistence(existing, editor.name, locale)")
  })
})
