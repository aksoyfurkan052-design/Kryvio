"use client"

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { formatTime } from "@kryvio/core"
import type {
  AiQuotaSnapshot,
  BillingCatalogStatus,
  BillingCatalogItem,
  BillingPurchaseState,
  EntitlementSnapshot,
  ProductCapabilities,
  ProductLocale,
  ProductPlan,
  UsagePolicy,
} from "@kryvio/core"
import { ChartNoAxesCombined, Check, ChevronDown, CircleDotDashed, CreditCard, RefreshCcw, Settings2, Waypoints } from "lucide-react"
import { KryvioGlyph, type KryvioGlyphName } from "./icons"
import { ProductButton } from "./foundation"
import type { PreparedActivityViewModel } from "./daily-intelligence"

export type EntitlementGateFeature = "analytics" | "analytics90" | "coach"

const copy = {
  de: {
    eyebrow: "Mitgliedschaft",
    action: "Pläne vergleichen",
    fairUse: "Fair Use ansehen",
    terms: "Abo-Bedingungen",
    currentPlan: "Aktueller Plan",
    planStatus: "Planstatus",
    planSelector: "Plan auswählen",
    selectedPlan: "Ausgewählter Plan",
    previewing: (plan: string) => `Vorschau: ${plan}`,
    currentPlanLine: (plan: string) => `Aktueller Plan: ${plan}`,
    current: "Aktuell",
    preparedToday: "Heute von Kryvio vorbereitet",
    coreCapabilities: "In deinem Plan enthalten",
    comparison: "Pläne nach Aufgaben vergleichen",
    comparisonBody: "Free bildet den Tagesablauf ab, Pro vervollständigt das Tracking und Ultra übernimmt Vorbereitung und Einordnung.",
    accountActions: "Mitgliedschaft verwalten",
    manage: "Abo verwalten",
    manageDetail: "Abrechnung, Verlängerung oder Kündigung beim Store öffnen.",
    restore: "Käufe wiederherstellen",
    restoreDetail: "Deinen Store-Kauf erneut mit diesem Kryvio-Konto abgleichen.",
    restoreChecking: "Kryvio gleicht deinen accountgebundenen Zugang erneut ab.",
    restoreComplete: "Dein aktueller Zugang wurde wiederhergestellt.",
    restoreFailed: "Der Zugang konnte nicht erneut geprüft werden. Bitte versuche es später noch einmal.",
    storePrice: "Storepreis",
    providerPrice: "Preis des Anbieters",
    catalogLoading: "Storepreis wird geladen.",
    catalogUnavailable: "Der Storepreis ist derzeit nicht verfügbar.",
    closedBeta: "Käufe sind während der geschlossenen Beta deaktiviert.",
    currentPlanAction: "Dein aktueller Plan",
    freeAction: "Free ist ohne Kauf verfügbar.",
    upgrade: (plan: string) => `Auf ${plan} upgraden`,
    purchasePending: "Kauf wird vom Store bestätigt.",
    monthly: "Monatlich",
    yearly: "Jährlich",
    choose: "Auswählen",
    plans: {
      free: "Grundlegender Tagesablauf und manuelles Tracking.",
      pro: "Vollständige Werkzeuge für Ernährung, Training und Tracking.",
      ultra: "Kryvio bereitet deinen Tag vor, passt Vorschläge an und erklärt Veränderungen.",
    },
    hero: {
      free: {
        title: "Starte deinen täglichen Ablauf.",
        body: "Erfasse Mahlzeiten, Training, Gewicht und deinen grundlegenden Tagesstatus.",
        metric: (limit: number) => `${limit} Food Scans pro Tag`,
      },
      pro: {
        title: "Das vollständige Tracking-System.",
        body: "Ernährung, Training, Health Sync und Fortschritt an einem Ort.",
        metric: (days: number) => `${days} Tage Analysen`,
      },
      ultra: {
        title: "Kryvio bereitet deinen Tag vor, passt ihn an und erklärt wichtige Änderungen.",
        body: "Verbinde Ernährung, Training und Erholung zu einer klaren nächsten Entscheidung.",
        metric: (days: number) => `${days} Tage Intelligence`,
      },
    },
    capabilityHighlights: {
      manualNutrition: "Manuelles Ernährungstracking",
      basicWorkouts: "Grundlegendes Workout-Logging",
      nutrition: "Ernährung vollständig erfassen",
      workouts: "Training planen und protokollieren",
      bodyCheckIn: "Körper-Check-in",
      foodScans: (policy: string) => `Food Scans · ${policy}`,
      deviceSync: "Health Connect und Gerätesynchronisierung",
      supplements: "Supplements und Routinen",
      standardRecovery: "Standard-Erholung und Berichte",
      morningBriefing: "Adaptives Morning Briefing",
      advancedRecovery: "Advanced Recovery Intelligence",
      adaptivePlanning: "Adaptive Ernährung und Training",
      coach: "Kryvio Coach mit bestätigbaren Aktionen",
      liveReplan: "Live Replan und vorbereitete Aktivität",
    },
    status: {
      inactive: "Nicht aktiv",
      pending: "Ausstehend",
      trialing: "Testphase",
      active: "Aktiv",
      grace_period: "Zahlungsfrist",
      past_due: "Zahlung erforderlich",
      on_hold: "Pausiert",
      canceled: "Gekündigt",
      expired: "Abgelaufen",
    },
    tasks: {
      tracking: "Tracking",
      analytics: "Analysen",
      coach: "Coach",
      adaptation: "Anpassung",
      preparation: "Vorbereitung",
    },
    tracking: (food: string) => `Ernährung, Training und Check-in · Food Scans: ${food}`,
    adaptationUltra: "Ernährungs- und Trainingsvorschläge aus bestätigten Daten",
    adaptationManual: "Manuelle Planung und Kontrolle",
    preparationFree: "Grundlegender Tagesstatus",
    preparationPro: "Vollständiger Tracking-Tagesplan",
    preparationUltra: "Briefing, Live Replan und echte vorbereitete Aktivität",
    gates: {
      analytics: { title: "Analysen sind in Pro und Ultra enthalten.", body: "Pro zeigt Veränderungen aus bis zu 30 Tagen. Ultra verbindet bis zu 90 Tage aus Ernährung, Training und Erholung." },
      analytics90: { title: "90-Tage-Intelligence ist in Ultra enthalten.", body: "Ultra verbindet längere Verläufe nur dann zu Erkenntnissen, wenn ausreichend belastbare Daten vorhanden sind." },
      coach: { title: "Kryvio Coach ist in Ultra enthalten.", body: "Der Coach erklärt dieselbe Tagesentscheidung wie Heute und Erholung und bereitet bestätigbare Aktionen vor." },
    },
    daily: (limit: number, remaining?: number | null) => remaining === null || remaining === undefined ? `${limit} pro lokalem Tag` : `${remaining} von ${limit} heute verfügbar`,
    monthlyLimit: (limit: number, remaining?: number | null) => remaining === null || remaining === undefined ? `${limit} pro Monat` : `${remaining} von ${limit} diesen Monat verfügbar`,
    unlimited: "Unbegrenzt bei normaler persönlicher Nutzung.",
    fairUseApplies: "Fair Use gilt.",
    unavailable: "Nicht enthalten",
    analyticsDays: (days: number) => `Bis zu ${days} Tage`,
    coachPreview: "Vorschau; keine personalisierte Analyse",
    coachUltra: "Datenbewusste Analyse und bestätigbare Aktionen",
  },
  en: {
    eyebrow: "Membership",
    action: "Compare plans",
    fairUse: "View Fair Use",
    terms: "Subscription terms",
    currentPlan: "Current plan",
    planStatus: "Plan status",
    planSelector: "Choose a plan",
    selectedPlan: "Selected plan",
    previewing: (plan: string) => `Previewing ${plan}`,
    currentPlanLine: (plan: string) => `Current plan: ${plan}`,
    current: "Current",
    preparedToday: "Prepared by Kryvio today",
    coreCapabilities: "Included in your plan",
    comparison: "Compare plans by task",
    comparisonBody: "Free covers the daily loop, Pro completes tracking, and Ultra handles preparation and interpretation.",
    accountActions: "Manage membership",
    manage: "Manage subscription",
    manageDetail: "Open billing, renewal, or cancellation with the store.",
    restore: "Restore purchases",
    restoreDetail: "Check your store purchase against this Kryvio account again.",
    restoreChecking: "Kryvio is checking your account-bound access again.",
    restoreComplete: "Your current access was restored.",
    restoreFailed: "Access could not be checked again. Please try again later.",
    storePrice: "Store price",
    providerPrice: "Provider price",
    catalogLoading: "Store price is loading.",
    catalogUnavailable: "The store price is currently unavailable.",
    closedBeta: "Purchases are disabled during the closed beta.",
    currentPlanAction: "Your current plan",
    freeAction: "Free is available without a purchase.",
    upgrade: (plan: string) => `Upgrade to ${plan}`,
    purchasePending: "The purchase is awaiting store confirmation.",
    monthly: "Monthly",
    yearly: "Yearly",
    choose: "Choose",
    plans: {
      free: "Basic daily loop and manual tracking.",
      pro: "Complete nutrition, training and tracking tools.",
      ultra: "Kryvio prepares, adapts and explains your day.",
    },
    hero: {
      free: {
        title: "Start your daily loop.",
        body: "Track meals, workouts, weight and your basic daily status.",
        metric: (limit: number) => `${limit} Food Scans per day`,
      },
      pro: {
        title: "The complete tracking system.",
        body: "Nutrition, training, health sync and progress in one place.",
        metric: (days: number) => `${days}-Day Analytics`,
      },
      ultra: {
        title: "Kryvio prepares, adapts and explains your day.",
        body: "Connect nutrition, training and recovery to one clear next decision.",
        metric: (days: number) => `${days}-Day Intelligence`,
      },
    },
    capabilityHighlights: {
      manualNutrition: "Manual nutrition tracking",
      basicWorkouts: "Basic workout logging",
      nutrition: "Complete nutrition tracking",
      workouts: "Plan and log workouts",
      bodyCheckIn: "Body check-in",
      foodScans: (policy: string) => `Food Scans · ${policy}`,
      deviceSync: "Health Connect and device sync",
      supplements: "Supplements and routines",
      standardRecovery: "Standard recovery and reports",
      morningBriefing: "Adaptive Morning Briefing",
      advancedRecovery: "Advanced Recovery Intelligence",
      adaptivePlanning: "Adaptive nutrition and training",
      coach: "Kryvio Coach with confirmable actions",
      liveReplan: "Live Replan and prepared activity",
    },
    status: {
      inactive: "Inactive",
      pending: "Pending",
      trialing: "Trial",
      active: "Active",
      grace_period: "Grace period",
      past_due: "Payment required",
      on_hold: "On hold",
      canceled: "Canceled",
      expired: "Expired",
    },
    tasks: {
      tracking: "Tracking",
      analytics: "Analytics",
      coach: "Coach",
      adaptation: "Adaptation",
      preparation: "Preparation",
    },
    tracking: (food: string) => `Nutrition, training and check-ins · Food Scans: ${food}`,
    adaptationUltra: "Nutrition and training suggestions from confirmed data",
    adaptationManual: "Manual planning and control",
    preparationFree: "Basic daily status",
    preparationPro: "Complete tracking day plan",
    preparationUltra: "Briefing, Live Replan, and real prepared activity",
    gates: {
      analytics: { title: "Analytics is included in Pro and Ultra.", body: "Pro shows changes from up to 30 days. Ultra connects up to 90 days across nutrition, training and recovery." },
      analytics90: { title: "90-day intelligence is included in Ultra.", body: "Ultra connects longer histories only when enough reliable data is available." },
      coach: { title: "Kryvio Coach is included in Ultra.", body: "Coach explains the same daily decision used by Today and Recovery and prepares confirmable actions." },
    },
    daily: (limit: number, remaining?: number | null) => remaining === null || remaining === undefined ? `${limit} per local day` : `${remaining} of ${limit} available today`,
    monthlyLimit: (limit: number, remaining?: number | null) => remaining === null || remaining === undefined ? `${limit} per month` : `${remaining} of ${limit} available this month`,
    unlimited: "Unlimited for normal personal use.",
    fairUseApplies: "Fair Use applies.",
    unavailable: "Not included",
    analyticsDays: (days: number) => `Up to ${days} days`,
    coachPreview: "Preview only; no personalized analysis",
    coachUltra: "Data-aware analysis and confirmable actions",
  },
  tr: {
    eyebrow: "Üyelik",
    action: "Planları karşılaştır",
    fairUse: "Adil Kullanımı görüntüle",
    terms: "Abonelik koşulları",
    currentPlan: "Mevcut plan",
    planStatus: "Plan durumu",
    planSelector: "Plan seç",
    selectedPlan: "Seçili plan",
    previewing: (plan: string) => `${plan} önizlemesi`,
    currentPlanLine: (plan: string) => `Mevcut plan: ${plan}`,
    current: "Mevcut",
    preparedToday: "Bugün Kryvio tarafından hazırlandı",
    coreCapabilities: "Planına dahil olanlar",
    comparison: "Planları görevlere göre karşılaştır",
    comparisonBody: "Free günlük akışı, Pro eksiksiz takibi, Ultra ise hazırlık ve yorumlamayı kapsar.",
    accountActions: "Üyeliği yönet",
    manage: "Aboneliği yönet",
    manageDetail: "Faturalandırma, yenileme veya iptal işlemlerini mağazada aç.",
    restore: "Satın alımları geri yükle",
    restoreDetail: "Mağaza satın alımını bu Kryvio hesabıyla yeniden eşleştir.",
    restoreChecking: "Kryvio hesaba bağlı erişimini yeniden kontrol ediyor.",
    restoreComplete: "Mevcut erişimin geri yüklendi.",
    restoreFailed: "Erişim yeniden kontrol edilemedi. Lütfen daha sonra tekrar dene.",
    storePrice: "Mağaza fiyatı",
    providerPrice: "Sağlayıcı fiyatı",
    catalogLoading: "Mağaza fiyatı yükleniyor.",
    catalogUnavailable: "Mağaza fiyatı şu anda kullanılamıyor.",
    closedBeta: "Kapalı beta süresince satın alımlar devre dışıdır.",
    currentPlanAction: "Mevcut planın",
    freeAction: "Free satın alma gerektirmeden kullanılabilir.",
    upgrade: (plan: string) => `${plan} planına yükselt`,
    purchasePending: "Satın alım mağaza onayı bekliyor.",
    monthly: "Aylık",
    yearly: "Yıllık",
    choose: "Seç",
    plans: {
      free: "Temel günlük akış ve manuel takip.",
      pro: "Eksiksiz beslenme, antrenman ve takip araçları.",
      ultra: "Kryvio gününü hazırlar, önerileri uyarlar ve değişiklikleri açıklar.",
    },
    hero: {
      free: {
        title: "Günlük akışına başla.",
        body: "Öğünlerini, antrenmanlarını, kilonu ve temel günlük durumunu takip et.",
        metric: (limit: number) => `Günde ${limit} Food Scan`,
      },
      pro: {
        title: "Eksiksiz takip sistemi.",
        body: "Beslenme, antrenman, sağlık senkronizasyonu ve ilerleme tek yerde.",
        metric: (days: number) => `${days} Günlük Analiz`,
      },
      ultra: {
        title: "Kryvio gününü hazırlar, uyarlar ve açıklar.",
        body: "Beslenme, antrenman ve toparlanmayı tek ve net bir sonraki karara bağla.",
        metric: (days: number) => `${days} Günlük İçgörü`,
      },
    },
    capabilityHighlights: {
      manualNutrition: "Manuel beslenme takibi",
      basicWorkouts: "Temel antrenman kaydı",
      nutrition: "Eksiksiz beslenme takibi",
      workouts: "Antrenman planlama ve kaydetme",
      bodyCheckIn: "Vücut check-in",
      foodScans: (policy: string) => `Food Scan · ${policy}`,
      deviceSync: "Health Connect ve cihaz senkronizasyonu",
      supplements: "Takviyeler ve rutinler",
      standardRecovery: "Standart toparlanma ve raporlar",
      morningBriefing: "Uyarlanabilir Morning Briefing",
      advancedRecovery: "Gelişmiş Toparlanma İçgörüsü",
      adaptivePlanning: "Uyarlanabilir beslenme ve antrenman",
      coach: "Onaylanabilir eylemlerle Kryvio Koç",
      liveReplan: "Live Replan ve hazırlanmış etkinlik",
    },
    status: {
      inactive: "Aktif değil",
      pending: "Beklemede",
      trialing: "Deneme",
      active: "Aktif",
      grace_period: "Ek ödeme süresi",
      past_due: "Ödeme gerekli",
      on_hold: "Bekletiliyor",
      canceled: "İptal edildi",
      expired: "Süresi doldu",
    },
    tasks: {
      tracking: "Takip",
      analytics: "Analizler",
      coach: "Koç",
      adaptation: "Uyarlama",
      preparation: "Hazırlık",
    },
    tracking: (food: string) => `Beslenme, antrenman ve check-in · Food Scan: ${food}`,
    adaptationUltra: "Onaylı verilerden beslenme ve antrenman önerileri",
    adaptationManual: "Manuel planlama ve kontrol",
    preparationFree: "Temel günlük durum",
    preparationPro: "Eksiksiz takip günlük planı",
    preparationUltra: "Briefing, Live Replan ve gerçek hazırlanmış etkinlik",
    gates: {
      analytics: { title: "Analizler Pro ve Ultra'ya dahildir.", body: "Pro 30 güne kadar değişimleri gösterir. Ultra beslenme, antrenman ve toparlanmadan 90 güne kadar veriyi birleştirir." },
      analytics90: { title: "90 günlük intelligence Ultra'ya dahildir.", body: "Ultra uzun dönem verilerini yalnızca yeterli ve güvenilir veri bulunduğunda yorumlar." },
      coach: { title: "Kryvio Koç Ultra'ya dahildir.", body: "Koç, Bugün ve Toparlanma ile aynı günlük kararı açıklar ve onaylanabilir eylemler hazırlar." },
    },
    daily: (limit: number, remaining?: number | null) => remaining === null || remaining === undefined ? `Yerel günde ${limit}` : `Bugün ${limit} hakkın ${remaining} tanesi kullanılabilir`,
    monthlyLimit: (limit: number, remaining?: number | null) => remaining === null || remaining === undefined ? `Ayda ${limit}` : `Bu ay ${limit} hakkın ${remaining} tanesi kullanılabilir`,
    unlimited: "Normal kişisel kullanımda sınırsız.",
    fairUseApplies: "Adil Kullanım geçerlidir.",
    unavailable: "Dahil değil",
    analyticsDays: (days: number) => `${days} güne kadar`,
    coachPreview: "Yalnızca önizleme; kişiselleştirilmiş analiz yok",
    coachUltra: "Veriye dayalı analiz ve onaylanabilir eylemler",
  },
} as const

