import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const source = readFileSync(resolve(process.cwd(), "components/screens/WorkoutsScreen.tsx"), "utf8")
const provider = readFileSync(resolve(process.cwd(), "components/providers/FitCoreProvider.tsx"), "utf8")

describe("web post-workout integration", () => {
  it("waits for the canonical workout save before opening the review", () => {
    expect(provider).toContain("dispatchAndWait: (action: Action) => Promise<void>")
    expect(source.indexOf('await dispatchAndWait({ type: "completeWorkout"')).toBeLessThan(source.indexOf("setPostWorkoutOpen(true)"))
  })

  it("binds adaptive reviews to the active plan and session", () => {
    expect(source).toContain("liveAdaptationContext")
    expect(source).toContain("planVersion: trainingSystem.activePlan.version")
    expect(source).toContain("previewWebPostWorkoutReview")
  })

  it("keeps confirmation, rejection, history and revert explicit", () => {
    expect(source).toContain("resolveWebPostWorkoutReview")
    expect(source).toContain("loadWebTrainingAdaptations")
    expect(source).toContain("revertWebTrainingAdaptation")
    expect(source).toContain("PostWorkoutReviewFlow")
  })
})
