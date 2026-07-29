import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8")
const nutrition = read("components/screens/NutritionScreen.tsx")
const scanner = read("components/overlays/ScannerOverlay.tsx")
const coach = read("components/screens/AiScreen.tsx")
const today = read("components/screens/DashboardScreen.tsx")
const recovery = read("components/screens/RecoveryScreen.tsx")
const mobile = read("mobile/src/App.tsx")
const mobileApi = read("mobile/src/api.ts")
const mobileNetwork = read("mobile/src/network.ts")
const androidNetwork = read("mobile/android/app/src/main/java/com/kryvio/app/KryvioNetworkPlugin.java")

describe("offline, empty and error integration contracts", () => {
  it("routes all scoped Web flows through the central state presentation", () => {
    expect(nutrition).toContain('context="nutrition_search"')
    expect(scanner).toContain('context={mode === "food" ? "food_scan" : "barcode"}')
    expect(coach).toContain('context="coach"')
    expect(today).toContain('context="today_refresh"')
    expect(recovery).toContain('context="recovery_refresh"')
    expect(recovery).toContain('context="bootstrap"')
  })

  it("keeps successful no-result responses separate from transport failures", () => {
    expect(nutrition).toContain('setSearchState(next.staples.length || next.brands.length ? null : "no_result")')
    expect(nutrition).toContain("classifyProductState(error")
    expect(mobile).toContain('kind: "no_result"')
    expect(mobile).toContain("classifyProductState(requestError")
  })

  it("uses deadline-aware native search and barcode requests", () => {
    expect(mobileApi).toContain("apiJson<{ groups?")
    expect(mobileApi).toContain("apiJson<{ found?")
    expect(mobileApi).toContain("12_000")
    expect(mobileApi).toContain('serverCode: "not_found"')
  })

  it("uses native Android connectivity before classifying a deadline as timeout", () => {
    expect(mobileApi).toContain("await isDeviceOffline()")
    expect(mobileApi.indexOf("await isDeviceOffline()")).toBeLessThan(mobileApi.indexOf("controller.signal.aborted"))
    expect(mobileApi).toContain('if (await isDeviceOffline()) throw new MobileBootstrapError("offline"')
    expect(mobileNetwork).toContain('registerPlugin<KryvioNetworkPlugin>("KryvioNetwork")')
    expect(androidNetwork).toContain("NET_CAPABILITY_VALIDATED")
    expect(androidNetwork).toContain("TRANSPORT_CELLULAR")
  })

  it("keeps cached Today and Recovery content rendered during refresh failures", () => {
    expect(today.indexOf('context="today_refresh"')).toBeLessThan(today.indexOf("<DailyDecisionHero"))
    expect(recovery.indexOf('context="recovery_refresh"')).toBeLessThan(recovery.indexOf("<RecoveryHero"))
    expect(mobile).toContain('context="today_refresh"')
    expect(mobile).toContain('context="recovery_refresh"')
  })

  it("prevents duplicate search, scan, coach and analytics retries while requests are active", () => {
    expect(nutrition).toContain("if (searchLoading) return")
    expect(mobile).toContain("const nutritionActionRef = useRef(new ActionGate(recordQaAction))")
    expect(mobile).toContain("if (nutritionFlightRef.current) return nutritionFlightRef.current")
    expect(mobile).toContain("const coachActionRef = useRef(new ActionGate(recordQaAction))")
    expect(mobile).toContain("if (coachFlightRef.current) return coachFlightRef.current")
    expect(coach).toContain("requestInFlightRef.current")
    expect(recovery).toContain("analyticsLoading")
  })
})
