import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const mobile = readFileSync(new URL("./secondary.tsx", import.meta.url), "utf8")
const app = readFileSync(new URL("./App.tsx", import.meta.url), "utf8")
const shared = readFileSync(new URL("../../packages/product-ui/src/account.tsx", import.meta.url), "utf8")
const tokens = readFileSync(new URL("../../packages/product-ui/src/tokens.css", import.meta.url), "utf8")

describe("account and profile integration", () => {
  it("uses the canonical capability snapshot for the current mobile plan", () => {
    expect(mobile).toContain("data.truth.currentPlan ?? data.entitlement?.plan")
    expect(mobile).toContain("data?.truth.currentPlan ?? data?.entitlement?.plan")
  })

  it("keeps export and account deletion visible and ungated", () => {
    expect(mobile).toContain('label={privacyCopy.export}')
    expect(mobile).toContain('label={privacyCopy.delete}')
    expect(mobile).not.toMatch(/capabilit(?:y|ies)[^\n]{0,120}privacyCopy\.(?:export|delete)/)
  })

  it("keeps detail back navigation in the existing deterministic route stack", () => {
    expect(app).toContain('else if (moreView !== "hub") setMoreView("hub")')
    expect(app).toContain('onMembership={() => setMoreView("premium")}')
    expect(app).toContain('onDevices={() => setMoreView("devices")}')
  })

  it("keeps account rows accessible at or above the 48 dp target", () => {
    expect(shared).toContain('className = `kui-account-row')
    expect(tokens).toMatch(/\.kui-account-row\s*\{[\s\S]*?min-height:\s*60px;/)
  })
})
