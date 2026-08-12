import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const app = readFileSync(new URL("./App.tsx", import.meta.url), "utf8")
const styles = readFileSync(new URL("./styles.css", import.meta.url), "utf8")

describe("workout interaction persistence", () => {
  it("keeps session actions available while a field blur is queued", () => {
    expect(app).toContain("async function persist(next: WorkoutSession, visible = true)")
    expect(app).toContain("return enqueuePersist(payload, visible)")
    expect(app.match(/persist\(currentRef\.current, false\)/g)).toHaveLength(3)
  })

  it("announces set completion and keeps every set control at least 48 dp", () => {
    expect(app).toContain("c.reopenSet : c.completeSet")
    expect(app).toContain("localizedExerciseName(exercise, locale)")
    expect(app).toContain('<Dumbbell aria-hidden="true" />')
    expect(styles).toContain("grid-template-columns: 24px minmax(0, 1fr) minmax(0, 1fr) 70px 48px")
    expect(styles).toContain(".set-row input, .set-row select { width: 100%; min-width: 0; height: 48px")
    expect(styles).toContain(".set-row > button { width: 48px; height: 48px")
  })

  it("shows a queued post-workout resolution before any refresh can fail", () => {
    const resolveStart = app.indexOf("async function resolvePostWorkout")
    const resolveEnd = app.indexOf("async function revertPostWorkout", resolveStart)
    const block = app.slice(resolveStart, resolveEnd)
    expect(block).toContain("setPostWorkoutPendingSync(true)")
    expect(block.indexOf("setPostWorkoutPendingSync(true)")).toBeLessThan(block.indexOf('onProductRefresh("training_adaptation_recorded")'))
    expect(block).toContain("return")
  })
})
