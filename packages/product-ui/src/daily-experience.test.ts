import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { dailyCopy } from "./daily-copy"

const readSource = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8").replace(/\r\n/g, "\n")
const experience = readSource("packages/product-ui/src/daily-experience.tsx")
const readinessMeter = readSource("packages/product-ui/src/readiness-meter-view.tsx")
const tokens = readSource("packages/product-ui/src/tokens.css")

describe("Part 5 daily experience component contracts", () => {
  it("exports the shared Today, briefing and Recovery components", () => {
    for (const component of [
      "TimeAwareGreeting",
      "MorningBriefing",
      "DailyDecisionHero",
      "ReadinessSummary",
      "DailyPlanGroup",
      "ImportantSignals",
      "TodaySecondaryDetails",
      "EvidenceSheet",
      "RecommendationEvidenceSummary",
      "DataBasisSummary",
      "PreparedByKryvio",
      "PlanUpdatedNotice",
      "RecoveryHero",
      "RecoveryDriverList",
      "RecoveryDriverRow",
      "RecoveryEvidenceSheet",
    ]) expect(experience).toContain(`export function ${component}`)
  })

  it("keeps the briefing skippable and driven only by supplied preparation steps", () => {
    expect(experience).toContain("closeLabel={c.skip}")
    expect(experience).toContain("onClose={() => runExit(onSkip)}")
    expect(experience).toContain("view.preparationSteps.map")
    expect(experience).not.toContain("setTimeout(")
    expect(experience).not.toContain("Math.random(")
  })

  it("sequences real steps, a compact revisit, and a real prepared update", () => {
    const briefing = experience.slice(
      experience.indexOf("export function MorningBriefing"),
      experience.indexOf("export function DailyDecisionHero"),
    )
    expect(briefing).toContain('mode === "full" && view.preparationSteps.length > 0')
    expect(briefing).toContain('mode === "update" ? view.prepared.find((item) => item.reopensBriefing)')
    expect(briefing).toContain('data-briefing-mode={mode}')
    expect(briefing).not.toContain("placeholder")
    expect(tokens).toContain("--briefing-step-delay")
    expect(tokens).toContain("--briefing-decision-delay")
  })

  it("keeps stale preparation truthful and announces only the final summary", () => {
    const briefing = experience.slice(
      experience.indexOf("export function MorningBriefing"),
      experience.indexOf("export function DailyDecisionHero"),
    )
    expect(briefing).toContain('step.state === "attention" ? WarningCircle : Check')
    expect(briefing.match(/aria-live="polite"/g)).toHaveLength(1)
    expect(briefing).not.toContain('role="status" aria-label={c.briefingBody}')
    expect(tokens).not.toMatch(/kui-briefing[^}]*infinite/)
  })

  it("keeps one dominant decision action and the reason behind progressive disclosure", () => {
    const start = experience.indexOf("export function DailyDecisionHero")
    const end = experience.indexOf("export function ReadinessSummary")
    const decision = experience.slice(start, end)
    expect(decision.match(/<PrimaryButton/g)).toHaveLength(1)
    expect(decision).toContain("decision.recommendationId")
    expect(decision).toContain("loading={primaryLoading}")
    expect(decision).toContain("disabled={primaryDisabled}")
    expect(decision).toContain("<TertiaryButton onClick={onWhy}")
    expect(decision).toContain("c.whyFocus")
    expect(decision).not.toContain("decision.generatedAt")
  })

  it("uses one contextual Today focus explanation label in every locale", () => {
    expect(dailyCopy("en").whyFocus).toBe("Why this focus?")
    expect(dailyCopy("de").whyFocus).toBe("Warum dieser Fokus?")
    expect(dailyCopy("tr").whyFocus).toBe("Bu odak neden?")
  })

  it("delegates readiness to the shared meter and keeps confidence in the data basis", () => {
    const readiness = experience.slice(
      experience.indexOf("export function ReadinessSummary"),
      experience.indexOf("export function DailyPlanGroup"),
    )
    expect(readiness).toContain("<ReadinessCompact")
    expect(readiness).not.toContain("ConfidenceBand")
    expect(readinessMeter).toContain('role="img" aria-label={view.accessibleSummary}')
    expect(readinessMeter).not.toContain("confidence.value")

    const basis = experience.slice(
      experience.indexOf("export function DataBasisSummary"),
      experience.indexOf("export function EvidenceSheet"),
    )
    expect(basis).toContain("<ConfidenceBand")

    const recovery = experience.slice(
      experience.indexOf("export function RecoveryHero"),
      experience.indexOf("export function RecoveryDriverList"),
    )
    expect(recovery).not.toContain("ConfidenceBand")
    expect(recovery).toContain("<RecoveryReadinessMeter")
    expect(recovery).toContain("hero.actionLabel && <PrimaryButton")
    expect(recovery).not.toContain("view.decision.actionLabel")
    expect(recovery).not.toContain("view.decision.title")
  })

  it("uses compact rows and progressive disclosure rather than one card per item", () => {
    expect(experience).toContain('className={`kui-daily-plan-row')
    expect(experience).toContain('className="kui-today-secondary"')
    expect(experience).toContain("<details>")
    expect(experience).toContain("c.howDecided")
    expect(experience).not.toContain("<DataCard")
  })

  it("localizes the secondary Today disclosure in all supported locales", () => {
    expect(dailyCopy("en").importantSignals).toBe("Today's signals")
    expect(dailyCopy("en").howDecided).toBe("How Kryvio decided")
    expect(dailyCopy("de").importantSignals).toBe("Heutige Signale")
    expect(dailyCopy("de").howDecided).toBe("So hat Kryvio entschieden")
    expect(dailyCopy("tr").importantSignals).toBe("Bugünün sinyalleri")
    expect(dailyCopy("tr").howDecided).toBe("Kryvio bu kararı nasıl verdi")
  })

  it("keeps the compact readiness range intact at large text sizes and removes disclosure motion", () => {
    expect(tokens).toContain(".kui-daily-experience .kui-readiness-arc.is-compact")
    expect(tokens).toContain("white-space: nowrap")
    expect(tokens).toContain("@media (prefers-reduced-motion: reduce)")
    expect(tokens).toContain(".kui-today-secondary-caret")
  })

  it("uses semantic type and spacing tokens for a wrapping, touch-safe Today hero", () => {
    expect(tokens).toContain(".kui-daily-experience > .kui-time-aware-greeting h1")
    expect(tokens).toContain("font-size: var(--font-section-title)")
    expect(tokens).toContain(".kui-daily-decision-actions {\n  display: flex;\n  flex-direction: row;\n  flex-wrap: wrap;")
    expect(tokens).toContain("min-height: calc(var(--control-min-size) + var(--space-2))")
    expect(tokens).toContain("min-height: var(--control-min-size)")
    expect(tokens).toContain("white-space: normal")
    expect(tokens).toContain(".kui-daily-decision-copy > p > span { display: none; }")
  })

  it("keeps unavailable readiness meaning outside the compact meter", () => {
    expect(readinessMeter).toContain('? <><strong>{"\\u2014"}</strong><small>{view.value}</small></>')
    expect(readinessMeter).not.toContain("<strong>{view.statusLabel}</strong><small>{view.value}</small>")
  })

  it("scopes confidence and signal groups to the canonical recommendation", () => {
    const evidence = experience.slice(
      experience.indexOf("export function RecommendationEvidenceSummary"),
      experience.indexOf("export function EvidenceSheet"),
    )
    expect(evidence.indexOf("<h3>{evidence.title}</h3>")).toBeLessThan(evidence.indexOf("<small>{c.recommendationConfidence}</small>"))
    expect(evidence).toContain("evidence.evidence.map")
    expect(evidence).toContain("evidence.unused.length > 0")
    expect(evidence).toContain("evidence.missing.length > 0")
    expect(evidence).toContain("data-recommendation-id")
    expect(evidence).toContain("data-recommendation-version")
    expect(evidence).not.toContain("evidence.availableSignals")
    expect(evidence).not.toContain("evidence.permissionAttention")
  })

  it("uses explicit recommendation-confidence copy in all supported locales", () => {
    expect(dailyCopy("de").recommendationConfidence).toBe("Sicherheit dieser Empfehlung")
    expect(dailyCopy("en").recommendationConfidence).toBe("Confidence in this recommendation")
    expect(dailyCopy("tr").recommendationConfidence).toBe("Bu öneriye duyulan güven")
  })

  it("keeps Recovery on canonical recommendation evidence or omits recommendation confidence", () => {
    const recoveryEvidence = experience.slice(
      experience.indexOf("export function RecoveryEvidenceSheet"),
      experience.indexOf("export function CompactTrendSummary"),
    )
    expect(recoveryEvidence).toContain("view.recoveryHero.usesDailyDecision")
    expect(recoveryEvidence).toContain("<RecommendationEvidenceSummary evidence={view.evidence}")
    expect(recoveryEvidence).not.toContain("<ConfidenceBand")
  })

  it("announces the recommendation title and scoped confidence together", () => {
    const evidence = experience.slice(
      experience.indexOf("export function RecommendationEvidenceSummary"),
      experience.indexOf("export function EvidenceSheet"),
    )
    expect(evidence).toContain('aria-label={evidence.recommendationId ? `${evidence.title}. ${confidenceLabel}` : evidence.title}')
  })

  it("does not render prepared activity or plan updates without real supplied state", () => {
    expect(experience).toContain("if (!items.length) return null")
    expect(experience).toContain("if (!visible) return null")
  })

  it("provides semantic status and accessibility behavior", () => {
    expect(experience).toContain('role="status"')
    expect(experience).toContain('aria-live="polite"')
    expect(experience).toContain("aria-label={`${c.todayImportant}")
    expect(experience).toContain("label={`${signal.status}: ${signal.label}`}")
    const notice = experience.slice(
      experience.indexOf("export function PlanUpdatedNotice"),
      experience.indexOf("export function RecoveryHero"),
    )
    expect(notice).toContain('className="kui-sr-only" role="status" aria-live="polite"')
    expect(notice).not.toContain('className="kui-plan-updated" role="status"')
  })
})
