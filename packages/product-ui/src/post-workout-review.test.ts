import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const source = readFileSync(new URL("./post-workout-review.tsx", import.meta.url), "utf8")
const styles = readFileSync(new URL("./tokens.css", import.meta.url), "utf8")

describe("post-workout review presentation", () => {
  it("starts without inferred subjective feedback", () => {
    expect(source).toContain('return { difficulty: null, technique: null, movementConcern: false, energy: null }')
  })

  it("keeps proposal application behind explicit confirmation", () => {
    expect(source).toContain('onResolve("accepted")')
    expect(source).toContain('onResolve("rejected")')
    expect(source).toContain("No permanent change is made without your confirmation.")
  })

  it("offers skip, evidence, missing inputs, history and confirmed revert", () => {
    for (const token of ["onSkip", "inputsUsed", "missingInputs", "history.map", "setRevertCandidate(event)", "onRevert(revertCandidate)"]) {
      expect(source).toContain(token)
    }
    expect(source).toContain("<AppModal")
    expect(source).toContain("createPortal(<AppModal")
    expect(source).toContain("document.body")
    expect(source).toContain("revertTriggerRef.current = clickEvent.currentTarget")
    expect(source).toContain("revertTriggerRef.current?.focus()")
    expect(source).toContain("const stackFrame = window.requestAnimationFrame")
    expect(source).toContain("restoreFrame = window.requestAnimationFrame")
    expect(source).toContain("[revertCandidate]")
    expect(source).toContain("Only your confirmation changes the next session.")
    expect(source.indexOf("setRevertCandidate(event)")).toBeLessThan(source.indexOf("onRevert(revertCandidate)"))
  })

  it("does not offer a second revert after an append-only revert event", () => {
    expect(source).toContain('event.eventType === "adaptation_reverted" && event.parentEventId')
    expect(source).toContain("revertedParentEventIds.has(event.id)")
    expect(source.indexOf("!revertedParentEventIds.has(event.id)")).toBeLessThan(source.indexOf("setRevertCandidate(event)"))
  })

  it("contains complete DE EN and TR system copy", () => {
    for (const text of ["Training abgeschlossen", "Workout complete", "Antrenman tamamlandı", "Sicherheit dieser Auswertung", "Confidence in this review", "Bu değerlendirmeye güven"]) {
      expect(source).toContain(text)
    }
  })

  it("supports large text, compact screens and reduced motion without truncation", () => {
    const block = styles.slice(styles.indexOf("/* Post-workout review:"))
    expect(block).toContain("@media (max-width: 520px)")
    expect(block).toContain("@media (prefers-reduced-motion: reduce)")
    expect(block).toContain("overflow-wrap: anywhere")
    expect(block).not.toContain("text-overflow: ellipsis")
    expect(block).toContain("min-height: 48px")
  })
})
