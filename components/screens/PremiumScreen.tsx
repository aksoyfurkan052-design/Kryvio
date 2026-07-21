"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Check, CreditCard, LockKeyhole, MessageSquare, Settings2 } from "lucide-react"
import {
  resolveProductCapabilities,
  unavailableBillingCatalog,
  type BillingCatalog,
  type BillingCatalogItem,
  type BillingPurchaseState,
  type ProductCapabilityName,
} from "@kryvio/core"
import {
  KryvioSystemIcon,
  ProductButton,
  ProductState,
  ScreenSection,
  SectionHeader,
  StatusChip,
} from "@kryvio/product-ui"
import { AppShell } from "@/components/layout/AppShell"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { t } from "@/lib/i18n"

const proFeatures: Array<{ capability: ProductCapabilityName; icon: "cookbook" | "nutrition" | "devices" | "supplements" | "training"; key: string }> = [
  { capability: "cookbook", icon: "cookbook", key: "membershipCookbook" },
  { capability: "aiFoodScan", icon: "nutrition", key: "membershipScans" },
  { capability: "deviceSync", icon: "devices", key: "membershipDevices" },
  { capability: "supplements", icon: "supplements", key: "membershipSupplements" },
  { capability: "workoutTracking", icon: "training", key: "membershipTraining" },
]

const ultraFeatures: Array<{ capability: ProductCapabilityName; icon: "healthInsights" | "mobility" | "analytics" | "coach"; key: string }> = [
  { capability: "advancedRecovery", icon: "healthInsights", key: "membershipRecovery" },
  { capability: "adaptiveTraining", icon: "mobility", key: "membershipAdaptiveTraining" },
  { capability: "dataAwareCoach", icon: "coach", key: "membershipCoach" },
  { capability: "weeklyReport", icon: "analytics", key: "membershipReports" },
]

