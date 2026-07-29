"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { analyticsRangesForMaxDays, buildAnalyticsPayload, runtimeTimeZone, type AnalyticsPayload, type AnalyticsRange, type BootstrapPayloadV8, type HealthSignalState } from "@kryvio/core"
import {
  AnalyticsHub,
  CompactTrendSummary,
  ContextualEntitlementGate,
  ProductStateNotice,
  RecoveryEvidenceSheet,
  RecoveryDriverList,
  RecoveryHero,
  Skeleton,
  buildDailyIntelligenceView,
  classifyProductState,
  dailyCopy,
  formatProductStateFreshness,
  getSubscriptionCopy,
  type ProductStateKind,
} from "@kryvio/product-ui"
import { AppShell } from "@/components/layout/AppShell"
import { DailyCheckInSheet } from "@/components/daily/DailyCheckInSheet"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { t } from "@/lib/i18n"
import { timeZoneHeaders } from "@/lib/utils"
import { captureProductEvent, recordDailyFlowEvent } from "@/lib/analytics"

export function RecoveryScreen() {
  const { state, session } = useFitCore()
  const searchParams = useSearchParams()
  const locale = state.settings.locale
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [bootstrap, setBootstrap] = useState<BootstrapPayloadV8 | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsPayload>(() => buildAnalyticsPayload({ range: "7d", timeZone: runtimeTimeZone() }))
  const [bootstrapLoading, setBootstrapLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [bootstrapError, setBootstrapError] = useState("")
  const [analyticsError, setAnalyticsError] = useState("")
  const [bootstrapFailureKind, setBootstrapFailureKind] = useState<ProductStateKind | null>(null)
  const [analyticsFailureKind, setAnalyticsFailureKind] = useState<ProductStateKind | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [bootstrapRetryBusy, setBootstrapRetryBusy] = useState(false)
  const [bootstrapReconnected, setBootstrapReconnected] = useState(false)
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [trendsOpen, setTrendsOpen] = useState(false)
  const bootstrapRetryRequestedRef = useRef(false)

  useEffect(() => { if (searchParams.get("checkin") === "1") setCheckInOpen(true) }, [searchParams])
  useEffect(() => {
    captureProductEvent("recovery_opened", { locale })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "recovery_opened", locale, action: "recovery" })
  }, [locale, session?.access_token])

  useEffect(() => {
    if (!bootstrapReconnected) return
    const timeout = window.setTimeout(() => setBootstrapReconnected(false), 3_600)
    return () => window.clearTimeout(timeout)
  }, [bootstrapReconnected])

  useEffect(() => {
    if (!session?.access_token) return
    const controller = new AbortController()
    const retrying = bootstrapRetryRequestedRef.current
    let timedOut = false
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort() }, 12_000)
    const headers = { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() }
    setBootstrapLoading(true)
    if (!retrying) setBootstrapFailureKind(null)
    void fetch("/api/app/bootstrap", { headers, signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Object.assign(new Error("recovery_data_unavailable"), { status: response.status })
        const next = await response.json() as BootstrapPayloadV8
        if (next.version !== 8 || next.truth?.payloadVersion !== 8) throw new Error("recovery_contract_unavailable")
        setBootstrap(next)
        setBootstrapError("")
        setBootstrapFailureKind(null)
        if (retrying) setBootstrapReconnected(true)
      })
      .catch((reason) => {
        if (controller.signal.aborted && !timedOut) return
        setBootstrapError(reason instanceof Error ? reason.message : "recovery_data_unavailable")
        setBootstrapFailureKind(timedOut ? "timeout" : classifyProductState(reason, { online: typeof navigator === "undefined" ? true : navigator.onLine, fallback: "data_error" }))
      })
      .finally(() => {
        window.clearTimeout(timeout)
        if (!controller.signal.aborted || timedOut) setBootstrapLoading(false)
        if (retrying) {
          bootstrapRetryRequestedRef.current = false
          setBootstrapRetryBusy(false)
        }
      })
    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [reloadKey, session?.access_token])

  const analyticsMaxDays = bootstrap?.capabilities.analyticsMaxDays ?? 0
  const analyticsRanges = useMemo(() => analyticsRangesForMaxDays(analyticsMaxDays), [analyticsMaxDays])

  useEffect(() => {
    if (!session?.access_token || !bootstrap) return
    if (analyticsMaxDays === 0) {
      setAnalyticsLoading(false)
      setAnalyticsError("")
      return
    }
    const controller = new AbortController()
    let timedOut = false
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort() }, 12_000)
    const headers = { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() }
    setAnalyticsLoading(true)
    setAnalyticsFailureKind(null)
    void fetch("/api/analytics?range=7d", { headers, signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Object.assign(new Error("analytics_unavailable"), { status: response.status })
        setAnalytics(await response.json() as AnalyticsPayload)
        setAnalyticsError("")
        setAnalyticsFailureKind(null)
      })
      .catch((reason) => {
        if (controller.signal.aborted && !timedOut) return
        setAnalyticsError(reason instanceof Error ? reason.message : "analytics_unavailable")
        setAnalyticsFailureKind(timedOut ? "timeout" : classifyProductState(reason, { online: typeof navigator === "undefined" ? true : navigator.onLine, fallback: "data_error" }))
      })
      .finally(() => { window.clearTimeout(timeout); if (!controller.signal.aborted || timedOut) setAnalyticsLoading(false) })
    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [analyticsMaxDays, bootstrap, reloadKey, session?.access_token])

  const dailyView = useMemo(() => bootstrap ? buildDailyIntelligenceView({
    truth: bootstrap.truth,
    presentationLocale: locale,
    dashboard: bootstrap.dashboard,
    workoutTemplates: bootstrap.templates,
    workoutDisplayLocale: locale,
    supplements: {
      completed: bootstrap.dashboard.habits.supplementsCompleted,
      total: bootstrap.dashboard.habits.supplementsTotal,
    },
    intelligenceActivity: bootstrap.intelligenceActivity,
    now: new Date(),
  }) : null, [bootstrap, locale])

  async function changeRange(range: AnalyticsRange, force = false) {
    if (!session?.access_token || !analyticsRanges.includes(range) || analyticsLoading || (!force && range === analytics.range)) return
    setAnalyticsLoading(true)
    setAnalyticsFailureKind(null)
    const controller = new AbortController()
    let timedOut = false
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort() }, 12_000)
    try {
      const response = await fetch(`/api/analytics?range=${range}`, { headers: { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() }, signal: controller.signal })
      if (!response.ok) throw Object.assign(new Error("analytics_unavailable"), { status: response.status })
      setAnalytics(await response.json() as AnalyticsPayload)
      setAnalyticsError("")
      setAnalyticsFailureKind(null)
    } catch (reason) {
      setAnalyticsError(reason instanceof Error ? reason.message : "analytics_unavailable")
      setAnalyticsFailureKind(timedOut ? "timeout" : classifyProductState(reason, { online: typeof navigator === "undefined" ? true : navigator.onLine, fallback: "data_error" }))
    } finally {
      window.clearTimeout(timeout)
      setAnalyticsLoading(false)
    }
  }

  function repair(action: HealthSignalState["repairAction"]) {
    captureProductEvent("signal_repair_opened", { locale })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "signal_repair_opened", locale, action: "recovery" })
    window.location.href = action === "add_weight" ? "/profile?weight=1" : "/connect"
  }

  function retryBootstrap() {
    if (bootstrapRetryRequestedRef.current) return
    bootstrapRetryRequestedRef.current = true
    setBootstrapRetryBusy(true)
    setBootstrapReconnected(false)
    setReloadKey((value) => value + 1)
  }

  const subscription = getSubscriptionCopy(locale)

  return <AppShell title={t(locale, "recovery")}>
    <DailyCheckInSheet open={checkInOpen} onClose={() => setCheckInOpen(false)} />
    {dailyView && <RecoveryEvidenceSheet open={evidenceOpen} view={dailyView} onClose={() => setEvidenceOpen(false)} onRepair={repair} />}
    <div className="mobile-page mx-auto max-w-6xl">
      {!dailyView && bootstrapError && bootstrapFailureKind ? <div className="kui-cold-state-region"><ProductStateNotice
        locale={locale}
        context="bootstrap"
        kind={bootstrapFailureKind}
        compact={false}
        layout="cold"
        onAction={retryBootstrap}
        actionBusy={bootstrapRetryBusy}
      /></div> : bootstrapLoading && !dailyView ? <Skeleton lines={6} label={dailyCopy(locale).loadingTitle} className="kui-recovery-experience" /> : dailyView && <section className="kui-recovery-experience">
        {(bootstrapError || bootstrapRetryBusy) && bootstrapFailureKind && <ProductStateNotice
          locale={locale}
          context="recovery_refresh"
          kind={bootstrapFailureKind}
          compact
          layout="inline"
          detail={formatProductStateFreshness(locale, dailyView.lastUpdatedAt)}
          onAction={retryBootstrap}
          actionBusy={bootstrapRetryBusy}
        />}
        {!bootstrapError && bootstrapReconnected && <ProductStateNotice locale={locale} context="recovery_refresh" compact layout="inline" kind="reconnected" />}
        <RecoveryHero view={dailyView} onPrimary={() => {
          const route = dailyView.decision.route
          if (route.includes("checkin=1")) setCheckInOpen(true)
          else window.location.href = route
        }} onWhy={() => {
          setEvidenceOpen(true)
          captureProductEvent("recommendation_explanation_opened", { locale, category: "recovery" })
          if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "recommendation_explanation_opened", locale, action: "recovery" })
        }} />
        <RecoveryDriverList rows={dailyView.recoveryDrivers} locale={locale} onRepair={repair} />
        <CompactTrendSummary locale={locale} detail={analyticsMaxDays === 0 ? subscription.gates.analytics.title : analytics.series.readiness.status === "empty" ? dailyCopy(locale).noTrends : dailyCopy(locale).trendAvailable} onOpen={() => setTrendsOpen((value) => !value)} />
        {trendsOpen && <section aria-label={dailyCopy(locale).trends}>
          {analyticsMaxDays === 0
            ? <ContextualEntitlementGate locale={locale} feature="analytics" compact onUpgrade={() => { window.location.href = "/premium" }} />
            : analyticsError
              ? <ProductStateNotice locale={locale} context="recovery_refresh" compact kind={analyticsFailureKind ?? "data_error"} onAction={() => void changeRange(analytics.range, true)} actionBusy={analyticsLoading} />
              : <AnalyticsHub locale={locale} analytics={analytics} loading={analyticsLoading} readinessDisplay={dailyView.readiness.value} ranges={analyticsRanges} onRange={changeRange} />}
        </section>}
      </section>}
    </div>
  </AppShell>
}
