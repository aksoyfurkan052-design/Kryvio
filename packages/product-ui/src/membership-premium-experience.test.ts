import { readFileSync } from "node:fs"
import { resolveProductCapabilities } from "@kryvio/core"
import { describe, expect, it } from "vitest"

const tokens = readFileSync(new URL("./tokens.css", import.meta.url), "utf8")
const membershipCss = tokens.slice(
  tokens.indexOf("/* Membership:"),
  tokens.indexOf("/* Account and profile system surfaces"),
)
const presentation = readFileSync(new URL("./subscription.tsx", import.meta.url), "utf8")
const web = readFileSync(new URL("../../../components/screens/PremiumScreen.tsx", import.meta.url), "utf8")
const mobile = readFileSync(new URL("../../../mobile/src/secondary.tsx", import.meta.url), "utf8")
const visualQa = readFileSync(new URL("../../../mobile/src/membership-visual-qa.tsx", import.meta.url), "utf8")
const heroPresentation = presentation.slice(
  presentation.indexOf("export function MembershipPlanHero"),
  presentation.indexOf("export function MembershipIntelligenceSignature"),
)
const currentPlanPresentation = presentation.slice(
  presentation.indexOf("export function MembershipCurrentPlan"),
  presentation.indexOf("export function MembershipPreparedToday"),
)

