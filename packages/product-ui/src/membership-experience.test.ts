import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const presentation = readFileSync(new URL("./subscription.tsx", import.meta.url), "utf8")
const premiumScreen = readFileSync(new URL("../../../components/screens/PremiumScreen.tsx", import.meta.url), "utf8")
const mobileMembership = readFileSync(new URL("../../../mobile/src/secondary.tsx", import.meta.url), "utf8")
const tokens = readFileSync(new URL("./tokens.css", import.meta.url), "utf8")
const membershipTokens = tokens.slice(tokens.indexOf("/* Membership:"))

describe("membership hierarchy", () => {
  it("uses the server Product Truth snapshot for the current web and mobile plan", () => {
    expect(premiumScreen).toContain("bootstrap?.truth.currentPlan")
    expect(premiumScreen).toContain("bootstrap?.truth.capabilities")
    expect(mobileMembership).toContain("data?.truth.currentPlan")
    expect(mobileMembership).toContain("data?.truth.capabilities")
  })

  it("supports pending, grace, expired, and store error presentation", () => {
    for (const status of ["pending", "grace_period", "expired"]) expect(presentation).toContain(`${status}:`)
    expect(premiumScreen).toContain('catalog.status === "locked"')
    expect(premiumScreen).toContain('<ProductState kind="error"')
    expect(mobileMembership).toContain('kind={catalog.status === "unavailable" ? "error" : "empty"}')
  })

  it("renders Prepared by Kryvio only for real Ultra activity", () => {
    expect(presentation).toContain('if (plan !== "ultra" || !capabilities.preparedActivity || items.length === 0) return null')
    expect(presentation).toContain("items.slice(0, 3).map")
    expect(premiumScreen).toContain("items={dailyView?.prepared ?? []}")
    expect(mobileMembership).toContain("items={dailyView?.prepared ?? []}")
  })

  it("groups comparison by Tracking, Analytics, Coach, Adaptation, and Preparation", () => {
    for (const task of ["tracking", "analytics", "coach", "adaptation", "preparation"]) {
      expect(presentation).toContain(`${task}:`)
    }
    expect(presentation).toContain('const ids: MembershipTaskId[] = ["tracking", "analytics", "coach", "adaptation", "preparation"]')
  })

  it("keeps Manage Subscription and Restore Purchases visible in DE, EN, and TR", () => {
    for (const label of ["Abo verwalten", "Manage subscription", "Aboneliği yönet", "Käufe wiederherstellen", "Restore purchases", "Satın alımları geri yükle"]) {
      expect(presentation).toContain(label)
    }
    expect(premiumScreen).toContain("<MembershipAccountActions")
    expect(mobileMembership).toContain("<MembershipAccountActions")
    expect(premiumScreen).toContain('manageDisabled={!session || currentPlan === "free"}')
    expect(premiumScreen).not.toContain('manageDisabled={!session || currentPlan === "free" || catalog.status === "locked"}')
  })

  it("shows Fair Use directly beside the unlimited scan policy", () => {
    expect(presentation).toContain('unlimited: "Unbegrenzt bei normaler persönlicher Nutzung."')
    expect(presentation).toContain('fairUseApplies: "Fair Use gilt."')
    expect(presentation).toContain('unlimited: "Unlimited for normal personal use."')
    expect(presentation).toContain('fairUseApplies: "Fair Use applies."')
    expect(presentation).toContain('unlimited: "Normal kişisel kullanımda sınırsız."')
    expect(presentation).toContain('fairUseApplies: "Adil Kullanım geçerlidir."')
    expect(presentation).toContain('capabilities.foodScanPolicy.mode === "fair_use_unlimited"')
  })

  it("uses provider formatted prices and contains no hardcoded membership price", () => {
    expect(presentation).toContain("item.formattedPrice")
    expect(premiumScreen).toContain("currentOffer?.formattedPrice")
    expect(mobileMembership).toContain("currentOffer?.formattedPrice")
    expect(premiumScreen).not.toMatch(/9[,.]99\s*€/)
    expect(premiumScreen).not.toMatch(/27[,.]99\s*€/)
  })

  it("contains responsive large-text layouts without clipping membership copy", () => {
    expect(membershipTokens).toContain("@media (max-width: 700px)")
    expect(membershipTokens).toContain("overflow-wrap: anywhere")
    expect(membershipTokens).toContain("grid-template-columns: minmax(0, 1fr)")
    expect(membershipTokens).not.toContain("text-overflow: ellipsis")
    expect(membershipTokens).not.toContain("--space-7")
  })
})
