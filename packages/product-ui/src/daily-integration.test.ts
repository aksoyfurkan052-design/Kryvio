import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8")
const dashboard = read("components/screens/DashboardScreen.tsx")
const recovery = read("components/screens/RecoveryScreen.tsx")
const mobile = read("mobile/src/App.tsx")
const appShell = read("components/layout/AppShell.tsx")

describe("Part 5 Web and Android integration contracts", () => {
  it("builds Today and Recovery from the shared Product Truth view model", () => {
    expect(dashboard).toContain("buildDailyIntelligenceView({")
    expect(dashboard).toContain("truth: productTruth")
    expect(recovery).toContain("truth: bootstrap.truth")
    expect(mobile.match(/buildDailyIntelligenceView\(\{/g)?.length).toBeGreaterThanOrEqual(2)
    expect(mobile).toContain("truth: data.truth")
  })

  it("renders the shared decision, readiness, evidence and prepared-work components on both platforms", () => {
    for (const component of ["DailyDecisionHero", "ReadinessSummary", "EvidenceSheet", "PreparedByKryvio"]) {
      expect(dashboard).toContain(`<${component}`)
      expect(mobile).toContain(`<${component}`)
    }
    expect(recovery).toContain("<RecoveryHero")
    expect(mobile).toContain("<RecoveryHero")
  })

  it("keeps notification briefing launches explicit and receipt persistence account-bound", () => {
    expect(mobile).toContain('reason: "notification"')
    expect(mobile).toContain("onBriefingLaunchHandled()")
    expect(mobile).toContain("readMobileBriefingReceipt")
    expect(mobile).toContain("currentAccountStorageScope(session.user.id)")
    expect(dashboard).toContain("readWebBriefingReceipt(userId)")
    expect(dashboard).toContain("writeWebBriefingReceipt(session.user.id")
    expect(dashboard).toContain('params.delete("briefing")')
  })

  it("keeps the root header compact and separate from the Kryvio mark", () => {
    const rootTopBar = appShell.slice(appShell.indexOf("<RootTopBar"), appShell.indexOf("<RootTopBar") + 700)
    expect(rootTopBar).not.toContain("leading={<TitaniumLogo")
    const nativeRootTopBar = mobile.slice(mobile.indexOf("<RootTopBar"), mobile.indexOf("<RootTopBar") + 700)
    expect(nativeRootTopBar).not.toContain("leading={<TitaniumLogo")
  })

  it("does not let an analytics failure discard a valid Recovery Product Truth payload", () => {
    expect(recovery).not.toContain("Promise.all([")
    expect(recovery).toContain("setBootstrap(next)")
    expect(recovery).toContain("setAnalyticsError")
    expect(recovery).toContain("trendsRefreshTitle")
  })

  it("keeps the migrated Today support sections on semantic classes", () => {
    expect(dashboard).toContain("kui-evening-reflection")
    expect(dashboard).toContain("kui-week-review")
    expect(dashboard).not.toContain("border-white/[0.08]")
    expect(dashboard).not.toMatch(/(?:bg|text|border)-\[#[0-9a-f]{3,8}\]/i)
  })

  it("uses shared localized ProductState copy for the native bootstrap failure", () => {
    expect(mobile).toContain("const c = dailyCopy(locale)")
    expect(mobile).toContain("<ProductState")
    expect(mobile).toContain("title={c.dataErrorTitle}")
    expect(mobile).toContain("{c.anotherAccount}")
    expect(mobile).not.toContain('offline: "Kryvio is currently offline')
  })
})