describe("premium membership experience", () => {
  it("defines neutral Free, violet Pro, and cyan Ultra semantic tokens", () => {
    for (const token of [
      "--membership-free-accent",
      "--membership-free-surface",
      "--membership-free-border",
      "--membership-free-glow",
      "--membership-pro-accent",
      "--membership-pro-accent-secondary",
      "--membership-pro-gradient",
      "--membership-ultra-accent",
      "--membership-ultra-accent-secondary",
      "--membership-ultra-gradient",
      "--membership-selected-border",
      "--membership-current-indicator",
    ]) expect(tokens).toContain(token)
    expect(tokens).toContain("--membership-pro-accent: #8b5cf6")
    expect(tokens).toContain("--membership-ultra-accent: #22d3ee")
  })

  it("implements one accessible controlled selector for all three plans", () => {
    expect(presentation).toContain("export function MembershipPlanSelector")
    expect(presentation).toContain('role="tablist"')
    expect(presentation).toContain('role="tab"')
    expect(presentation).toContain("aria-selected={selected}")
    expect(presentation).toContain("tabIndex={selected ? 0 : -1}")
    expect(presentation).toContain('event.key === "ArrowRight"')
    expect(presentation).toContain('event.key === "Home"')
    expect(presentation).toContain('data-action-id={`membership-plan:${plan}`}')
    expect(presentation).toContain('const plans: ProductPlan[] = ["free", "pro", "ultra"]')
    expect(web).toContain("selectedPlan={selectedPlan}")
    expect(mobile).toContain("selectedPlan={selectedPlan}")
    expect(membershipCss).toContain("min-height: 64px")
    expect(membershipCss).toContain('grid-template-areas:')
    expect(membershipCss).not.toContain("text-overflow: ellipsis")
  })

  it("uses capability-derived Pro and Ultra analytics metrics", () => {
    expect(resolveProductCapabilities({ plan: "free" }).analyticsMaxDays).toBe(0)
    expect(resolveProductCapabilities({ plan: "pro" }).analyticsMaxDays).toBe(30)
    expect(resolveProductCapabilities({ plan: "ultra" }).analyticsMaxDays).toBe(90)
    expect(presentation).toContain("capabilities.analyticsMaxDays")
    expect(presentation).toContain("`${days}-Day Analytics`")
    expect(presentation).toContain("`${days}-Day Intelligence`")
    expect(presentation).toContain("`${days} Günlük İçgörü`")
    expect(presentation).toContain("`${limit} Food Scans per day`")
    expect(heroPresentation.indexOf("{metric &&")).toBeLessThan(heroPresentation.indexOf('className="kui-membership-plan-promise"'))
  })

  it("keeps provider price and checkout state bound to the catalog", () => {
    expect(presentation).toContain("offer?.formattedPrice")
    expect(presentation).toContain("catalogStatus === \"locked\"")
    expect(presentation).toContain("catalogStatus !== \"ready\" || !offer")
    expect(presentation).toContain("purchaseState === \"pending\"")
    expect(presentation).not.toMatch(/9[,.]99\s*€/)
    expect(presentation).not.toMatch(/27[,.]99\s*€/)
    expect(web).toContain("selectedOffer")
    expect(mobile).toContain("selectedOffer")
  })

  it("keeps Free useful without inventing analytics or changing its policy", () => {
    const free = resolveProductCapabilities({ plan: "free" })
    expect(free.analyticsMaxDays).toBe(0)
    expect(free.foodScanPolicy).toEqual({ mode: "daily_limit", limit: 3 })
    expect(presentation).toContain("Manual nutrition tracking")
    expect(presentation).toContain("Basic workout logging")
    expect(presentation).toContain("Start your daily loop.")
    expect(presentation).toContain("Starte deinen täglichen Ablauf.")
    expect(presentation).toContain("Günlük akışına başla.")
    expect(presentation).toContain("Previewing ${plan}")
    expect(presentation).toContain("Current plan: ${plan}")
    expect(heroPresentation).toContain("!isCurrent && <div")
    expect(heroPresentation).not.toContain("isCurrent ? c.currentPlan")
    expect(heroPresentation).not.toContain("isCurrent ? presentation.label")
    expect(currentPlanPresentation.match(/presentation\.label/g)).toHaveLength(1)
    expect(currentPlanPresentation).not.toContain("c.planStatus")
    expect(currentPlanPresentation).not.toContain("kui-membership-current-meta")
    expect(heroPresentation.match(/className="kui-membership-plan-hero"/g)).toHaveLength(1)
  })

  it("renders Prepared by Kryvio only for a real canonical Ultra item", () => {
    expect(presentation).toContain('if (plan !== "ultra" || !capabilities.preparedActivity || items.length === 0) return null')
    expect(presentation).toContain("items.slice(0, 3).map")
    expect(web).toContain("selectedPlan === currentPlan && <MembershipPreparedToday")
    expect(mobile).toContain("selectedPlan === plan && <MembershipPreparedToday")
  })

  it("uses task disclosure and selected-plan emphasis instead of a text wall", () => {
    expect(presentation).toContain("<details")
    expect(presentation).toContain('key={`${row.id}:${selectedPlan}`}')
    expect(presentation).toContain('className={plan === selectedPlan ? "is-selected" : ""}')
    for (const task of ["tracking", "analytics", "coach", "adaptation", "preparation"]) {
      expect(presentation).toContain(`${task}:`)
    }
  })

  it("uses the same Pro and Ultra identity on contextual entitlement gates", () => {
    expect(presentation).toContain('feature === "analytics" ? "pro" : "ultra"')
    expect(presentation).toContain("kui-membership-plan-${targetPlan}")
    expect(membershipCss).toContain(".kui-entitlement-gate,")
  })

  it("keeps decorative motion non-interactive and removes it under Reduced Motion", () => {
    expect(membershipCss).toContain("pointer-events: none")
    expect(tokens).toContain('@media (prefers-reduced-motion: reduce)')
    expect(tokens).toContain(".kui-membership-plan-ambient,")
    expect(tokens).toContain("animation: none !important")
    expect(membershipCss).not.toContain("infinite")
    expect(membershipCss).not.toContain("requestAnimationFrame")
    expect(membershipCss).not.toContain("text-overflow: ellipsis")
    expect(membershipCss).toContain("min-height: 19rem")
    expect(membershipCss).not.toContain("minmax(8.75rem, auto)")
    expect(presentation).not.toContain("kui-membership-plan-detail-insight")
    expect(presentation).not.toContain("See what changed across nutrition, training and recovery.")
    expect(presentation).not.toContain("Understand longer-term patterns across nutrition, training and recovery.")
    expect(presentation).toContain('aria-hidden="true"')
    expect(presentation).toContain("setOutgoingCore(previousCore)")
    expect(presentation).toContain("setTransitionRevision")
    expect(presentation).toContain("}, 220)")
    expect(membershipCss).toContain(".kui-membership-plan-hero-layer.is-outgoing")
    expect(membershipCss).toContain(".kui-membership-plan-hero-layer.is-entering")
    expect(membershipCss).toContain("translate3d(0, -4px, 0)")
    expect(membershipCss).toContain("translate3d(0, 6px, 0)")
    expect(membershipCss).toContain("210ms var(--ease-emphasized)")
    expect(membershipCss).toContain("pointer-events: none")
    expect(web).not.toContain("key={selectedPlan}")
    expect(mobile).not.toContain("key={selectedPlan}")
    expect(visualQa).not.toContain("key={selectedPlan}")
  })

  it("pauses plan motion when hidden or outside the viewport", () => {
    expect(presentation).toContain('document.addEventListener("visibilitychange", sync)')
    expect(presentation).toContain("new IntersectionObserver")
    expect(presentation).toContain('node.dataset.motion = document.hidden || !inView ? "paused" : "running"')
    expect(membershipCss).toContain('[data-motion="paused"]')
  })

  it("keeps Manage, Restore, Fair Use and large-text layout visible", () => {
    expect(presentation).toContain("MembershipAccountActions")
    expect(presentation).toContain("MembershipLegalLinks")
    expect(presentation).toContain('capabilities.foodScanPolicy.mode === "fair_use_unlimited"')
    expect(tokens).toContain("@media (max-width: 700px)")
    expect(tokens).toContain("@media (max-width: 420px)")
    expect(membershipCss).toContain("overflow-wrap: anywhere")
    expect(tokens).toContain("@media (prefers-reduced-motion: reduce)")
    expect(tokens).toContain(".kui-membership-plan-hero-layer")
    expect(membershipCss).not.toContain("overflow-x: hidden")
  })

  it("does not introduce local entitlement or billing mutation", () => {
    expect(presentation).not.toContain('isUltra: true')
    expect(presentation).not.toContain('tier: "ultra"')
    expect(web).toContain("bootstrap?.truth.currentPlan")
    expect(mobile).toContain("data?.truth.currentPlan")
    expect(web).not.toContain("setCurrentPlan")
    expect(mobile).not.toContain("setCurrentPlan")
  })
})
