import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const component = readFileSync(resolve(process.cwd(), "packages/product-ui/src/personalization-intelligence.tsx"), "utf8")
const tokens = readFileSync(resolve(process.cwd(), "packages/product-ui/src/tokens.css"), "utf8")

describe("PersonalizationIntelligence", () => {
  it("renders explainable user controls without exposing technical evidence IDs", () => {
    expect(component).toContain("What Kryvio has learned")
    expect(component).toContain('role="switch"')
    expect(component).toContain("Typical session duration")
    expect(component).toContain("evidenceIds.length")
    expect(component).not.toContain("item.evidenceIds.map")
    expect(component).not.toMatch(/AI-powered|sparkle|glow/i)
  })

  it("contains complete DE, EN and TR foundation copy", () => {
    expect(component).toContain("Was Kryvio gelernt hat")
    expect(component).toContain("What Kryvio has learned")
    expect(component).toContain("Kryvio'nun öğrendikleri")
    expect(component).toContain("Globales Modelltraining ist deaktiviert")
    expect(component).toContain("Your data is not used for global model training")
  })

  it("provides real correction, forget, reset, export and disabled-state controls", () => {
    for (const contract of ["onToggle", "onCorrect", "onForget", "onReset", "onExport"]) expect(component).toContain(contract)
    expect(component).toContain('memoryClass === "inferred"')
    expect(component).toContain("No reliable personal patterns yet")
    expect(component).toContain("Personalisierung deaktiviert")
  })

  it("isolates reset confirmation and preserves its trigger for focus restore", () => {
    expect(component).toContain("open={resetArmed}")
    expect(component).toContain('kind="destructive"')
    expect(component).toContain('className="kui-personalization-reset-confirmation"')
    expect(component).toContain("<DestructiveButton loading={busy}")
    expect(component).not.toContain("!resetArmed && <button")
    expect(component).not.toContain('className="kui-personalization-reset" role="alert"')
  })

  it("isolates correction and forget flows without unmounting their triggers", () => {
    expect(component).toContain('className="kui-personalization-correction-modal"')
    expect(component).toContain('className="kui-personalization-forget-confirmation"')
    expect(component).toContain("open={editingItem !== null && editingValue !== null}")
    expect(component).toContain("open={forgettingItem !== null}")
    expect(component).not.toContain("editing === item.stableId && typedValue ?")
    expect(component).not.toContain("forgetting === item.stableId ?")
  })

  it("renders account-scoped exercise evidence and a server-confirmed progression review", () => {
    expect(component).toContain("Exercise response")
    expect(component).toContain("Progression preview")
    expect(component).toContain("No plan change has been applied here")
    expect(component).toContain("profile.evidenceSessionIds.length")
    expect(component).toContain("profile.evidenceSessionIds.length + profile.evidenceOutcomeIds.length > 0")
    expect(component).toContain("decision.before && decision.after")
    expect(component).toContain("decision.userConfirmationRequired")
    expect(component).toContain('decision.domain !== "training" || !decision.userConfirmationRequired')
    expect(component).toContain("decision.subjectKey ?? decision.id")
    expect(component).toContain("reviewableTrainingDecisions.length")
    expect(component).toContain("onConfirmDecision")
    expect(component).toContain("confirmationRequestIds")
    expect(component).toContain("Apply to next session")
    expect(component).toContain("Saved offline")
    expect(component).toContain("Progression history")
    expect(component).toContain("onRevertProgression")
    expect(component).not.toContain("item.evidenceIds.map")
  })

  it("keeps touch targets, focus, responsive layout and reduced motion", () => {
    expect(tokens).toMatch(/\.kui-personalization-actions button,[\s\S]*min-height:\s*var\(--control-min-size\)/)
    expect(tokens).toContain(".kui-personalization button:focus-visible")
    expect(tokens).toContain("@media (max-width: 520px)")
    expect(tokens).toContain("@media (prefers-reduced-motion: reduce)")
  })
})