type SubscriptionCopy = (typeof copy)[ProductLocale]
type MembershipTaskId = "tracking" | "analytics" | "coach" | "adaptation" | "preparation"

export function getSubscriptionCopy(locale: ProductLocale) {
  return copy[locale]
}

export function ContextualEntitlementGate({ locale, feature, onUpgrade, compact = false }: { locale: ProductLocale; feature: EntitlementGateFeature; onUpgrade: () => void; compact?: boolean }) {
  const c = copy[locale]
  const content = c.gates[feature]
  const titleId = useId()
  const targetPlan: ProductPlan = feature === "analytics" ? "pro" : "ultra"
  return <section
    className={`kui-entitlement-gate kui-membership-plan-${targetPlan}${compact ? " kui-entitlement-gate-compact" : ""}`}
    data-plan={targetPlan}
    aria-labelledby={titleId}
  >
    <MembershipPlanMark plan={targetPlan} />
    <div><small>{c.eyebrow} · {planLabel(targetPlan)}</small><strong id={titleId}>{content.title}</strong><p>{content.body}</p></div>
    <button type="button" onClick={onUpgrade}>{c.action}</button>
  </section>
}

export function MembershipPlanSelector({ locale, selectedPlan, currentPlan, onSelect }: {
  locale: ProductLocale
  selectedPlan: ProductPlan
  currentPlan: ProductPlan
  onSelect: (plan: ProductPlan) => void
}) {
  const c = copy[locale]
  const plans: ProductPlan[] = ["free", "pro", "ultra"]

  const selectPlan = (plan: ProductPlan) => {
    if (plan === selectedPlan) return
    onSelect(plan)
  }

  return <div className="kui-membership-plan-selector" role="tablist" aria-label={c.planSelector}>
    {plans.map((plan) => {
      const selected = plan === selectedPlan
      const current = plan === currentPlan
      return <button
        type="button"
        role="tab"
        id={`membership-plan-tab-${plan}`}
        aria-controls={`membership-plan-panel-${plan}`}
        aria-selected={selected}
        aria-label={`${planLabel(plan)}. ${selected ? c.selectedPlan : ""}${current ? ` ${c.current}.` : ""}`.trim()}
        className={`${selected ? "is-selected " : ""}${current ? "is-current" : ""}`.trim()}
        data-plan={plan}
        data-action-id={`membership-plan:${plan}`}
        key={plan}
        tabIndex={selected ? 0 : -1}
        onClick={() => selectPlan(plan)}
        onKeyDown={(event) => {
          const index = plans.indexOf(plan)
          const nextIndex = event.key === "ArrowRight" || event.key === "ArrowDown"
            ? (index + 1) % plans.length
            : event.key === "ArrowLeft" || event.key === "ArrowUp"
              ? (index - 1 + plans.length) % plans.length
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? plans.length - 1
                  : -1
          if (nextIndex < 0) return
          event.preventDefault()
          const nextPlan = plans[nextIndex]
          const nextTab = event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[role="tab"][data-plan="${nextPlan}"]`)
          nextTab?.focus()
          selectPlan(nextPlan)
        }}
      >
        <MembershipPlanMark plan={plan} />
        <span>{planLabel(plan)}</span>
        {current && <small>{c.current}</small>}
      </button>
    })}
  </div>
}

type MembershipPlanHeroProps = {
  locale: ProductLocale
  plan: ProductPlan
  currentPlan: ProductPlan
  status: EntitlementSnapshot["status"]
  capabilities: ProductCapabilities
  quota?: AiQuotaSnapshot | null
  offer?: BillingCatalogItem | null
  catalogStatus?: BillingCatalogStatus | "loading"
  purchaseState?: BillingPurchaseState
  busy?: boolean
  fairUseHref?: string
  onFairUse?: () => void
  onChoose?: (item: BillingCatalogItem) => void
}

type MembershipHeroCoreSnapshot = Pick<MembershipPlanHeroProps, "locale" | "plan" | "currentPlan" | "status" | "capabilities">

export function MembershipPlanHero({ locale, plan, currentPlan, status, capabilities, quota, offer, catalogStatus = "unavailable", purchaseState = "idle", busy = false, fairUseHref, onFairUse, onChoose }: MembershipPlanHeroProps) {
  const c = copy[locale]
  const titleId = useId()
  const heroRef = useRef<HTMLElement>(null)
  const isCurrent = plan === currentPlan
  const highlights = membershipHeroHighlights(plan, capabilities, c, quota)
  const pending = purchaseState === "pending" || purchaseState === "verifying"
  const reducedMotion = useMembershipReducedMotion()
  const coreSnapshot = useMemo<MembershipHeroCoreSnapshot>(
    () => ({ locale, plan, currentPlan, status, capabilities }),
    [capabilities, currentPlan, locale, plan, status],
  )
  const previousCoreRef = useRef(coreSnapshot)
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [outgoingCore, setOutgoingCore] = useState<MembershipHeroCoreSnapshot | null>(null)
  const [transitionRevision, setTransitionRevision] = useState(0)

  useLayoutEffect(() => {
    const previousCore = previousCoreRef.current
    previousCoreRef.current = coreSnapshot
    if (previousCore.plan === plan) {
      if (reducedMotion) {
        if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current)
        transitionTimerRef.current = null
        setOutgoingCore(null)
      }
      return
    }

    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current)
    if (reducedMotion) {
      transitionTimerRef.current = null
      setOutgoingCore(null)
      return
    }

    setOutgoingCore(previousCore)
    setTransitionRevision((revision) => revision + 1)
    transitionTimerRef.current = setTimeout(() => {
      transitionTimerRef.current = null
      setOutgoingCore(null)
    }, 220)
  }, [coreSnapshot, plan, reducedMotion])

  useEffect(() => () => {
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current)
  }, [])

  useEffect(() => {
    const node = heroRef.current
    if (!node || typeof document === "undefined") return
    let inView = true
    const sync = () => { node.dataset.motion = document.hidden || !inView ? "paused" : "running" }
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting)
      sync()
    }, { threshold: 0.05 })
    document.addEventListener("visibilitychange", sync)
    observer?.observe(node)
    sync()
    return () => {
      document.removeEventListener("visibilitychange", sync)
      observer?.disconnect()
    }
  }, [])

  return <>
    <section
      ref={heroRef}
      id={`membership-plan-panel-${plan}`}
      role="tabpanel"
      aria-labelledby={`membership-plan-tab-${plan} ${titleId}`}
      className="kui-membership-plan-hero"
      data-plan={plan}
      data-current={isCurrent ? "true" : "false"}
      data-transitioning={outgoingCore ? "true" : "false"}
      data-motion="running"
    >
      <MembershipPlanHeroCore
        key={`active:${plan}:${transitionRevision}`}
        snapshot={coreSnapshot}
        titleId={titleId}
        entering={Boolean(outgoingCore)}
      />
      {outgoingCore && <MembershipPlanHeroCore
        key={`outgoing:${outgoingCore.plan}:${transitionRevision}`}
        snapshot={outgoingCore}
        outgoing
      />}
    </section>

    <section className={`kui-membership-plan-details kui-membership-plan-${plan}`} data-plan={plan} aria-labelledby={titleId}>
      <ul className="kui-membership-plan-highlights">
        {highlights.map((highlight) => <li key={highlight}>
          <Check aria-hidden="true" />
          <span>{highlight}</span>
        </li>)}
      </ul>

      {capabilities.foodScanPolicy.mode === "fair_use_unlimited" && (fairUseHref || onFairUse) && <div className="kui-membership-plan-fair-use">
        <strong>{c.unlimited}</strong>
        {fairUseHref ? <a href={fairUseHref}>{c.fairUseApplies}</a> : <button type="button" onClick={onFairUse}>{c.fairUseApplies}</button>}
      </div>}

      <div className="kui-membership-plan-commerce">
        {offer?.formattedPrice && <div className="kui-membership-plan-price">
          <small>{c.providerPrice}</small>
          <strong>{offer.formattedPrice}</strong>
          <span>{offer.billingPeriod === "P1Y" ? c.yearly : c.monthly}</span>
        </div>}
        <div className="kui-membership-plan-cta">
          {isCurrent ? <span className="kui-membership-plan-static-state">{c.currentPlanAction}</span>
            : plan === "free" ? <span className="kui-membership-plan-static-state">{c.freeAction}</span>
              : pending ? <span className="kui-membership-plan-static-state" role="status">{c.purchasePending}</span>
                : catalogStatus === "loading" ? <span className="kui-membership-plan-static-state" role="status">{c.catalogLoading}</span>
                  : catalogStatus === "locked" ? <span className="kui-membership-plan-static-state">{c.closedBeta}</span>
                    : catalogStatus !== "ready" || !offer ? <span className="kui-membership-plan-static-state">{c.catalogUnavailable}</span>
                      : <ProductButton
                        variant={plan === "ultra" ? "primary" : "secondary"}
                        loading={busy}
                        disabled={busy || !offer.available}
                        onClick={() => onChoose?.(offer)}
                      >{c.upgrade(planLabel(plan))}</ProductButton>}
        </div>
      </div>
    </section>
  </>
}

function MembershipPlanHeroCore({ snapshot, titleId, entering = false, outgoing = false }: {
  snapshot: MembershipHeroCoreSnapshot
  titleId?: string
  entering?: boolean
  outgoing?: boolean
}) {
  const { locale, plan, currentPlan, capabilities } = snapshot
  const c = copy[locale]
  const isCurrent = plan === currentPlan
  const hero = c.hero[plan]
  const metric = membershipHeroMetric(plan, capabilities, c)
  const stateClass = outgoing ? " is-outgoing" : entering ? " is-active is-entering" : " is-active"

  return <div
    className={`kui-membership-plan-hero-layer kui-membership-plan-${plan}${stateClass}`}
    data-plan={plan}
    aria-hidden={outgoing ? "true" : undefined}
  >
    <div className="kui-membership-plan-ambient" aria-hidden="true" />
    <header className="kui-membership-plan-heading">
      <div>
        <MembershipPlanMark plan={plan} />
        <span>{planLabel(plan)}</span>
      </div>
      {plan === "ultra" && <MembershipIntelligenceSignature />}
    </header>

    {!isCurrent && <div className="kui-membership-plan-context">
      <small>{c.previewing(planLabel(plan))}</small>
      <span>{c.currentPlanLine(planLabel(currentPlan))}</span>
    </div>}

    {metric && <div className="kui-membership-plan-metric" aria-label={metric.label}>
      <strong>{metric.label}</strong>
    </div>}

    <div className="kui-membership-plan-promise">
      <h2 id={titleId}>{hero.title}</h2>
      <p>{hero.body}</p>
    </div>
  </div>
}

function useMembershipReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false)
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReducedMotion(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return reducedMotion
}

export function MembershipIntelligenceSignature() {
  return <div className="kui-membership-intelligence-signature" aria-hidden="true">
    <span />
    <i />
    <i />
    <i />
  </div>
}

export function MembershipCurrentPlan({ locale, plan, status }: {
  locale: ProductLocale
  plan: ProductPlan
  status: EntitlementSnapshot["status"]
  formattedPrice?: string | null
  billingPeriod?: "P1M" | "P1Y" | null
}) {
  const c = copy[locale]
  const presentation = membershipStatusPresentation(locale, status)
  return <header className={`kui-membership-current kui-membership-current-${plan}`} data-plan={plan}>
    <div className="kui-membership-current-copy">
      <small>{c.currentPlan}</small>
      <div>
        <MembershipPlanMark plan={plan} />
        <h1>Kryvio {planLabel(plan)}</h1>
        <span className="kui-membership-current-status" data-tone={presentation.tone}>· {presentation.label}</span>
      </div>
      <p>{c.plans[plan]}</p>
    </div>
  </header>
}

export function MembershipPreparedToday({ locale, plan, capabilities, items }: {
  locale: ProductLocale
  plan: ProductPlan
  capabilities: ProductCapabilities
  items: PreparedActivityViewModel[]
}) {
  if (plan !== "ultra" || !capabilities.preparedActivity || items.length === 0) return null
  const c = copy[locale]
  return <section className="kui-membership-prepared" aria-labelledby="membership-prepared-title">
    <header><MembershipIntelligenceSignature /><small>{c.eyebrow}</small><h2 id="membership-prepared-title">{c.preparedToday}</h2></header>
    <div>{items.slice(0, 3).map((item) => <article key={item.id}>
      <span aria-hidden="true" />
      <div><strong>{item.title}</strong><p>{item.detail}</p></div>
      <time dateTime={item.occurredAt}>{formatActivityTime(item.occurredAt, locale)}</time>
    </article>)}</div>
  </section>
}

export function PlanPolicySummary({ locale, plan, capabilities, quota, fairUseHref, onFairUse, labelledBy }: {
  locale: ProductLocale
  plan: ProductPlan
  capabilities: ProductCapabilities
  quota?: AiQuotaSnapshot | null
  fairUseHref?: string
  onFairUse?: () => void
  labelledBy?: string
}) {
  const c = copy[locale]
  return <div className="kui-plan-policy" data-plan={plan} aria-labelledby={labelledBy}>
    {membershipTaskRows(plan, capabilities, c, quota).map((row) => <PolicyRow key={row.id} icon={row.icon} label={row.label} value={row.value} />)}
    {capabilities.foodScanPolicy.mode === "fair_use_unlimited" && (fairUseHref || onFairUse) && <div className="kui-plan-fair-use">{fairUseHref ? <a href={fairUseHref}>{c.unlimited} {c.fairUseApplies}</a> : <button type="button" onClick={onFairUse}>{c.unlimited} {c.fairUseApplies}</button>}</div>}
  </div>
}

export function MembershipPlanComparison({ locale, capabilitiesByPlan, selectedPlan = "free", fairUseHref, onFairUse }: {
  locale: ProductLocale
  capabilitiesByPlan: Record<ProductPlan, ProductCapabilities>
  selectedPlan?: ProductPlan
  fairUseHref?: string
  onFairUse?: () => void
}) {
  const c = copy[locale]
  const plans: ProductPlan[] = ["free", "pro", "ultra"]
  const rows = membershipComparisonRows(locale, capabilitiesByPlan)
  return <section className="kui-membership-comparison" aria-labelledby="membership-comparison-title">
    <header><h2 id="membership-comparison-title">{c.comparison}</h2><p>{c.comparisonBody}</p></header>
    <div className="kui-membership-comparison-list">
      {rows.map((row, index) => <details key={`${row.id}:${selectedPlan}`} open={index === 0}>
        <summary>
          <span>{row.label}</span>
          <strong data-plan={selectedPlan}>{planLabel(selectedPlan)} · {row.values[selectedPlan]}</strong>
          <ChevronDown aria-hidden="true" />
        </summary>
        <div>
          {plans.map((plan) => <article key={plan} data-plan={plan} className={plan === selectedPlan ? "is-selected" : ""}>
            <MembershipPlanMark plan={plan} />
            <strong>{planLabel(plan)}</strong>
            <p>{row.values[plan]}</p>
          </article>)}
        </div>
      </details>)}
    </div>
    {(fairUseHref || onFairUse) && <div className="kui-membership-comparison-fair-use"><span>{c.unlimited}</span>{fairUseHref ? <a href={fairUseHref}>{c.fairUseApplies}</a> : <button type="button" onClick={onFairUse}>{c.fairUseApplies}</button>}</div>}
  </section>
}

export function MembershipOfferList({ locale, items, activeKey = "", disabled = false, onChoose }: {
  locale: ProductLocale
  items: BillingCatalogItem[]
  activeKey?: string
  disabled?: boolean
  onChoose: (item: BillingCatalogItem) => void
}) {
  const c = copy[locale]
  return <div className="kui-membership-offers">{items.map((item) => {
    const key = membershipOfferKey(item)
    return <article key={key} data-plan={item.plan} className={`is-${item.plan}`}>
      <div><small>{item.title}</small><strong>{item.formattedPrice}</strong><span>{item.billingPeriod === "P1Y" ? c.yearly : c.monthly}</span></div>
      <ProductButton variant={item.plan === "ultra" ? "primary" : "secondary"} loading={activeKey === key} disabled={disabled || !item.available} onClick={() => onChoose(item)}>{c.choose} {planLabel(item.plan)}</ProductButton>
    </article>
  })}</div>
}

export function MembershipAccountActions({ locale, manageDisabled = false, restoreDisabled = false, manageLoading = false, restoreLoading = false, onManage, onRestore, status }: {
  locale: ProductLocale
  manageDisabled?: boolean
  restoreDisabled?: boolean
  manageLoading?: boolean
  restoreLoading?: boolean
  onManage: () => void
  onRestore: () => void
  status?: ReactNode
}) {
  const c = copy[locale]
  return <section className="kui-membership-account-actions" aria-labelledby="membership-account-actions-title">
    <header><h2 id="membership-account-actions-title">{c.accountActions}</h2></header>
    <div>
      <ProductButton variant="secondary" disabled={manageDisabled} loading={manageLoading} onClick={onManage}><Settings2 aria-hidden="true" /><span><strong>{c.manage}</strong><small>{c.manageDetail}</small></span></ProductButton>
      <ProductButton variant="tertiary" disabled={restoreDisabled} loading={restoreLoading} onClick={onRestore}><RefreshCcw aria-hidden="true" /><span><strong>{c.restore}</strong><small>{c.restoreDetail}</small></span></ProductButton>
    </div>
    {status && <div className="kui-membership-action-status" aria-live="polite">{status}</div>}
  </section>
}

export function MembershipLegalLinks({ locale, termsHref, fairUseHref, onTerms, onFairUse }: {
  locale: ProductLocale
  termsHref?: string
  fairUseHref?: string
  onTerms?: () => void
  onFairUse?: () => void
}) {
  const c = copy[locale]
  return <nav className="kui-membership-legal" aria-label={`${c.terms} / ${c.fairUse}`}>
    {termsHref ? <a href={termsHref}>{c.terms}</a> : <button type="button" onClick={onTerms}>{c.terms}</button>}
    {fairUseHref ? <a href={fairUseHref}>{c.fairUse}</a> : <button type="button" onClick={onFairUse}>{c.fairUse}</button>}
  </nav>
}

export function membershipStatusPresentation(locale: ProductLocale, status: EntitlementSnapshot["status"]): { label: string; tone: "neutral" | "success" | "warning" | "error" | "info" } {
  const label = copy[locale].status[status]
  if (status === "active") return { label, tone: "success" }
  if (status === "trialing") return { label, tone: "info" }
  if (status === "pending" || status === "grace_period") return { label, tone: "warning" }
  if (status === "past_due" || status === "on_hold" || status === "expired") return { label, tone: "error" }
  return { label, tone: "neutral" }
}

export function membershipOfferKey(item: BillingCatalogItem) {
  return `${item.productId}:${item.basePlanId ?? "base"}:${item.offerToken ?? item.billingPeriod}`
}

function membershipComparisonRows(locale: ProductLocale, capabilitiesByPlan: Record<ProductPlan, ProductCapabilities>) {
  const c = copy[locale]
  const ids: MembershipTaskId[] = ["tracking", "analytics", "coach", "adaptation", "preparation"]
  return ids.map((id) => ({
    id,
    label: c.tasks[id],
    values: {
      free: comparisonTaskValue("free", id, capabilitiesByPlan.free, c),
      pro: comparisonTaskValue("pro", id, capabilitiesByPlan.pro, c),
      ultra: comparisonTaskValue("ultra", id, capabilitiesByPlan.ultra, c),
    },
  }))
}

function membershipTaskRows(plan: ProductPlan, capabilities: ProductCapabilities, c: SubscriptionCopy, quota?: AiQuotaSnapshot | null) {
  const food = foodScanPolicyLabel(capabilities.foodScanPolicy, c, quota)
  return [
    { id: "tracking", icon: "nutrition" as const, label: c.tasks.tracking, value: c.tracking(food) },
    { id: "analytics", icon: "recovery" as const, label: c.tasks.analytics, value: capabilities.analyticsMaxDays > 0 ? c.analyticsDays(capabilities.analyticsMaxDays) : c.unavailable },
    { id: "coach", icon: "coach" as const, label: c.tasks.coach, value: capabilities.coachAnalysis ? c.coachUltra : c.coachPreview },
    { id: "adaptation", icon: "training" as const, label: c.tasks.adaptation, value: capabilities.adaptiveNutrition || capabilities.adaptiveTraining ? c.adaptationUltra : c.adaptationManual },
    { id: "preparation", icon: "today" as const, label: c.tasks.preparation, value: capabilities.morningBriefing && capabilities.liveReplan && capabilities.preparedActivity ? c.preparationUltra : plan === "pro" ? c.preparationPro : c.preparationFree },
  ]
}

function comparisonTaskValue(plan: ProductPlan, task: MembershipTaskId, capabilities: ProductCapabilities, c: SubscriptionCopy) {
  if (task === "tracking") return plan === "free" ? c.plans.free : c.plans.pro
  if (task === "analytics") return capabilities.analyticsMaxDays > 0 ? c.analyticsDays(capabilities.analyticsMaxDays) : c.unavailable
  if (task === "coach") return capabilities.coachAnalysis ? c.coachUltra : c.coachPreview
  if (task === "adaptation") return capabilities.adaptiveNutrition || capabilities.adaptiveTraining ? c.adaptationUltra : c.adaptationManual
  return capabilities.morningBriefing && capabilities.liveReplan && capabilities.preparedActivity ? c.preparationUltra : plan === "pro" ? c.preparationPro : c.preparationFree
}

function MembershipPlanMark({ plan }: { plan: ProductPlan }) {
  const Icon = plan === "free" ? CircleDotDashed : plan === "pro" ? ChartNoAxesCombined : Waypoints
  return <span className="kui-membership-plan-mark" data-plan={plan} aria-hidden="true"><Icon /></span>
}

function membershipHeroMetric(plan: ProductPlan, capabilities: ProductCapabilities, c: SubscriptionCopy) {
  if (plan === "free") {
    return capabilities.foodScanPolicy.mode === "daily_limit"
      ? { label: c.hero.free.metric(capabilities.foodScanPolicy.limit) }
      : null
  }
  if (capabilities.analyticsMaxDays <= 0) return null
  return {
    label: plan === "ultra"
      ? c.hero.ultra.metric(capabilities.analyticsMaxDays)
      : c.hero.pro.metric(capabilities.analyticsMaxDays),
  }
}

function membershipHeroHighlights(plan: ProductPlan, capabilities: ProductCapabilities, c: SubscriptionCopy, quota?: AiQuotaSnapshot | null) {
  const foodPolicy = foodScanPolicyLabel(capabilities.foodScanPolicy, c, quota)
  const highlights = plan === "free"
    ? [
      [capabilities.nutritionTracking, c.capabilityHighlights.manualNutrition],
      [capabilities.workoutTracking, c.capabilityHighlights.basicWorkouts],
      [capabilities.bodyCheckIn, c.capabilityHighlights.bodyCheckIn],
      [capabilities.aiFoodScan, c.capabilityHighlights.foodScans(foodPolicy)],
    ]
    : plan === "pro"
      ? [
        [capabilities.nutritionTracking, c.capabilityHighlights.nutrition],
        [capabilities.workoutTracking, c.capabilityHighlights.workouts],
        [capabilities.deviceSync, c.capabilityHighlights.deviceSync],
        [capabilities.supplements, c.capabilityHighlights.supplements],
        [capabilities.basicTrends, c.capabilityHighlights.standardRecovery],
      ]
      : [
        [capabilities.morningBriefing, c.capabilityHighlights.morningBriefing],
        [capabilities.advancedRecovery, c.capabilityHighlights.advancedRecovery],
        [capabilities.adaptiveNutrition || capabilities.adaptiveTraining, c.capabilityHighlights.adaptivePlanning],
        [capabilities.dataAwareCoach && capabilities.coachActions, c.capabilityHighlights.coach],
        [capabilities.liveReplan && capabilities.preparedActivity, c.capabilityHighlights.liveReplan],
      ]
  return highlights.filter((entry): entry is [true, string] => Boolean(entry[0])).map((entry) => entry[1])
}

function PolicyRow({ icon, label, value }: { icon: KryvioGlyphName; label: string; value: string }) {
  return <div className="kui-plan-policy-row"><KryvioGlyph name={icon} size={22} /><span><strong>{label}</strong><small>{value}</small></span></div>
}

function foodScanPolicyLabel(policy: UsagePolicy, c: SubscriptionCopy, quota?: AiQuotaSnapshot | null) {
  if (policy.mode === "daily_limit") return c.daily(policy.limit, quota?.foodScan?.period === "day" ? quota.foodScan.remaining : null)
  if (policy.mode === "monthly_limit") return c.monthlyLimit(policy.limit, quota?.foodScan?.period === "month" ? quota.foodScan.remaining : null)
  if (policy.mode === "fair_use_unlimited") return c.unlimited
  return c.unavailable
}

function planLabel(plan: ProductPlan) {
  return plan === "free" ? "Free" : plan === "pro" ? "Pro" : "Ultra"
}

function formatActivityTime(value: string, locale: ProductLocale) {
  return formatTime(value, locale)
}
