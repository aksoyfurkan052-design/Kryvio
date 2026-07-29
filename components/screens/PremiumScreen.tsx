"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { LockKeyhole, MessageSquare } from "lucide-react"
import {
  resolveProductCapabilities,
  unavailableBillingCatalog,
  type BillingCatalog,
  type BillingCatalogItem,
  type BillingPurchaseState,
  type BootstrapPayloadV8,
  type ProductCapabilities,
  type ProductPlan,
} from "@kryvio/core"
import {
  MembershipAccountActions,
  MembershipCurrentPlan,
  MembershipLegalLinks,
  MembershipOfferList,
  MembershipPlanHero,
  MembershipPlanSelector,
  MembershipPlanComparison,
  MembershipPreparedToday,
  ProductState,
  ScreenSection,
  SectionHeader,
  buildDailyIntelligenceView,
  getSubscriptionCopy,
  membershipOfferKey,
} from "@kryvio/product-ui"
import { AppShell } from "@/components/layout/AppShell"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { t } from "@/lib/i18n"
import { timeZoneHeaders } from "@/lib/utils"

export function PremiumScreen() {
  const { state, session, reloadLiveData } = useFitCore()
  const locale = state.settings.locale
  const membership = getSubscriptionCopy(locale)
  const [bootstrap, setBootstrap] = useState<BootstrapPayloadV8 | null>(null)
  const [bootstrapAttempt, setBootstrapAttempt] = useState(0)
  const [catalog, setCatalog] = useState<BillingCatalog>(() => unavailableBillingCatalog("stripe", "store_unavailable"))
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogAttempt, setCatalogAttempt] = useState(0)
  const [purchaseState, setPurchaseState] = useState<BillingPurchaseState>("idle")
  const [activeAction, setActiveAction] = useState("")
  const [billingMessage, setBillingMessage] = useState("")

  const currentPlan = bootstrap?.truth.currentPlan ?? state.user.plan
  const currentStatus = bootstrap?.truth.subscriptionState ?? (state.betaAccess.granted ? "active" : "inactive")
  const currentCapabilities = bootstrap?.truth.capabilities ?? resolveProductCapabilities({
    plan: currentPlan,
    barcodeCredits: state.rewardWallet.barcodeScanCredits,
    aiScanCredits: state.rewardWallet.aiScanCredits,
  })
  const capabilitiesByPlan = useMemo<Record<ProductPlan, ProductCapabilities>>(() => ({
    free: resolveProductCapabilities({ plan: "free" }),
    pro: resolveProductCapabilities({ plan: "pro" }),
    ultra: resolveProductCapabilities({ plan: "ultra" }),
  }), [])
  const [selectedPlan, setSelectedPlan] = useState<ProductPlan>(() => currentPlan)
  const selectedCapabilities = selectedPlan === currentPlan ? currentCapabilities : capabilitiesByPlan[selectedPlan]
  const betaLabel = state.betaAccess.granted ? t(locale, "membershipBetaActive") : t(locale, "membershipBetaLocked")

  useEffect(() => {
    if (typeof window === "undefined") return
    const checkout = new URLSearchParams(window.location.search).get("checkout")
    if (checkout === "success") {
      setPurchaseState("active")
      setBillingMessage(t(locale, "membershipPurchaseSuccess"))
      void reloadLiveData()
      setBootstrapAttempt((value) => value + 1)
    } else if (checkout === "canceled") {
      setPurchaseState("canceled")
      setBillingMessage(t(locale, "membershipPurchaseCanceled"))
    }
    if (checkout) window.history.replaceState({}, "", window.location.pathname)
  }, [locale, reloadLiveData])

  useEffect(() => {
    if (!session?.access_token) return
    const controller = new AbortController()
    void fetch("/api/app/bootstrap", {
      headers: { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() },
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("membership_snapshot_unavailable")
      const payload = await response.json() as BootstrapPayloadV8
      if (payload.version !== 8 || payload.truth?.payloadVersion !== 8) throw new Error("membership_truth_unavailable")
      setBootstrap(payload)
    }).catch(() => undefined)
    return () => controller.abort()
  }, [bootstrapAttempt, session?.access_token, session?.user.id])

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
  const currentOffer = useMemo(() => products.find((item) => item.plan === currentPlan && item.billingPeriod === "P1M")
    ?? products.find((item) => item.plan === currentPlan)
    ?? null, [currentPlan, products])
  const selectedOffer = useMemo(() => products.find((item) => item.plan === selectedPlan && item.billingPeriod === "P1M")
    ?? products.find((item) => item.plan === selectedPlan)
    ?? null, [products, selectedPlan])
  const selectedProducts = useMemo(() => products.filter((item) => item.plan === selectedPlan), [products, selectedPlan])
  const dailyView = useMemo(() => bootstrap ? buildDailyIntelligenceView({
    truth: bootstrap.truth,
    presentationLocale: locale,
    dashboard: bootstrap.dashboard,
    workoutTemplates: bootstrap.templates,
    workoutDisplayLocale: locale,
    supplements: {
      completed: bootstrap.supplementToday.filter((item) => item.log !== null).length,
      total: bootstrap.supplementToday.length,
    },
    intelligenceActivity: bootstrap.intelligenceActivity,
    now: bootstrap.generatedAt,
  }) : null, [bootstrap, locale])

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
    void openBillingUrl("/api/stripe/checkout", membershipOfferKey(item), { plan: item.plan, billing, returnTarget: "web" })
  }, [openBillingUrl])

  const manageSubscription = useCallback(() => {
    void openBillingUrl("/api/stripe/portal", "portal")
  }, [openBillingUrl])

  const restorePurchases = useCallback(async () => {
    if (!session?.access_token || activeAction) return
    setActiveAction("restore")
    setPurchaseState("loading")
    setBillingMessage(membership.restoreChecking)
    try {
      const response = await fetch("/api/app/bootstrap", { headers: { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() } })
      if (!response.ok) throw new Error("restore_refresh_failed")
      const payload = await response.json() as BootstrapPayloadV8
      if (payload.version !== 8 || payload.truth?.payloadVersion !== 8) throw new Error("restore_truth_unavailable")
      setBootstrap(payload)
      await reloadLiveData()
      setPurchaseState("active")
      setBillingMessage(membership.restoreComplete)
    } catch {
      setPurchaseState("failed")
      setBillingMessage(membership.restoreFailed)
    } finally {
      setActiveAction("")
    }
  }, [activeAction, membership.restoreChecking, membership.restoreComplete, membership.restoreFailed, reloadLiveData, session?.access_token])

  const busy = Boolean(activeAction)
  return <AppShell title={t(locale, "premium")}><div className="mobile-page membership-page mx-auto max-w-5xl">
    <MembershipCurrentPlan locale={locale} plan={currentPlan} status={currentStatus} formattedPrice={currentOffer?.formattedPrice} billingPeriod={currentOffer?.billingPeriod} />

    <MembershipPlanSelector locale={locale} selectedPlan={selectedPlan} currentPlan={currentPlan} onSelect={setSelectedPlan} />

    <MembershipPlanHero
      locale={locale}
      plan={selectedPlan}
      currentPlan={currentPlan}
      status={currentStatus}
      capabilities={selectedCapabilities}
      quota={selectedPlan === currentPlan ? bootstrap?.aiQuota : null}
      offer={selectedOffer}
      catalogStatus={catalogLoading ? "loading" : catalog.status}
      purchaseState={purchaseState}
      busy={Boolean(selectedOffer && activeAction === membershipOfferKey(selectedOffer))}
      fairUseHref="/fair-use"
      onChoose={beginCheckout}
    />

    {selectedPlan === currentPlan && <MembershipPreparedToday locale={locale} plan={currentPlan} capabilities={currentCapabilities} items={dailyView?.prepared ?? []} />}

    <MembershipPlanComparison locale={locale} selectedPlan={selectedPlan} capabilitiesByPlan={capabilitiesByPlan} fairUseHref="/fair-use" />

    {selectedPlan !== "free" && <ScreenSection className="membership-billing" labelledBy="membership-billing-title">
      <SectionHeader id="membership-billing-title" eyebrow={membership.storePrice} title={t(locale, "membershipStoreTitle")} detail={t(locale, "membershipStoreBody")} />
      {catalogLoading ? <ProductState kind="loading" title={t(locale, "membershipLoading")} body={t(locale, "membershipLoadingBody")} /> : catalog.status === "ready" ? <MembershipOfferList locale={locale} items={selectedProducts} activeKey={activeAction} disabled={busy} onChoose={beginCheckout} /> : catalog.status === "locked" ? <LockedBeta locale={locale} betaLabel={betaLabel} /> : <ProductState kind="error" title={t(locale, "membershipStoreUnavailable")} body={t(locale, "membershipCheckoutFailed")} actionLabel={t(locale, "tryAgain")} onAction={() => setCatalogAttempt((value) => value + 1)} />}
    </ScreenSection>}

    <MembershipAccountActions
      locale={locale}
      manageDisabled={!session || currentPlan === "free"}
      restoreDisabled={!session}
      manageLoading={activeAction === "portal"}
      restoreLoading={activeAction === "restore"}
      onManage={manageSubscription}
      onRestore={() => void restorePurchases()}
      status={billingMessage ? <p className={`membership-billing-message membership-billing-${purchaseState}`}>{billingMessage}</p> : null}
    />

    <MembershipLegalLinks locale={locale} termsHref="/subscription-terms" fairUseHref="/fair-use" />

    {catalog.status !== "locked" && <a className="membership-feedback-link" href="/feedback"><MessageSquare aria-hidden="true" />{t(locale, "membershipFeedback")}</a>}
  </div></AppShell>
}

function LockedBeta({ locale, betaLabel }: { locale: "de" | "en" | "tr"; betaLabel: string }) {
  return <div className="membership-locked"><LockKeyhole aria-hidden="true" /><div><strong>{betaLabel}</strong><p>{t(locale, "membershipPaymentLocked")}</p><a href="/feedback"><MessageSquare aria-hidden="true" />{t(locale, "membershipFeedback")}</a></div></div>
}