export function PremiumScreen() {
  const { state, session, reloadLiveData } = useFitCore()
  const locale = state.settings.locale
  const currentPlan = state.user.plan
  const [catalog, setCatalog] = useState<BillingCatalog>(() => unavailableBillingCatalog("stripe", "store_unavailable"))
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogAttempt, setCatalogAttempt] = useState(0)
  const [purchaseState, setPurchaseState] = useState<BillingPurchaseState>("idle")
  const [activeAction, setActiveAction] = useState("")
  const [billingMessage, setBillingMessage] = useState("")
  const currentCapabilities = resolveProductCapabilities({ plan: currentPlan, barcodeCredits: state.rewardWallet.barcodeScanCredits, aiScanCredits: state.rewardWallet.aiScanCredits })
  const proCapabilities = resolveProductCapabilities({ plan: "pro" })
  const ultraCapabilities = resolveProductCapabilities({ plan: "ultra" })
  const betaLabel = state.betaAccess.granted ? t(locale, "membershipBetaActive") : t(locale, "membershipBetaLocked")

  useEffect(() => {
    if (typeof window === "undefined") return
    const checkout = new URLSearchParams(window.location.search).get("checkout")
    if (checkout === "success") {
      setPurchaseState("active")
      setBillingMessage(t(locale, "membershipPurchaseSuccess"))
      void reloadLiveData()
    } else if (checkout === "canceled") {
      setPurchaseState("canceled")
      setBillingMessage(t(locale, "membershipPurchaseCanceled"))
    }
    if (checkout) window.history.replaceState({}, "", window.location.pathname)
  }, [locale, reloadLiveData])

  useEffect(() => {
    if (!session?.access_token) {
      setCatalogLoading(false)
      return
    }
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 12_000)
    setCatalogLoading(true)
    setBillingMessage("")
    void fetch("/api/billing/catalog?provider=stripe", {
      headers: { Authorization: `Bearer ${session.access_token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("catalog_unavailable")
        return response.json() as Promise<BillingCatalog>
      })
      .then(setCatalog)
      .catch(() => setCatalog(unavailableBillingCatalog("stripe", "store_unavailable")))
      .finally(() => {
        window.clearTimeout(timeout)
        setCatalogLoading(false)
      })
    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [catalogAttempt, session?.access_token])

  const products = useMemo(() => [...catalog.products].sort((a, b) => {
    if (a.plan !== b.plan) return a.plan === "pro" ? -1 : 1
    return a.billingPeriod === "P1M" ? -1 : 1
  }), [catalog.products])

  const openBillingUrl = useCallback(async (path: string, action: string, body?: Record<string, string>) => {
    if (!session?.access_token || activeAction) return
    setActiveAction(action)
    setPurchaseState("loading")
    setBillingMessage(t(locale, "membershipCheckoutLoading"))
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Idempotency-Key": crypto.randomUUID(),
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      const payload = await response.json().catch(() => ({})) as { url?: string }
      if (!response.ok || !payload.url) throw new Error("checkout_unavailable")
      window.location.assign(payload.url)
    } catch {
      setPurchaseState("failed")
      setBillingMessage(t(locale, "membershipCheckoutFailed"))
      setActiveAction("")
    }
  }, [activeAction, locale, session?.access_token])

  const beginCheckout = useCallback((item: BillingCatalogItem) => {
    const billing = item.billingPeriod === "P1Y" ? "yearly" : "monthly"
    void openBillingUrl("/api/stripe/checkout", `${item.plan}-${billing}`, { plan: item.plan, billing, returnTarget: "web" })
  }, [openBillingUrl])

  const manageSubscription = useCallback(() => {
    void openBillingUrl("/api/stripe/portal", "portal")
  }, [openBillingUrl])

  return <AppShell title={t(locale, "premium")}><div className="mobile-page mx-auto max-w-5xl space-y-9">
    <header className="membership-hero">
      <div><p>{t(locale, "premium")}</p><h1>{t(locale, "membershipTitle")}</h1><span>{t(locale, "membershipBody")}</span></div>
      <aside><small>{t(locale, "currentPlan")}</small><strong>{currentPlan.toUpperCase()}</strong><StatusChip tone={state.betaAccess.granted ? "success" : "warning"}>{betaLabel}</StatusChip></aside>
    </header>

    <div className="membership-plans">
      <PlanColumn title="Pro" subtitle={t(locale, "membershipProTitle")} body={t(locale, "membershipProBody")} active={currentPlan === "pro"} features={proFeatures.map((feature) => ({ ...feature, enabled: proCapabilities[feature.capability], current: currentCapabilities[feature.capability] }))} locale={locale} />
      <PlanColumn title="Ultra" subtitle={t(locale, "membershipUltraTitle")} body={t(locale, "membershipUltraBody")} active={currentPlan === "ultra"} ultra features={ultraFeatures.map((feature) => ({ ...feature, enabled: ultraCapabilities[feature.capability], current: currentCapabilities[feature.capability] }))} locale={locale} />
    </div>

    <ScreenSection className="membership-billing" labelledBy="membership-billing-title">
      <SectionHeader id="membership-billing-title" eyebrow={t(locale, "premium")} title={t(locale, "membershipStoreTitle")} detail={t(locale, "membershipStoreBody")} />
      {catalogLoading ? <ProductState kind="loading" title={t(locale, "membershipLoading")} body={t(locale, "membershipLoadingBody")} /> : catalog.status === "ready" ? <>
        {currentPlan !== "free" && !state.betaAccess.granted ? <div className="membership-manage">
          <div><CreditCard aria-hidden="true" /><span><strong>{currentPlan.toUpperCase()}</strong><small>{t(locale, "activePlan")}</small></span></div>
          <ProductButton variant="secondary" loading={activeAction === "portal"} onClick={manageSubscription}><Settings2 aria-hidden="true" />{t(locale, "membershipManage")}</ProductButton>
        </div> : <div className="membership-products">{products.map((item) => <BillingProduct key={`${item.plan}-${item.billingPeriod}`} item={item} locale={locale} loading={activeAction === `${item.plan}-${item.billingPeriod === "P1Y" ? "yearly" : "monthly"}`} disabled={Boolean(activeAction) || !item.available} onChoose={() => beginCheckout(item)} />)}</div>}
      </> : catalog.status === "locked" ? <LockedBeta locale={locale} betaLabel={betaLabel} /> : <ProductState kind="error" title={t(locale, "membershipStoreUnavailable")} body={t(locale, "membershipCheckoutFailed")} actionLabel={t(locale, "tryAgain")} onAction={() => setCatalogAttempt((value) => value + 1)} />}
      {billingMessage && <p className={`membership-billing-message membership-billing-${purchaseState}`} role={purchaseState === "failed" ? "alert" : "status"} aria-live="polite">{billingMessage}</p>}
    </ScreenSection>

    {catalog.status !== "locked" && <ScreenSection className="membership-beta" labelledBy="membership-beta-title">
      <SectionHeader id="membership-beta-title" eyebrow={t(locale, "membershipBetaEyebrow")} title={betaLabel} />
      <a href="/feedback"><MessageSquare aria-hidden="true" />{t(locale, "membershipFeedback")}</a>
    </ScreenSection>}
  </div></AppShell>
}

function LockedBeta({ locale, betaLabel }: { locale: "de" | "en" | "tr"; betaLabel: string }) {
  return <div className="membership-locked"><LockKeyhole aria-hidden="true" /><div><strong>{betaLabel}</strong><p>{t(locale, "membershipPaymentLocked")}</p><a href="/feedback"><MessageSquare aria-hidden="true" />{t(locale, "membershipFeedback")}</a></div></div>
}

function BillingProduct({ item, locale, loading, disabled, onChoose }: { item: BillingCatalogItem; locale: "de" | "en" | "tr"; loading: boolean; disabled: boolean; onChoose: () => void }) {
  const formattedPrice = formatCatalogPrice(item, locale)
  const period = item.billingPeriod === "P1Y" ? t(locale, "membershipYearly") : t(locale, "membershipMonthly")
  return <article className={`membership-product ${item.plan === "ultra" ? "membership-product-ultra" : ""}`}>
    <div><small>{item.title}</small><strong>{formattedPrice}</strong><span>{period}</span></div>
    <ProductButton variant={item.plan === "ultra" ? "primary" : "secondary"} loading={loading} disabled={disabled} onClick={onChoose}>{t(locale, "membershipChoose")} {item.plan === "ultra" ? "Ultra" : "Pro"}</ProductButton>
  </article>
}

function formatCatalogPrice(item: BillingCatalogItem, locale: "de" | "en" | "tr") {
  if (item.priceAmountMicros !== null && item.priceCurrencyCode) {
    try {
      return new Intl.NumberFormat(locale, { style: "currency", currency: item.priceCurrencyCode }).format(item.priceAmountMicros / 1_000_000)
    } catch {}
  }
  return item.formattedPrice
}

function PlanColumn({ title, subtitle, body, active, ultra = false, features, locale }: { title: string; subtitle: string; body: string; active: boolean; ultra?: boolean; features: Array<{ capability: ProductCapabilityName; icon: "cookbook" | "nutrition" | "devices" | "supplements" | "training" | "healthInsights" | "mobility" | "analytics" | "coach"; key: string; enabled: boolean; current: boolean }>; locale: "de" | "en" | "tr" }) {
  return <section className={`membership-plan ${ultra ? "membership-plan-ultra" : ""}`}>
    <header><div><p>{title}</p><h2>{subtitle}</h2><span>{body}</span></div>{active && <StatusChip tone={ultra ? "ultra" : "info"}>{t(locale, "activePlan")}</StatusChip>}</header>
    <div>{features.map((feature) => <article key={feature.capability}><KryvioSystemIcon name={feature.icon} size={28} /><span><strong>{t(locale, feature.key)}</strong><small>{feature.current ? t(locale, "membershipIncluded") : title}</small></span>{feature.enabled ? <Check aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}</article>)}</div>
  </section>
}
