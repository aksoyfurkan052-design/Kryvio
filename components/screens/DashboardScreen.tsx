"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { CalendarDays, Check, CircleDot, MessageSquare, Share2, SlidersHorizontal } from "lucide-react"
import { createCalibrationProgress, localizedWorkoutName, type BetaReviewState, type DashboardViewModel, type EnergyExpenditureState, type HealthSignalState, type IntelligenceActivityItem, type ProductTruthSnapshot, type RankedRecommendation, type SupplementToday } from "@kryvio/core"
import {
  DailyDecisionHero,
  DailyPlanGroup,
  EvidenceSheet,
  HealthConsentGate,
  MorningBriefing,
  PlanUpdatedNotice,
  PreparedByKryvio,
  ProductStateNotice,
  ReadinessSummary,
  Skeleton,
  TimeAwareGreeting,
  TodaySecondaryDetails,
  TodayProductScreen,
  buildDailyIntelligenceView,
  createBriefingReceipt,
  dailyCopy,
  formatProductStateFreshness,
  hasUnseenBriefingPreparation,
  recommendationPresentation,
  resolveBriefingPresentationMode,
  shouldPresentBriefing,
  classifyProductState,
  type BriefingLaunchReason,
  type BriefingPresentationMode,
  type BriefingReceipt,
  type ProductStateKind,
} from "@kryvio/product-ui"
import { AppShell } from "@/components/layout/AppShell"
import { DailyCheckInSheet } from "@/components/daily/DailyCheckInSheet"
import { ShareCardSheet } from "@/components/sharing/ShareCardSheet"
import { Button } from "@/components/ui/Button"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { buildDailyDecision, latestTodayCheckIn, latestTodayDecision, weeklyReview } from "@/lib/dailyDecision"
import { t } from "@/lib/i18n"
import { captureProductEvent, recordDailyFlowEvent } from "@/lib/analytics"
import { timeZoneHeaders, todayKey } from "@/lib/utils"
import { readWebBriefingReceipt, writeWebBriefingReceipt } from "@/lib/morningBriefing"

