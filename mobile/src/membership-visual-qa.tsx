import { StrictMode, useState } from "react"
import { createRoot } from "react-dom/client"
import {
  resolveProductCapabilities,
  type BillingCatalogItem,
  type BillingCatalogStatus,
  type BillingPurchaseState,
  type EntitlementSnapshot,
  type ProductLocale,
  type ProductPlan,
} from "@kryvio/core"
import {
  ContextualEntitlementGate,
  MembershipAccountActions,
  MembershipCurrentPlan,
  MembershipLegalLinks,
  MembershipPlanComparison,
  MembershipPlanHero,
  MembershipPlanSelector,
  MembershipPreparedToday,
} from "@kryvio/product-ui"
import "@kryvio/product-ui/tokens.css"
import "./styles.css"
import "./membership-visual-qa.css"

const params = new URLSearchParams(window.location.search)
const locale = normalizeLocale(params.get("locale"))
const initialPlan = normalizePlan(params.get("plan"))
const currentPlan = normalizePlan(params.get("current"))
const qaState = normalizeQaState(params.get("state"))
const fontScale = params.get("font") === "1.5" ? 1.5 : params.get("font") === "1.3" ? 1.3 : 1

document.documentElement.lang = locale
if (fontScale !== 1) document.documentElement.style.fontSize = `${fontScale * 100}%`

const capabilitiesByPlan = {
  free: resolveProductCapabilities({ plan: "free" }),
  pro: resolveProductCapabilities({ plan: "pro" }),
  ultra: resolveProductCapabilities({ plan: "ultra" }),
}

function MembershipVisualQa() {
  const [selectedPlan, setSelectedPlan] = useState<ProductPlan>(initialPlan)
  const status: EntitlementSnapshot["status"] = qaState === "grace" ? "grace_period" : qaState === "expired" ? "expired" : "active"
  const catalogStatus: BillingCatalogStatus | "loading" = qaState === "loading"
    ? "loading"
    : qaState === "error"
      ? "unavailable"
      : qaState === "locked"
        ? "locked"
        : "ready"
  const purchaseState: BillingPurchaseState = qaState === "pending" ? "pending" : "idle"
  const offer = selectedPlan === "free" || catalogStatus !== "ready" ? null : qaOffer(selectedPlan, locale)

  return <main className="membership-visual-qa" data-qa-only="true" data-state={qaState}>
    <p className="membership-visual-qa-label">Presentation QA · synthetic catalog label · no user data</p>
    <MembershipCurrentPlan locale={locale} plan={currentPlan} status={status} />
    <MembershipPlanSelector locale={locale} selectedPlan={selectedPlan} currentPlan={currentPlan} onSelect={setSelectedPlan} />
    <MembershipPlanHero
      locale={locale}
      plan={selectedPlan}
      currentPlan={currentPlan}
      status={status}
      capabilities={capabilitiesByPlan[selectedPlan]}
      offer={offer}
      catalogStatus={catalogStatus}
      purchaseState={purchaseState}
      fairUseHref="#fair-use"
      onChoose={() => undefined}
    />
    <MembershipPreparedToday locale={locale} plan={currentPlan} capabilities={capabilitiesByPlan[currentPlan]} items={[]} />
    <MembershipPlanComparison locale={locale} selectedPlan={selectedPlan} capabilitiesByPlan={capabilitiesByPlan} fairUseHref="#fair-use" />
    <MembershipAccountActions locale={locale} onManage={() => undefined} onRestore={() => undefined} />
    <MembershipLegalLinks locale={locale} termsHref="#terms" fairUseHref="#fair-use" />
    <section className="membership-visual-qa-paywalls" aria-label="Presentation QA paywalls">
      <ContextualEntitlementGate locale={locale} feature="analytics" onUpgrade={() => undefined} />
      <ContextualEntitlementGate locale={locale} feature="analytics90" onUpgrade={() => undefined} />
      <ContextualEntitlementGate locale={locale} feature="coach" onUpgrade={() => undefined} />
    </section>
  </main>
}

function qaOffer(plan: Exclude<ProductPlan, "free">, selectedLocale: ProductLocale): BillingCatalogItem {
  const formattedPrice = selectedLocale === "de" ? "QA-Providerpreis" : selectedLocale === "tr" ? "QA sağlayıcı fiyatı" : "QA provider price"
  return {
    plan,
    provider: "google_play",
    productId: `qa-${plan}`,
    basePlanId: "qa-monthly",
    offerToken: null,
    title: `Kryvio ${plan === "pro" ? "Pro" : "Ultra"}`,
    formattedPrice,
    priceCurrencyCode: null,
    priceAmountMicros: null,
    billingPeriod: "P1M",
    available: true,
  }
}

function normalizeLocale(value: string | null): ProductLocale {
  return value === "de" || value === "tr" ? value : "en"
}

function normalizePlan(value: string | null): ProductPlan {
  return value === "free" || value === "pro" ? value : "ultra"
}

function normalizeQaState(value: string | null): "ready" | "locked" | "loading" | "error" | "pending" | "grace" | "expired" {
  return value === "ready" || value === "loading" || value === "error" || value === "pending" || value === "grace" || value === "expired" ? value : "locked"
}

createRoot(document.getElementById("root")!).render(<StrictMode><MembershipVisualQa /></StrictMode>)
