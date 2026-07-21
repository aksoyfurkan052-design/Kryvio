"use client"

import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { buildAnalyticsPayload, runtimeTimeZone, type AnalyticsPayload, type AnalyticsRange, type BootstrapPayloadV8, type HealthSignalState } from "@kryvio/core"
import {
  AnalyticsHub,
  CompactTrendSummary,
  DataBasisSummary,
  EvidenceSheet,
  ProductState,
  RecoveryDriverList,
  RecoveryHero,
  Skeleton,
  buildDailyIntelligenceView,
  dailyCopy,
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
  const [reloadKey, setReloadKey] = useState(0)
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [trendsOpen, setTrendsOpen] = useState(false)

  useEffect(() => { if (searchParams.get("checkin") === "1") setCheckInOpen(true) }, [searchParams])
  useEffect(() => {
    captureProductEvent("recovery_opened", { locale })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "recovery_opened", locale, action: "recovery" })
  }, [locale, session?.access_token])

  useEffect(() => {
    if (!session?.access_token) return
    const controller = new AbortController()
    const headers = { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() }
    setBootstrapLoading(true)
    setAnalyticsLoading(true)
    void fetch("/api/app/bootstrap", { headers, signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("recovery_data_unavailable")
        const next = await response.json() as BootstrapPayloadV8
        if (next.version !== 8 || next.truth?.payloadVersion !== 8) throw new Error("recovery_contract_unavailable")
        setBootstrap(next)
        setBootstrapError("")
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setBootstrapError(reason instanceof Error ? reason.message : "recovery_data_unavailable")
      })
      .finally(() => { if (!controller.signal.aborted) setBootstrapLoading(false) })
    void fetch("/api/analytics?range=7d", { headers, signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("analytics_unavailable")
        setAnalytics(await response.json() as AnalyticsPayload)
        setAnalyticsError("")
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setAnalyticsError(reason instanceof Error ? reason.message : "analytics_unavailable")
      })
      .finally(() => { if (!controller.signal.aborted) setAnalyticsLoading(false) })
    return () => controller.abort()
  }, [reloadKey, session?.access_token])

  const dailyView = useMemo(() => bootstrap ? buildDailyIntelligenceView({
    truth: bootstrap.truth,
    dashboard: bootstrap.dashboard,
    supplements: {
      completed: bootstrap.dashboard.habits.supplementsCompleted,
      total: bootstrap.dashboard.habits.supplementsTotal,
    },
    intelligenceActivity: bootstrap.intelligenceActivity,
    now: new Date(),
  }) : null, [bootstrap])

  async function changeRange(range: AnalyticsRange, force = false) {
    if (!session?.access_token || analyticsLoading || (!force && range === analytics.range)) return
    setAnalyticsLoading(true)
    try {
      const response = await fetch(`/api/analytics?range=${range}`, { headers: { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() } })
      if (!response.ok) throw new Error("analytics_unavailable")
      setAnalytics(await response.json() as AnalyticsPayload)
      setAnalyticsError("")
    } catch (reason) {
      setAnalyticsError(reason instanceof Error ? reason.message : "analytics_unavailable")
    } finally {
      setAnalyticsLoading(false)
    }
  }

  function repair(action: HealthSignalState["repairAction"]) {
    captureProductEvent("signal_repair_opened", { locale })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "signal_repair_opened", locale, action: "recovery" })
    window.location.href = action === "add_weight" ? "/profile?weight=1" : "/connect"
  }

  return <AppShell title={t(locale, "recovery")}>
    <DailyCheckInSheet open={checkInOpen} onClose={() => setCheckInOpen(false)} />
    {dailyView && <EvidenceSheet open={evidenceOpen} evidence={dailyView.evidence} readiness={dailyView.readiness} locale={locale} onClose={() => setEvidenceOpen(false)} onRepair={repair} />}
    <div className="mobile-page mx-auto max-w-6xl">
      {bootstrapLoading && !dailyView ? <Skeleton lines={6} label={dailyCopy(locale).loadingTitle} className="kui-recovery-experience" /> : dailyView && <section className="kui-recovery-experience">
        <RecoveryHero view={dailyView} onPrimary={() => {
          const route = dailyView.decision.route
          if (route.includes("checkin=1")) setCheckInOpen(true)
          else window.location.href = route
        }} onWhy={() => {
          setEvidenceOpen(true)
          captureProductEvent("recommendation_explanation_opened", { locale, category: dailyView.decision.category })
          if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "recommendation_explanation_opened", locale, action: "recovery" })
        }} />
        <RecoveryDriverList rows={dailyView.recoveryDrivers} locale={locale} onRepair={repair} />
        <DataBasisSummary evidence={dailyView.evidence} locale={locale} onOpen={() => setEvidenceOpen(true)} />
        <CompactTrendSummary locale={locale} detail={analytics.series.readiness.status === "empty" ? dailyCopy(locale).noTrends : dailyCopy(locale).trendAvailable} onOpen={() => setTrendsOpen((value) => !value)} />
        {trendsOpen && <section aria-label={dailyCopy(locale).trends}>
          {analyticsError ? <ProductState compact kind={typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error"} title={dailyCopy(locale).trendsRefreshTitle} body={dailyCopy(locale).trendsRefreshBody} actionLabel={dailyCopy(locale).retry} onAction={() => void changeRange(analytics.range, true)} /> : <AnalyticsHub locale={locale} analytics={analytics} loading={analyticsLoading} readinessDisplay={dailyView.readiness.value} onRange={changeRange} />}
        </section>}
      </section>}
      {bootstrapError && <div className="mt-4"><ProductState
        kind={typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error"}
        compact
        title={dailyView ? dailyCopy(locale).recoveryRefreshTitle : dailyCopy(locale).dataErrorTitle}
        body={dailyView ? dailyCopy(locale).recoveryRefreshBody : dailyCopy(locale).dataErrorBody}
        actionLabel={dailyCopy(locale).retry}
        onAction={() => setReloadKey((value) => value + 1)}
      /></div>}
    </div>
  </AppShell>
}
