import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { dailyCopy } from "./daily-copy"

const readSource = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8").replace(/\r\n/g, "\n")
const experience = readSource("packages/product-ui/src/daily-experience.tsx")
const tokens = readSource("packages/product-ui/src/tokens.css")
const mobileStyles = readSource("mobile/src/styles.css")
const hero = experience.slice(
  experience.indexOf("export function DailyDecisionHero"),
  experience.indexOf("export function ReadinessSummary"),
)

describe("Today hero density and presentation", () => {
  it("keeps exactly one primary action with loading and disabled support", () => {
    expect(hero.match(/<PrimaryButton/g)).toHaveLength(1)
    expect(hero).toContain("loading={primaryLoading}")
    expect(hero).toContain("disabled={primaryDisabled}")
    expect(hero).toContain("onClick={onPrimary}")
  })

  it("keeps the explanation on the existing evidence callback", () => {
    expect(hero).toContain("<TertiaryButton onClick={onWhy}")
    expect(hero).toContain("c.whyFocus")
    expect(hero).toContain("decision.recommendationId")
  })

  it.each([
    ["en", "Why this focus?"],
    ["de", "Warum dieser Fokus?"],
    ["tr", "Bu odak neden?"],
  ] as const)("provides contextual Today copy in %s", (locale, label) => {
    expect(dailyCopy(locale).whyFocus).toBe(label)
  })

  it("uses existing type and spacing roles without truncating long decisions", () => {
    expect(tokens).toContain("font-size: var(--font-section-title)")
    expect(tokens).toContain("font-size: 1.55rem")
    expect(tokens).toContain("max-width: 24ch")
    expect(tokens).toContain("overflow-wrap: anywhere")
    expect(tokens).not.toMatch(/\.kui-daily-decision h2[^}]*text-overflow:\s*ellipsis/)
    expect(tokens).not.toMatch(/\.kui-daily-decision h2[^}]*white-space:\s*nowrap/)
    expect(mobileStyles).not.toMatch(/\.native-content \.kui-daily-decision h2\s*\{[^}]*font-size:\s*\d/)
  })

  it("wraps actions only when needed and preserves touch-safe controls", () => {
    expect(tokens).toContain(".kui-daily-decision-actions {\n  display: flex;\n  flex-direction: row;\n  flex-wrap: wrap;")
    expect(tokens).toContain("min-height: calc(var(--control-min-size) + var(--space-2))")
    expect(tokens).toContain("flex: 1 1 50%")
    expect(tokens).toContain("min-height: var(--control-min-size)")
    expect(tokens).toContain("white-space: normal")
  })

  it("removes the redundant adaptive eyebrow rule without adding decoration", () => {
    expect(tokens).toContain(".kui-daily-decision-copy > p > span { display: none; }")
    expect(tokens).not.toContain(".kui-daily-decision-copy > p > span { width: 36px")
  })
})