export function DashboardScreen() {
  const { state, stats, targets, dispatch, session } = useFitCore()
  const locale = state.settings.locale
  const daily = dailyCopy(locale)
  const c = daily.todaySupport
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [betaReview, setBetaReview] = useState<BetaReviewState>({ eligible: false, day: 0, completed: false })
  const [supplementToday, setSupplementToday] = useState<SupplementToday[]>([])
  const [healthConsent, setHealthConsent] = useState<boolean | null>(null)
  const [consentBusy, setConsentBusy] = useState(false)
  const [consentError, setConsentError] = useState("")
  const [energyExpenditure, setEnergyExpenditure] = useState<EnergyExpenditureState | null>(null)
  const [dashboard, setDashboard] = useState<DashboardViewModel | null>(null)
  const [dashboardStatus, setDashboardStatus] = useState<"idle" | "loading" | "ready" | "error">("idle")
  const [dashboardFailureKind, setDashboardFailureKind] = useState<ProductStateKind | null>(null)
  const [dashboardReload, setDashboardReload] = useState(0)
  const [dashboardRetryBusy, setDashboardRetryBusy] = useState(false)
  const [dashboardReconnected, setDashboardReconnected] = useState(false)
  const [productTruth, setProductTruth] = useState<ProductTruthSnapshot | null>(null)
  const [legacyRecommendation, setLegacyRecommendation] = useState<RankedRecommendation | null>(null)
  const [intelligenceActivity, setIntelligenceActivity] = useState<IntelligenceActivityItem[]>([])
  const [activeEnergyFuel, setActiveEnergyFuel] = useState<{ currentKcal: number; capKcal: 600; source: "health" | "none" }>({ currentKcal: 0, capKcal: 600, source: "none" })
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [briefingOpen, setBriefingOpen] = useState(false)
  const [briefingMode, setBriefingMode] = useState<BriefingPresentationMode>("full")
  const [briefingReceipt, setBriefingReceipt] = useState<BriefingReceipt | null>(null)
  const [briefingReceiptReady, setBriefingReceiptReady] = useState(false)
  const [briefingGateReady, setBriefingGateReady] = useState(false)
  const [planUpdatedVisible, setPlanUpdatedVisible] = useState(false)
  const briefingReasonRef = useRef<BriefingLaunchReason>("automatic")
  const previousRecommendationVersionRef = useRef<string | null>(null)
  const loadedUserRef = useRef<string | null>(null)
  const dashboardRetryRequestedRef = useRef(false)
  const checkIn = latestTodayCheckIn(state)
  const savedDecision = latestTodayDecision(state)
  const legacyDecision = useMemo(() => savedDecision ?? buildDailyDecision(state, stats, targets), [savedDecision, state, stats, targets])
  const review = useMemo(() => weeklyReview(state), [state])
  const recovery = productTruth?.readiness ?? dashboard?.recovery ?? (dashboardStatus === "ready" ? null : targets.adaptiveEnergyPlan.recovery)
  const calibration = createCalibrationProgress({ baselineDays: recovery?.baselineDays ?? 0, confidence: recovery?.confidence ?? 0, signalScores: recovery?.signalScores ?? {} })
  const eveningOutcome = checkIn?.eveningOutcome ?? checkIn?.notes.match(/\[evening:(followed|adjusted|missed)\]/)?.[1] ?? ""
  const canonicalRecommendation = productTruth?.recommendation ?? legacyRecommendation
  const recommendation = canonicalRecommendation ? recommendationPresentation(locale, canonicalRecommendation) : null
  const serverDecision = dashboard?.decision
  const reasonLines = recommendation?.evidenceLines.length
    ? recommendation.evidenceLines
    : (serverDecision?.reasons ?? (productTruth ? [] : legacyDecision.reasons)).map((reason) => t(locale, reason))
  const primaryAction = normalizeRecommendationAction(recommendation?.category ?? serverDecision?.action ?? (productTruth ? "recovery" : legacyDecision.action))
  const primaryRoute = recommendation?.route ?? serverDecision?.route ?? (productTruth ? "/recovery" : legacyDecision.route)
  const fallbackWorkout = dashboard?.nextWorkout
    ? state.workoutTemplates.find((template) => template.id === dashboard.nextWorkout?.id) ?? dashboard.nextWorkout
    : legacyDecision.workoutSuggestion
  const fallbackWorkoutName = localizedWorkoutName(fallbackWorkout, locale)
  const dailyView = useMemo(() => productTruth ? buildDailyIntelligenceView({
    truth: productTruth,
    presentationLocale: locale,
    dashboard,
    workoutTemplates: state.workoutTemplates,
    workoutDisplayLocale: locale,
    supplements: { completed: supplementToday.filter((item) => item.log !== null).length, total: supplementToday.length },
    intelligenceActivity,
    now: new Date(),
    questionDismissed: Boolean(briefingReceipt?.questionDismissedAt),
  }) : null, [briefingReceipt?.questionDismissedAt, dashboard, intelligenceActivity, locale, productTruth, state.workoutTemplates, supplementToday])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("checkin") === "1") setCheckInOpen(true)
    if (params.get("briefing") === "1") {
      briefingReasonRef.current = params.get("source") === "notification" ? "notification" : "explicit"
      params.delete("briefing")
      params.delete("source")
      const query = params.toString()
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`)
    }
  }, [])

  useEffect(() => {
    if (window.localStorage.getItem("kryvio-signature-intro:v45") === "seen") setBriefingGateReady(true)
    const onReady = () => setBriefingGateReady(true)
    window.addEventListener("kryvio:signature-intro-closed", onReady)
    return () => window.removeEventListener("kryvio:signature-intro-closed", onReady)
  }, [])

  useEffect(() => {
    const userId = session?.user.id
    setBriefingOpen(false)
    setBriefingReceipt(userId ? readWebBriefingReceipt(userId) : null)
    setBriefingReceiptReady(Boolean(userId))
  }, [session?.user.id])

  useEffect(() => {
    if (!dailyView || !session?.user.id || !briefingReceiptReady || !briefingGateReady) return
    const reason = briefingReasonRef.current
    const significantPreparation = hasUnseenBriefingPreparation(dailyView.prepared, briefingReceipt)
    if (!shouldPresentBriefing({
      reason,
      enabled: state.settings.morningBriefingEnabled,
      dayKey: dailyView.dayKey,
      recommendationVersion: dailyView.decision.recommendationVersion,
      receipt: briefingReceipt,
      activeWorkout: Boolean(productTruth?.currentWorkout),
      blockingOverlay: checkInOpen || shareOpen,
      significantPreparation,
    })) return
    setBriefingMode(resolveBriefingPresentationMode({ dayKey: dailyView.dayKey, receipt: briefingReceipt, significantPreparation }))
    const next = createBriefingReceipt({
      dayKey: dailyView.dayKey,
      recommendationVersion: dailyView.decision.recommendationVersion,
      action: "viewed",
      previous: briefingReceipt,
    })
    writeWebBriefingReceipt(session.user.id, next)
    setBriefingReceipt(next)
    setBriefingOpen(true)
    briefingReasonRef.current = "automatic"
    captureProductEvent("morning_briefing_viewed", { locale })
    if (session.access_token) void recordDailyFlowEvent(session.access_token, { event: "morning_briefing_viewed", locale, action: primaryAction })
  }, [briefingGateReady, briefingReceipt, briefingReceiptReady, checkInOpen, dailyView, locale, primaryAction, productTruth?.currentWorkout, session?.access_token, session?.user.id, shareOpen, state.settings.morningBriefingEnabled])

  useEffect(() => {
    const version = dailyView?.decision.recommendationVersion ?? null
    const previous = previousRecommendationVersionRef.current
    if (previous && version && previous !== version) {
      setPlanUpdatedVisible(true)
      captureProductEvent("plan_updated_notice_viewed", { locale, category: dailyView?.decision.category ?? "data" })
      if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "plan_updated_notice_viewed", locale, action: primaryAction })
    }
    previousRecommendationVersionRef.current = version
  }, [dailyView?.decision.category, dailyView?.decision.recommendationVersion, locale, primaryAction, session?.access_token])

  useEffect(() => {
    if (checkIn && !savedDecision) dispatch({ type: "refreshDailyDecision", decision: buildDailyDecision(state, stats, targets, checkIn) })
  }, [checkIn, dispatch, savedDecision, state, stats, targets])

  useEffect(() => {
    if (!session?.access_token) return
    const key = `kryvio-daily-active:${session.user.id}:${todayKey()}`
    if (window.localStorage.getItem(key)) return
    window.localStorage.setItem(key, "1")
    captureProductEvent("daily_active", { locale })
    captureProductEvent("daily_decision_opened", { action: primaryAction, locale })
    void recordDailyFlowEvent(session.access_token, { event: "daily_active", locale, action: primaryAction })
    void recordDailyFlowEvent(session.access_token, { event: "daily_decision_opened", locale, action: primaryAction })
  }, [locale, primaryAction, session])

  useEffect(() => {
    if (!dashboardReconnected) return
    const timeout = window.setTimeout(() => setDashboardReconnected(false), 3_600)
    return () => window.clearTimeout(timeout)
  }, [dashboardReconnected])

  useEffect(() => {
    if (!session?.access_token) return
    const controller = new AbortController()
    const retrying = dashboardRetryRequestedRef.current
    const userId = session.user.id
    if (loadedUserRef.current !== userId) {
      loadedUserRef.current = userId
      setDashboard(null)
      setProductTruth(null)
      setLegacyRecommendation(null)
      setIntelligenceActivity([])
    }
    setDashboardStatus("loading")
    if (!retrying) setDashboardFailureKind(null)
    let timedOut = false
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort() }, 12_000)
    void fetch("/api/app/bootstrap", { headers: { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() }, signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Object.assign(new Error("bootstrap_failed"), { status: response.status })
        return response.json()
      })
      .then((payload) => {
        if (payload?.betaReview) setBetaReview(payload.betaReview)
        if (Array.isArray(payload?.supplementToday)) setSupplementToday(payload.supplementToday)
        if (payload?.healthConsent) setHealthConsent(Boolean(payload.healthConsent.granted))
        if (payload?.energyExpenditure) setEnergyExpenditure(payload.energyExpenditure)
        if (payload?.activeEnergyFuel) setActiveEnergyFuel(payload.activeEnergyFuel)
        if (Number(payload?.version) >= 6 && payload.dashboard) setDashboard(payload.dashboard)
        if (Number(payload?.version) >= 8 && payload.truth) {
          setProductTruth(payload.truth)
        } else {
          if (Number(payload?.version) >= 7 && Array.isArray(payload.recommendations)) setLegacyRecommendation(payload.recommendations.find((item: RankedRecommendation) => item.state === "active") ?? null)
        }
        if (Number(payload?.version) >= 7 && Array.isArray(payload.intelligenceActivity)) setIntelligenceActivity(payload.intelligenceActivity)
        setDashboardStatus("ready")
        setDashboardFailureKind(null)
        if (retrying) setDashboardReconnected(true)
      })
      .catch((error) => {
        if (error?.name === "AbortError" && !timedOut) return
        setDashboardFailureKind(timedOut ? "timeout" : classifyProductState(error, { online: typeof navigator === "undefined" ? true : navigator.onLine, fallback: "data_error" }))
        setDashboardStatus("error")
      })
      .finally(() => {
        window.clearTimeout(timeout)
        if (retrying) {
          dashboardRetryRequestedRef.current = false
          setDashboardRetryBusy(false)
        }
      })
    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [dashboardReload, session?.access_token, session?.user.id])

  const navigate = (route: string) => { window.location.href = route }
  function retryDashboard() {
    if (dashboardRetryRequestedRef.current) return
    dashboardRetryRequestedRef.current = true
    setDashboardRetryBusy(true)
    setDashboardReconnected(false)
    setDashboardReload((value) => value + 1)
  }
  function openPrimary() {
    captureProductEvent("today_primary_action_opened", { locale, category: dailyView?.decision.category ?? primaryAction })
    captureProductEvent("daily_decision_started", { action: primaryAction, locale })
    if (session?.access_token) {
      void recordDailyFlowEvent(session.access_token, { event: "today_primary_action_opened", locale, action: primaryAction })
      void recordDailyFlowEvent(session.access_token, { event: "daily_decision_started", locale, action: primaryAction })
    }
    navigate(dailyView?.decision.route ?? primaryRoute)
  }
  function openEvidence() {
    setBriefingOpen(false)
    setEvidenceOpen(true)
    captureProductEvent("recommendation_explanation_opened", { locale, category: dailyView?.decision.category ?? "data" })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "recommendation_explanation_opened", locale, action: primaryAction })
  }
  function skipBriefing() {
    if (!dailyView || !session?.user.id) { setBriefingOpen(false); return }
    const next = createBriefingReceipt({ dayKey: dailyView.dayKey, recommendationVersion: dailyView.decision.recommendationVersion, action: "skipped", previous: briefingReceipt })
    writeWebBriefingReceipt(session.user.id, next)
    setBriefingReceipt(next)
    setBriefingOpen(false)
    captureProductEvent("morning_briefing_skipped", { locale })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "morning_briefing_skipped", locale, action: primaryAction })
  }
  function openBriefingExplicitly() {
    if (!dailyView || !session?.user.id || productTruth?.currentWorkout || checkInOpen || shareOpen || evidenceOpen) return
    const significantPreparation = hasUnseenBriefingPreparation(dailyView.prepared, briefingReceipt)
    setBriefingMode(resolveBriefingPresentationMode({ dayKey: dailyView.dayKey, receipt: briefingReceipt, significantPreparation }))
    const next = createBriefingReceipt({ dayKey: dailyView.dayKey, recommendationVersion: dailyView.decision.recommendationVersion, action: "viewed", previous: briefingReceipt })
    writeWebBriefingReceipt(session.user.id, next)
    setBriefingReceipt(next)
    setBriefingOpen(true)
    captureProductEvent("morning_briefing_viewed", { locale })
    if (session.access_token) void recordDailyFlowEvent(session.access_token, { event: "morning_briefing_viewed", locale, action: primaryAction })
  }
  function completeBriefing() {
    setBriefingOpen(false)
    captureProductEvent("morning_briefing_completed", { locale })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "morning_briefing_completed", locale, action: primaryAction })
    openPrimary()
  }
  function dismissBriefingQuestion() {
    if (!dailyView || !session?.user.id) return
    const next = createBriefingReceipt({ dayKey: dailyView.dayKey, recommendationVersion: dailyView.decision.recommendationVersion, action: "question_dismissed", previous: briefingReceipt })
    writeWebBriefingReceipt(session.user.id, next)
    setBriefingReceipt(next)
    setBriefingOpen(false)
    navigate(dailyView.briefingQuestion?.route ?? "/recovery?checkin=1")
  }
  function repairSignal(signal: { repairAction: HealthSignalState["repairAction"] }) {
    captureProductEvent("signal_repair_opened", { locale })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "signal_repair_opened", locale, action: primaryAction })
    navigate(signal.repairAction === "add_weight" ? "/profile?weight=1" : "/connect")
  }
  function recordEvening(outcome: "followed" | "adjusted" | "missed") {
    if (!checkIn) { setCheckInOpen(true); return }
    const now = new Date().toISOString()
    const notes = checkIn.notes.replace(/\s*\[evening:(followed|adjusted|missed)\]/g, "").trim()
    const nextCheckIn = { ...checkIn, notes, eveningOutcome: outcome, eveningRecordedAt: now, createdAt: now }
    dispatch({ type: "submitDailyCheckIn", checkIn: nextCheckIn, decision: buildDailyDecision(state, stats, targets, nextCheckIn) })
    captureProductEvent("evening_reflection", { outcome, locale })
  }
  function openBetaReview() {
    captureProductEvent("beta_review_viewed", { day: betaReview.day, locale })
    if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "beta_review_viewed", locale, day: betaReview.day })
    window.location.href = `/feedback?review=1&day=${betaReview.day}`
  }
  async function grantHealthConsent() {
    if (!session?.access_token || consentBusy) return
    setConsentBusy(true); setConsentError("")
    try {
      const response = await fetch("/api/privacy/health-consent", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ accepted: true }) })
      if (!response.ok) throw new Error("consent_failed")
      setHealthConsent(true)
      const bootstrap = await fetch("/api/app/bootstrap", { headers: { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() } }).then((result) => result.ok ? result.json() : null)
      if (bootstrap?.energyExpenditure) setEnergyExpenditure(bootstrap.energyExpenditure)
      if (bootstrap?.activeEnergyFuel) setActiveEnergyFuel(bootstrap.activeEnergyFuel)
    } catch { setConsentError(daily.healthConsentSaveError) }
    finally { setConsentBusy(false) }
  }
  return <AppShell title={t(locale, "today")}>
    <DailyCheckInSheet open={checkInOpen} onClose={() => setCheckInOpen(false)} />
    <ShareCardSheet open={shareOpen} onClose={() => setShareOpen(false)} locale={locale} kind="weekly_review" title={c.week} subtitle={c.weekBody} firstName={firstName(state.user.name)} metrics={[{ label: c.sessions, value: String(review.workouts) }, { label: c.checkIns, value: String(review.checkIns) }, { label: c.meals, value: String(review.meals) }]} />
    {dailyView && <MorningBriefing open={briefingOpen} view={dailyView} mode={briefingMode} onSkip={skipBriefing} onContinue={completeBriefing} onWhy={openEvidence} onQuestion={dailyView.briefingQuestion ? dismissBriefingQuestion : undefined} />}
    {dailyView && <EvidenceSheet open={evidenceOpen} evidence={dailyView.evidence} readiness={dailyView.readiness} locale={locale} onClose={() => setEvidenceOpen(false)} onRepair={(action) => repairSignal({ repairAction: action })} />}
    <div className="mobile-page mx-auto max-w-6xl space-y-7">
      {dailyView ? <div className="kui-daily-experience">
        <TimeAwareGreeting greeting={dailyView.greeting} actionLabel={daily.openBriefing} onAction={openBriefingExplicitly} />
        {(dashboardStatus === "error" || dashboardRetryBusy) && dashboardFailureKind && <ProductStateNotice locale={locale} context="today_refresh" compact layout="inline" kind={dashboardFailureKind} detail={formatProductStateFreshness(locale, dailyView.lastUpdatedAt)} onAction={retryDashboard} actionBusy={dashboardRetryBusy} />}
        {dashboardStatus === "ready" && dashboardReconnected && <ProductStateNotice locale={locale} context="today_refresh" compact layout="inline" kind="reconnected" />}
        <DailyDecisionHero decision={dailyView.decision} locale={locale} adaptive={dailyView.adaptiveExperience} onPrimary={openPrimary} onWhy={dailyView.decision.recommendationId ? openEvidence : undefined} />
        <ReadinessSummary readiness={dailyView.readiness} locale={locale} onDetails={() => setEvidenceOpen(true)} />
        <DailyPlanGroup rows={dailyView.dailyPlan} locale={locale} onOpen={(row) => row.id === "checkin" ? setCheckInOpen(true) : navigate(row.route)} />
        <PlanUpdatedNotice visible={planUpdatedVisible} locale={locale} onOpen={() => { setPlanUpdatedVisible(false); setEvidenceOpen(true) }} />
        <PreparedByKryvio items={dailyView.prepared} locale={locale} onOpen={(item) => {
          captureProductEvent("prepared_by_kryvio_opened", { locale })
          if (session?.access_token) void recordDailyFlowEvent(session.access_token, { event: "prepared_by_kryvio_opened", locale, action: primaryAction })
          if (item.route) navigate(item.route)
        }} />
        <TodaySecondaryDetails primary={dailyView.primarySignals} secondary={dailyView.secondarySignals} evidence={dailyView.evidence} locale={locale} onRepair={repairSignal} onEvidence={openEvidence} />
        {healthConsent === false && <section className="grid gap-3"><HealthConsentGate locale={locale} busy={consentBusy} onGrant={grantHealthConsent} />{consentError && <p role="alert" className="text-sm text-[var(--color-status-error)]">{consentError}</p>}</section>}
      </div> : dashboardFailureKind && (dashboardStatus === "error" || dashboardRetryBusy) ? <div className="kui-cold-state-region"><ProductStateNotice locale={locale} context="bootstrap" compact={false} layout="cold" kind={dashboardFailureKind} onAction={retryDashboard} actionBusy={dashboardRetryBusy} /></div> : dashboardStatus === "loading" ? <Skeleton lines={6} label={c.loadingTitle} className="kui-daily-experience" /> : <TodayProductScreen
        locale={locale}
        firstName={firstName(state.user.name)}
        decisionTitle={recommendation?.title ?? t(locale, serverDecision?.primaryAction || legacyDecision.actionLabelKey)}
        decisionBody={recommendation?.summary ?? t(locale, serverDecision?.reasons[0] || legacyDecision.reasons[0] || "reasonControlledTraining")}
        recovery={recovery}
        reasonLines={reasonLines}
        calibration={calibration}
        checkInFresh={Boolean(checkIn)}
        energyExpenditure={energyExpenditure}
        activeEnergyFuel={activeEnergyFuel}
        intelligence={undefined}
        onPrimary={openPrimary}
        onCheckIn={() => setCheckInOpen(true)}
        actions={[
          { icon: "health", label: c.health, title: !recovery || recovery.insufficientData ? c.health : `${recovery.baselineDays}/28`, body: c.healthBody, onClick: () => navigate("/connect") },
          { icon: "nutrition", label: t(locale, "nutrition"), title: `${Math.max(0, Math.round(productTruth?.nutritionToday.remaining.calories ?? dashboard?.calories.remaining ?? targets.caloriesTarget - stats.calories))} kcal`, body: c.nutritionBody, onClick: () => navigate("/nutrition") },
          { icon: "training", label: t(locale, "training"), title: fallbackWorkoutName, body: c.trainingBody, onClick: () => navigate("/workouts") },
          { icon: "routine", label: c.supplements, title: supplementToday.length ? `${supplementToday.filter((item) => item.log !== null).length}/${supplementToday.length}` : c.supplementNone, body: c.supplementBody, onClick: () => navigate("/supplements") },
        ]}
      />}
      {dailyView?.period === "evening" && <section className="kui-today-support kui-evening-reflection"><div className="kui-evening-layout"><div><p className="kui-support-eyebrow">{c.evening}</p><h2 className="kui-support-title">{c.eveningBody}</h2>{!checkIn && <p className="kui-support-help">{c.needsCheckIn}</p>}</div><div className="kui-outcome-grid">{([{ value: "followed", label: c.followed, icon: Check }, { value: "adjusted", label: c.adjusted, icon: SlidersHorizontal }, { value: "missed", label: c.missed, icon: CircleDot }] as const).map(({ value, label, icon: Icon }) => <button key={value} type="button" aria-pressed={eveningOutcome === value} onClick={() => recordEvening(value)} className={`kui-outcome-button ${eveningOutcome === value ? "is-active" : ""}`}><Icon aria-hidden="true" />{label}</button>)}</div></div></section>}
      {betaReview.eligible && <section className="kui-today-support kui-beta-review"><div><p className="kui-support-eyebrow">{c.reviewKicker} {betaReview.day}</p><h2 className="kui-support-title">{c.reviewTitle}</h2><p className="kui-support-body">{c.reviewBody}</p></div><Button onClick={openBetaReview}><MessageSquare className="h-4 w-4" />{c.reviewAction}</Button></section>}
      <section className="kui-today-support kui-week-review">
        <div><p className="kui-support-eyebrow"><CalendarDays aria-hidden="true" />{c.week}</p><h2 className="kui-week-title">{t(locale, review.focusKey)}</h2><p className="kui-support-body">{c.weekBody}</p><Button variant="ghost" className="kui-share-action" onClick={() => setShareOpen(true)}><Share2 className="h-4 w-4" />{c.share}</Button></div>
        <div className="kui-week-metrics"><WeekMetric label={c.sessions} value={review.workouts} /><WeekMetric label={c.checkIns} value={review.checkIns} /><WeekMetric label={c.meals} value={review.meals} /></div>
      </section>
    </div>
  </AppShell>
}

function firstName(name: string) { return name.trim().split(/\s+/)[0] || "" }
function normalizeRecommendationAction(action: string): "nutrition" | "training" | "recovery" { return action === "nutrition" || action === "training" ? action : "recovery" }
function WeekMetric({ label, value }: { label: string; value: number }) { return <div className="kui-week-metric"><strong className="metric-number">{value}</strong><span>{label}</span></div> }
