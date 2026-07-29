import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const webCoach = readFileSync(new URL("../components/screens/AiScreen.tsx", import.meta.url), "utf8")
const webRecovery = readFileSync(new URL("../components/screens/RecoveryScreen.tsx", import.meta.url), "utf8")
const mobile = readFileSync(new URL("../mobile/src/App.tsx", import.meta.url), "utf8")
const mobileMembership = readFileSync(new URL("../mobile/src/secondary.tsx", import.meta.url), "utf8")
const coachRoute = readFileSync(new URL("../app/api/ai/coach/route.ts", import.meta.url), "utf8")
const privacyExportRoute = readFileSync(new URL("../app/api/privacy/export/route.ts", import.meta.url), "utf8")
const accountDeleteRoute = readFileSync(new URL("../app/api/privacy/account/route.ts", import.meta.url), "utf8")
const foodAnalysis = readFileSync(new URL("ai/foodAnalysis.ts", import.meta.url), "utf8")
const webScanner = readFileSync(new URL("../components/overlays/ScannerOverlay.tsx", import.meta.url), "utf8")

describe("subscription integration", () => {
  it("gates personalized Coach before consent prompts in both clients and the server", () => {
    expect(webCoach).toContain("!capabilities.coachAnalysis")
    expect(mobile).toContain("!data.capabilities.coachAnalysis")
    expect(coachRoute.indexOf('getAiAccessPolicy(auth, "coach")')).toBeLessThan(coachRoute.indexOf("getHealthConsentState(auth)"))
  })

  it("uses the centralized analytics ceiling on web and mobile", () => {
    expect(webRecovery).toContain("analyticsRangesForMaxDays(analyticsMaxDays)")
    expect(mobile).toContain("analyticsRangesForMaxDays(data.capabilities.analyticsMaxDays)")
    expect(webRecovery).toContain('feature="analytics"')
    expect(mobile).toContain('feature="analytics"')
  })

  it("keeps Restore and Fair Use visible on the native membership surface", () => {
    expect(mobileMembership).toContain("billingText.restore")
    expect(mobileMembership).toContain('onOpenLegal("fairUse")')
    expect(mobileMembership).toContain("MembershipPlanHero")
    expect(mobileMembership).toContain("MembershipPlanSelector")
  })

  it("never places privacy export or account deletion behind a plan gate", () => {
    for (const source of [privacyExportRoute, accountDeleteRoute]) {
      expect(source).not.toContain("getEntitlement")
      expect(source).not.toContain("resolveProductCapabilities")
      expect(source).not.toContain("upgrade_required")
    }
  })

  it("keeps manual Food Scan fallbacks visible after a quota or Fair Use throttle", () => {
    expect(foodAnalysis).toContain("Deine 3 kostenlosen Food Scans sind heute verwendet")
    expect(foodAnalysis).toContain('reason === "fair_use_throttled"')
    expect(webScanner).toContain("onManual")
    expect(mobile).toContain("manualFood")
  })
})
