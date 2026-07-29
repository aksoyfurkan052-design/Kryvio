import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8")
const dashboard = read("components/screens/DashboardScreen.tsx")
const recovery = read("components/screens/RecoveryScreen.tsx")
const premium = read("components/screens/PremiumScreen.tsx")
const coachDailyView = read("components/coach/useCoachDailyView.ts")
const fitCoreProvider = read("components/providers/FitCoreProvider.tsx")
const settings = read("components/screens/SettingsScreen.tsx")
const mobile = read("mobile/src/App.tsx")
const mobileSecondary = read("mobile/src/secondary.tsx")
const appShell = read("components/layout/AppShell.tsx")

describe("Part 5 Web and Android integration contracts", () => {
  it("builds Today and Recovery from the shared Product Truth view model", () => {
    expect(dashboard).toContain("buildDailyIntelligenceView({")
    expect(dashboard).toContain("truth: productTruth")
    expect(recovery).toContain("truth: bootstrap.truth")
    expect(mobile.match(/buildDailyIntelligenceView\(\{/g)?.length).toBeGreaterThanOrEqual(2)
    expect(mobile).toContain("truth: data.truth")
  })

  it("binds every production daily view to the active presentation locale", () => {
    for (const source of [dashboard, recovery, premium, coachDailyView, mobile, mobileSecondary]) {
      const builders = source.match(/buildDailyIntelligenceView\(\{/g)?.length ?? 0
      if (builders === 0) continue
      expect(source.match(/presentationLocale: locale/g)?.length).toBe(builders)
    }
  })

  it("commits locale once without a bootstrap refetch", () => {
    expect(mobile).toContain("createLocalePresentationSnapshot(")
    expect(mobile).toContain("commitLocalePresentation(current, next)")
    expect(mobile).toContain("data-kryvio-locale={locale}")
    expect(mobile).toContain("data-kryvio-locale-revision={localeSnapshot.revision}")
    expect(fitCoreProvider).toContain("document.documentElement.dataset.kryvioLocale = locale")
    expect(settings).toContain('dispatch({ type: "updateSettings"')
    expect(settings).not.toContain('dispatch({ type: "updateProfile", profile: { locale: value } })')

    const changeLocale = mobileSecondary.slice(
      mobileSecondary.indexOf("async function changeLocale"),
      mobileSecondary.indexOf("async function saveAllergies"),
    )
    expect(changeLocale).toContain("onLocale(next)")
    expect(changeLocale).toContain("updateMobileSettings")
    expect(changeLocale).toContain("updateMobileProfile")
    expect(changeLocale).not.toContain("onRefresh()")
  })

  it("uses one localized devices and privacy title per locale", () => {
    expect(mobile).toContain('devices: "Geräte & Datenschutz"')
    expect(mobile).toContain('devices: "Devices & Privacy"')
    expect(mobile).toContain('devices: "Cihazlar ve gizlilik"')
    expect(mobile).not.toContain('devices: "Devices & Datenschutz"')
  })

  it("renders the shared decision, readiness, evidence and prepared-work components on both platforms", () => {
    for (const component of ["DailyDecisionHero", "ReadinessSummary", "EvidenceSheet", "PreparedByKryvio", "TodaySecondaryDetails"]) {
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

  it("selects the visual briefing mode before persisting the unchanged receipt on Web and Android", () => {
    for (const source of [dashboard, mobile]) {
      expect(source).toContain("resolveBriefingPresentationMode({")
      expect(source).toContain("setBriefingMode(")
      expect(source).toContain("mode={briefingMode}")
      expect(source.indexOf("setBriefingMode(resolveBriefingPresentationMode({")).toBeLessThan(source.indexOf("createBriefingReceipt({"))
    }
    expect(mobile).toContain('useNativeBackHandler(briefingOpen, () => setBriefingOpen(false), "fullscreen")')
    expect(dashboard).toContain("actionLabel={daily.openBriefing}")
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
    expect(recovery).toContain('context="recovery_refresh"')
    expect(recovery).toContain("analyticsFailureKind")
  })

  it("keeps the migrated Today support sections on semantic classes", () => {
    expect(dashboard).toContain("kui-evening-reflection")
    expect(dashboard).toContain("kui-week-review")
    expect(dashboard).not.toContain("border-white/[0.08]")
    expect(dashboard).not.toMatch(/(?:bg|text|border)-\[#[0-9a-f]{3,8}\]/i)
  })

  it("keeps secondary Today information behind one disclosure and reflection in the evening", () => {
    expect(dashboard).not.toContain("<ImportantSignals")
    expect(dashboard).not.toContain("<DataBasisSummary")
    expect(mobile).not.toContain("<ImportantSignals")
    expect(mobile).not.toContain("<DataBasisSummary")
    expect(dashboard).toContain('dailyView?.period === "evening"')
    expect(mobile).toContain('dailyView.period === "evening"')

    for (const source of [dashboard, mobile]) {
      expect(source.indexOf("<DailyPlanGroup")).toBeLessThan(source.indexOf("<PreparedByKryvio"))
      expect(source.indexOf("<PreparedByKryvio")).toBeLessThan(source.indexOf("<TodaySecondaryDetails"))
    }
  })

  it("uses shared localized ProductState copy for the native bootstrap failure", () => {
    expect(mobile).toContain("const c = dailyCopy(locale)")
    expect(mobile).toContain("<ProductStateNotice")
    expect(mobile).toContain('fallback: "data_error"')
    expect(mobile).toContain("secondaryActionLabel={c.anotherAccount}")
    expect(mobile).not.toContain('offline: "Kryvio is currently offline')
  })
})
