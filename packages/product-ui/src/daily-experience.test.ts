import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const experience = readFileSync(resolve(process.cwd(), "packages/product-ui/src/daily-experience.tsx"), "utf8")
const readinessMeter = readFileSync(resolve(process.cwd(), "packages/product-ui/src/readiness-meter-view.tsx"), "utf8")

describe("Part 5 daily experience component contracts", () => {
  it("exports the shared Today, briefing and Recovery components", () => {
    for (const component of [
      "TimeAwareGreeting",
      "MorningBriefing",
      "DailyDecisionHero",
      "ReadinessSummary",
      "DailyPlanGroup",
      "ImportantSignals",
      "EvidenceSheet",
      "DataBasisSummary",
      "PreparedByKryvio",
      "PlanUpdatedNotice",
      "RecoveryHero",
      "RecoveryDriverList",
    ]) expect(experience).toContain(`export function ${component}`)
  })

  it("keeps the briefing skippable and driven only by supplied preparation steps", () => {
    expect(experience).toContain("closeLabel={c.skip}")
    expect(experience).toContain("onClose={onSkip}")
    expect(experience).toContain("view.preparationSteps.map")
    expect(experience).not.toContain("setTimeout(")
    expect(experience).not.toContain("Math.random(")
  })

  it("keeps one dominant decision action and the reason behind progressive disclosure", () => {
    const start = experience.indexOf("export function DailyDecisionHero")
    const end = experience.indexOf("export function ReadinessSummary")
    const decision = experience.slice(start, end)
    expect(decision.match(/<PrimaryButton/g)).toHaveLength(1)
    expect(decision).toContain("decision.recommendationId")
    expect(decision).toContain("<SecondaryButton onClick={onWhy}")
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
    expect(recovery).toContain("<ReadinessHeroMeter")
  })

  it("uses compact rows and progressive disclosure rather than one card per item", () => {
    expect(experience).toContain('className={`kui-daily-plan-row')
    expect(experience).toContain("<details><summary>{c.allSignals}")
    expect(experience).not.toContain("<DataCard")
  })

  it("separates available data, used evidence and permission attention", () => {
    const evidence = experience.slice(
      experience.indexOf("export function EvidenceSheet"),
      experience.indexOf("export function EvidenceRow"),
    )
    expect(evidence).toContain("evidence.availableSignals")
    expect(evidence).toContain("evidence.usedSignals")
    expect(evidence).toContain("evidence.permissionAttention")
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
