import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8")
const foundation = read("packages/product-ui/src/foundation.tsx")
const tokens = read("packages/product-ui/src/tokens.css")
const mobile = read("mobile/src/App.tsx")
const mobileStyles = read("mobile/src/styles.css")
const dashboard = read("components/screens/DashboardScreen.tsx")
const recovery = read("components/screens/RecoveryScreen.tsx")

describe("offline and cold-error visual composition", () => {
  it("offers dedicated cold and inline layouts without transform offsets", () => {
    expect(foundation).toContain('layout?: "default" | "inline" | "cold"')
    expect(foundation).toContain("kui-state-layout-${layout}")
    expect(tokens).toContain(".kui-product-state.kui-state-layout-cold")
    expect(tokens).toContain(".kui-product-state.kui-state-layout-inline")
    const coldLayout = tokens.slice(tokens.indexOf(".kui-product-state.kui-state-layout-cold"), tokens.indexOf("@media (max-width: 370px)", tokens.indexOf(".kui-product-state.kui-state-layout-cold")))
    expect(coldLayout).not.toContain("translateY")
    expect(mobileStyles).toContain("align-content: start")
    expect(mobileStyles).toContain("clamp(var(--space-16, 64px), 16dvh")
  })

  it("keeps retry primary, Another Account tertiary and every action touchable", () => {
    expect(tokens).toMatch(/kui-state-layout-cold \.kui-state-actions button:first-child[^}]*min-height: 56px/)
    expect(tokens).toMatch(/kui-state-layout-cold \.kui-state-actions \.kui-state-secondary[^}]*background: transparent/)
    expect(tokens).toContain("min-height: 48px")
    expect(mobile).toContain("secondaryActionLabel={c.anotherAccount}")
    expect(mobile).toContain('context="bootstrap"')
    expect(mobile).toContain('layout="cold"')
  })

  it("announces retry busy state and prevents duplicate bootstrap retries", () => {
    expect(foundation).toContain('aria-busy={kind === "loading" || actionBusy}')
    expect(foundation).toContain('aria-live="polite"')
    expect(foundation).toContain("disabled={actionBusy}")
    expect(mobile).toContain("if (bootstrapRetryFlightRef.current) return bootstrapRetryFlightRef.current")
    expect(mobile).toContain("setBootstrapRetryBusy(true)")
    expect(mobile).toContain("setBootstrapRetryBusy(false)")
    expect(dashboard).toContain("if (dashboardRetryRequestedRef.current) return")
    expect(dashboard).toContain("actionBusy={dashboardRetryBusy}")
    expect(recovery).toContain("if (bootstrapRetryRequestedRef.current) return")
    expect(recovery).toContain("actionBusy={bootstrapRetryBusy}")
  })

  it("keeps cached Product Truth visible with one compact freshness notice", () => {
    expect(mobile).toContain('context="today_refresh" compact layout="inline"')
    expect(mobile).toContain('context="recovery_refresh" compact layout="inline"')
    expect(mobile).toContain("formatProductStateFreshness(locale, dailyView.lastUpdatedAt)")
    expect(dashboard).toContain('context="today_refresh" compact layout="inline"')
    expect(recovery).toContain('layout="inline"')
    expect(mobile.indexOf('context="today_refresh" compact layout="inline"')).toBeLessThan(mobile.indexOf("<DailyDecisionHero"))
  })

  it("shows reconnect feedback only after a completed real retry", () => {
    const retryStart = mobile.indexOf("function retryBootstrap")
    const retryEnd = mobile.indexOf("async function synchronize", retryStart)
    const retrySource = mobile.slice(retryStart, retryEnd)
    expect(retrySource).toContain("refresh(activeSession)")
    expect(retrySource).toContain(".then(() => { setReconnectNotice")
    expect(retrySource).toContain(".catch(() => undefined)")
    expect(retrySource).not.toContain("logout(")
    expect(mobile).toContain('kind="reconnected"')
    expect(mobile).toContain("window.setTimeout")
    expect(dashboard).toContain('kind="reconnected"')
    expect(recovery).toContain('kind="reconnected"')
  })

  it("supports low-height and narrow layouts without horizontal overflow", () => {
    expect(tokens).toContain("@media (max-width: 370px), (max-height: 620px)")
    expect(tokens).toContain("grid-template-columns: 44px minmax(0, 1fr)")
    expect(tokens).toContain("@media (max-width: 340px)")
    expect(mobileStyles).toContain("overflow-y: auto")
    expect(mobileStyles).toContain("width: min(100%, 440px)")
  })
})
