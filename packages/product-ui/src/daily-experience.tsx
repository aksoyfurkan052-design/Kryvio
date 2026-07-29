"use client"

import { CaretRight, Check, Info, WarningCircle } from "@phosphor-icons/react"
import { useEffect, useState, type AnimationEvent, type CSSProperties, type ReactNode } from "react"
import { formatTime, type HealthSignalState, type ProductLocale } from "@kryvio/core"
import { dailyCopy } from "./daily-copy"
import type {
  BriefingPreparationStepViewModel,
  BriefingPresentationMode,
  DailyDecisionViewModel,
  DailyIntelligenceViewModel,
  DailyPlanRowViewModel,
  DecisionEvidenceViewModel,
  EvidenceRowViewModel,
  PreparedActivityViewModel,
  ReadinessSummaryViewModel,
  SignalViewModel,
} from "./daily-intelligence"
import { AppSheet, FullscreenFlow } from "./overlays"
import { IconButton, IntelligenceMarker, PrimaryButton, SecondaryButton, StatusChip, TertiaryButton } from "./foundation"
import { KryvioGlyph, type KryvioGlyphName } from "./icons"
import {
  ReadinessBand,
  ReadinessCompact,
  ReadinessHero as ReadinessHeroMeter,
  ReadinessMeter,
  RecoveryReadinessMeter,
  ReadinessStatus,
} from "./readiness-meter-view"

export function TimeAwareGreeting({ greeting, dayKey, actionLabel, actionId, onAction }: { greeting: string; dayKey?: string; actionLabel?: string; actionId?: string; onAction?: () => void }) {
  return <header className="kui-time-aware-greeting"><h1>{greeting}</h1>{onAction && actionLabel && <button type="button" data-kryvio-action={actionId} onClick={onAction}>{actionLabel}</button>}{dayKey && <time dateTime={dayKey}>{dayKey}</time>}</header>
}

export function MorningBriefing({ open, view, mode = "full", onSkip, onContinue, onWhy, onQuestion }: {
  open: boolean
  view: DailyIntelligenceViewModel
  mode?: BriefingPresentationMode
  onSkip: () => void
  onContinue: () => void
  onWhy?: () => void
  onQuestion?: () => void
}) {
  const c = dailyCopy(view.locale)
  const reducedMotion = useReducedMotionPreference()
  const pageVisible = usePageVisibility()
  const offline = useOfflineState()
  const [sequenceComplete, setSequenceComplete] = useState(false)
  const preparedUpdate = mode === "update" ? view.prepared.find((item) => item.reopensBriefing) ?? null : null
  const decisionDelay = reducedMotion ? 0 : mode === "full" ? 420 + view.preparationSteps.length * 170 : mode === "update" ? 340 : 80
  const sequenceStyle = { "--briefing-decision-delay": `${decisionDelay}ms` } as CSSProperties

  useEffect(() => {
    setSequenceComplete(open && reducedMotion)
  }, [mode, open, reducedMotion, view.decision.recommendationVersion])

  const runExit = (action: () => void) => runBriefingExit(action, reducedMotion)
  const completeSequence = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.currentTarget === event.target) setSequenceComplete(true)
  }

  return <FullscreenFlow
    open={open}
    title={c.briefingTitle}
    closeLabel={c.skip}
    onClose={() => runExit(onSkip)}
    action={<button type="button" className="kui-briefing-skip" data-kryvio-action="briefing:skip" onClick={() => runExit(onSkip)}>{c.skip}</button>}
    className={`kui-morning-briefing is-${mode}${pageVisible ? "" : " is-paused"}`}
  >
    <div className="kui-morning-briefing-inner" style={sequenceStyle} data-briefing-mode={mode} aria-busy={!sequenceComplete}>
      <div className="kui-briefing-entry"><TimeAwareGreeting greeting={view.greeting} /></div>
      <IntelligenceMarker label={mode === "update" ? c.preparedTitle : c.briefingTitle} active={mode !== "compact"} decorative className="kui-briefing-intelligence" />
      {offline && <p className="kui-briefing-offline"><strong>{c.offlineTitle}</strong><span>{c.offlineBody}</span></p>}
      {mode === "full" && view.preparationSteps.length > 0 && <ol className="kui-briefing-preparation" aria-label={c.briefingBody}>
        {view.preparationSteps.map((step, index) => <BriefingPreparationStep key={step.id} step={step} delayMs={280 + index * 170} />)}
      </ol>}
      {preparedUpdate && <div className="kui-briefing-update">
        <Check weight="bold" aria-hidden="true" />
        <span><strong>{preparedUpdate.title}</strong><small>{preparedUpdate.detail}</small></span>
      </div>}
      {view.briefingQuestion && onQuestion && <section className="kui-briefing-question">
        <div><strong>{view.briefingQuestion.title}</strong><p>{view.briefingQuestion.body}</p></div>
        <SecondaryButton data-kryvio-action="briefing:question" onClick={() => runExit(onQuestion)}>{c.answerQuestion}</SecondaryButton>
      </section>}
      <section className="kui-briefing-result">
        <p>{c.todayImportant}</p>
        <h2>{view.decision.title}</h2>
        <span>{view.decision.reason}</span>
        <div className="kui-briefing-readiness"><ReadinessMeter view={view.readiness} variant="briefing" reveal={mode !== "compact"} /></div>
        <div className="kui-briefing-result-actions" onAnimationEnd={completeSequence}>
          <PrimaryButton data-kryvio-action="briefing:continue" onClick={() => runExit(onContinue)}>{view.decision.actionLabel}<CaretRight /></PrimaryButton>
          {onWhy && view.decision.recommendationId && <SecondaryButton data-kryvio-action="briefing:why" onClick={() => runExit(onWhy)}>{c.why}</SecondaryButton>}
        </div>
      </section>
      <span className="kui-sr-only" role="status" aria-live="polite">{sequenceComplete ? `${c.briefingReady} ${c.todayImportant}: ${view.decision.title} ${view.decision.reason}` : ""}</span>
    </div>
  </FullscreenFlow>
}

export function BriefingPreparationStep({ step, delayMs = 0 }: { step: BriefingPreparationStepViewModel; delayMs?: number }) {
  const Icon = step.state === "attention" ? WarningCircle : Check
  const style = { "--briefing-step-delay": `${delayMs}ms` } as CSSProperties
  return <li className={`kui-briefing-preparation-step is-${step.state}`} style={style}>
    <Icon weight="bold" aria-hidden="true" />
    <span><strong>{step.label}</strong>{step.detail && <small>{step.detail}</small>}</span>
  </li>
}

function useReducedMotionPreference() {
  const [reducedMotion, setReducedMotion] = useState(false)
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReducedMotion(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return reducedMotion
}

function usePageVisibility() {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const update = () => setVisible(document.visibilityState !== "hidden")
    update()
    document.addEventListener("visibilitychange", update)
    return () => document.removeEventListener("visibilitychange", update)
  }, [])
  return visible
}

function useOfflineState() {
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [])
  return offline
}

type BriefingTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> }
}

function runBriefingExit(action: () => void, reducedMotion: boolean) {
  if (reducedMotion || typeof document === "undefined") {
    action()
    return
  }
  const transitionDocument = document as BriefingTransitionDocument
  if (!transitionDocument.startViewTransition) {
    action()
    return
  }
  const root = document.documentElement
  const transitionClass = "kui-briefing-transition-active"
  root.classList.remove(transitionClass)
  root.classList.add(transitionClass)
  let actionCalled = false
  try {
    const transition = transitionDocument.startViewTransition(() => {
      actionCalled = true
      action()
    })
    const clearTransitionState = () => root.classList.remove(transitionClass)
    void transition.finished.then(clearTransitionState, clearTransitionState)
  } catch {
    root.classList.remove(transitionClass)
    if (!actionCalled) action()
  }
}

export function DailyDecisionHero({ decision, locale, adaptive = false, primaryLoading = false, primaryDisabled = false, onPrimary, onWhy }: {
  decision: DailyDecisionViewModel
  locale: ProductLocale
  adaptive?: boolean
  primaryLoading?: boolean
  primaryDisabled?: boolean
  onPrimary: () => void
  onWhy?: () => void
}) {
  const c = dailyCopy(locale)
  return <section className={`kui-daily-decision${adaptive ? " is-adaptive" : ""}`} aria-label={`${c.todayImportant}. ${decision.title}. ${decision.reason}`}>
    <div className="kui-daily-decision-copy">
      <p>{c.todayImportant}{adaptive && <span aria-hidden="true" />}</p>
      <h2>{decision.title}</h2>
      <strong>{decision.reason}</strong>
    </div>
    <div className="kui-daily-decision-actions">
      <PrimaryButton loading={primaryLoading} disabled={primaryDisabled} onClick={onPrimary}>{decision.actionLabel}<CaretRight /></PrimaryButton>
      {onWhy && decision.recommendationId && <TertiaryButton onClick={onWhy}><Info />{c.whyFocus}</TertiaryButton>}
    </div>
  </section>
}

export function ReadinessSummary({ readiness, locale, onDetails, compact = true }: {
  readiness: ReadinessSummaryViewModel
  locale: ProductLocale
  onDetails?: () => void
  compact?: boolean
}) {
  const c = dailyCopy(locale)
  return compact
    ? <ReadinessCompact view={readiness} label={c.readiness} detailsLabel={c.details} onDetails={onDetails} />
    : <ReadinessHeroMeter view={readiness} />
}

export function DailyPlanGroup({ rows, locale, onOpen, disabled = false }: { rows: DailyPlanRowViewModel[]; locale: ProductLocale; onOpen: (row: DailyPlanRowViewModel) => void; disabled?: boolean }) {
  const c = dailyCopy(locale)
  return <section className="kui-daily-plan" aria-labelledby="kui-daily-plan-title">
    <header><h2 id="kui-daily-plan-title">{c.dailyPlan}</h2></header>
    <div>{rows.map((row) => <DailyPlanRow key={row.id} row={row} disabled={disabled} onOpen={() => onOpen(row)} />)}</div>
  </section>
}

export function DailyPlanRow({ row, onOpen, disabled = false }: { row: DailyPlanRowViewModel; onOpen: () => void; disabled?: boolean }) {
  const accessibleName = [row.label, row.status, row.detail].filter(Boolean).join(". ")
  return <button type="button" className={`kui-daily-plan-row tone-${row.tone}`} aria-label={accessibleName} disabled={disabled} onClick={onOpen}>
    <span className="kui-daily-plan-icon"><KryvioGlyph name={planGlyph(row.id)} size={23} /></span>
    <span><small>{row.label}</small><strong>{row.status}</strong>{row.detail && <em>{row.detail}</em>}</span>
    <CaretRight aria-hidden="true" />
  </button>
}

export function ImportantSignals({ primary, secondary, locale, onRepair }: {
  primary: SignalViewModel[]
  secondary: SignalViewModel[]
  locale: ProductLocale
  onRepair?: (signal: SignalViewModel) => void
}) {
  const c = dailyCopy(locale)
  if (!primary.length && !secondary.length) return null
  return <section className="kui-important-signals" aria-labelledby="kui-important-signals-title">
    <header><h2 id="kui-important-signals-title">{c.importantSignals}</h2></header>
    <div>{primary.map((signal) => <SignalRow key={signal.key} signal={signal} onRepair={onRepair ? () => onRepair(signal) : undefined} />)}</div>
    {secondary.length > 0 && <details><summary>{c.allSignals}<span>{secondary.length}</span></summary><div>{secondary.map((signal) => <SignalRow key={signal.key} signal={signal} onRepair={onRepair ? () => onRepair(signal) : undefined} />)}</div></details>}
  </section>
}

export function TodaySecondaryDetails({ primary, secondary, evidence, locale, onRepair, onEvidence }: {
  primary: SignalViewModel[]
  secondary: SignalViewModel[]
  evidence: DecisionEvidenceViewModel
  locale: ProductLocale
  onRepair?: (signal: SignalViewModel) => void
  onEvidence: () => void
}) {
  const c = dailyCopy(locale)
  const signals = [...primary, ...secondary]
  if (!signals.length && evidence.usedSignals === 0) return null
  return <section className="kui-today-secondary" aria-label={c.importantSignals}>
    <details>
      <summary>
        <span><strong>{c.importantSignals}</strong><small>{c.secondaryDetails}</small></span>
        <span className="kui-today-secondary-count">{signals.length}</span>
        <CaretRight className="kui-today-secondary-caret" aria-hidden="true" />
      </summary>
      <div className="kui-today-secondary-content">
        {signals.length > 0 && <div className="kui-today-signal-list">{signals.map((signal) => <SignalRow key={signal.key} signal={signal} onRepair={onRepair && signal.repairAction ? () => onRepair(signal) : undefined} />)}</div>}
        <button type="button" className="kui-today-evidence-link" onClick={onEvidence}>
          <span><small>{c.howDecided}</small><strong>{c.usedSignalCount(evidence.usedSignals)}</strong></span>
          {evidence.recommendationId && <ConfidenceBand level={evidence.confidence} label={`${c.recommendationConfidence}: ${evidence.confidenceLabel}`} />}
          <CaretRight aria-hidden="true" />
        </button>
      </div>
    </details>
  </section>
}

export function SignalRow({ signal, onRepair }: { signal: SignalViewModel; onRepair?: () => void }) {
  return <div className={`kui-signal-row status-${signal.repairAction ? "attention" : "current"}`}>
    <span className="kui-signal-row-icon"><KryvioGlyph name={signalGlyph(signal.key)} size={22} /></span>
    <span><small>{signal.label}</small><strong>{signal.value}</strong><em>{[signal.freshness, signal.source].filter(Boolean).join(" · ")}</em></span>
    {onRepair && signal.repairAction && <IconButton label={`${signal.status}: ${signal.label}`} onClick={onRepair}><CaretRight /></IconButton>}
  </div>
}

export function ConfidenceBand({ level, label }: { level: "low" | "medium" | "high"; label: string }) {
  return <StatusChip tone={level === "low" ? "warning" : level === "high" ? "success" : "info"}><span className="kui-confidence-mark" aria-hidden="true" />{label}</StatusChip>
}

export function DataBasisSummary({ evidence, locale, onOpen }: { evidence: DecisionEvidenceViewModel; locale: ProductLocale; onOpen: () => void }) {
  const c = dailyCopy(locale)
  return <button type="button" className="kui-data-basis-summary" onClick={onOpen}>
    <span><small>{c.dataBasis}</small><strong>{c.usedSignalCount(evidence.usedSignals)}</strong></span>
    {evidence.recommendationId && <ConfidenceBand level={evidence.confidence} label={`${c.recommendationConfidence}: ${evidence.confidenceLabel}`} />}
    <CaretRight aria-hidden="true" />
  </button>
}

export function RecommendationEvidenceSummary({ evidence, locale, onRepair }: {
  evidence: DecisionEvidenceViewModel
  locale: ProductLocale
  onRepair?: (action: HealthSignalState["repairAction"]) => void
}) {
  const c = dailyCopy(locale)
  const confidenceLabel = `${c.recommendationConfidence}: ${evidence.confidenceLabel}`
  return <section
    className="kui-recommendation-evidence"
    aria-label={evidence.recommendationId ? `${evidence.title}. ${confidenceLabel}` : evidence.title}
    data-recommendation-id={evidence.recommendationId ?? undefined}
    data-recommendation-version={evidence.recommendationVersion}
  >
    <header className="kui-evidence-intro">
      <h3>{evidence.title}</h3>
      <div className="kui-recommendation-confidence">
        {evidence.recommendationId && <span><small>{c.recommendationConfidence}</small><ConfidenceBand level={evidence.confidence} label={evidence.confidenceLabel} /></span>}
        <time>{c.calculated}: {evidence.generatedAt}</time>
      </div>
    </header>
    <section className="kui-evidence-group kui-evidence-used" aria-label={c.usedSignals}>
      <h4>{c.usedSignals}</h4>
      {evidence.evidence.length > 0
        ? <div className="kui-evidence-list">{evidence.evidence.map((row) => <EvidenceRow key={row.key} row={row} />)}</div>
        : <p>{c.usedSignalCount(0)}</p>}
    </section>
    {evidence.unused.length > 0 && <section className="kui-evidence-group kui-evidence-unused" aria-label={c.unusedSignals}>
      <h4>{c.unusedSignals}</h4>
      <div className="kui-evidence-list">{evidence.unused.map((row) => <EvidenceRow key={row.key} row={row} />)}</div>
    </section>}
    {evidence.missing.length > 0 && <section className="kui-evidence-group kui-evidence-missing" aria-label={c.missingSignals}>
      <h4>{c.missingSignals}</h4>
      {evidence.missing.map((row) => <MissingSignalRow key={row.key} row={row} onRepair={onRepair && row.repairAction ? () => onRepair(row.repairAction) : undefined} />)}
    </section>}
  </section>
}

export function EvidenceSheet({ open, evidence, readiness, locale, onClose, onRepair }: {
  open: boolean
  evidence: DecisionEvidenceViewModel
  readiness?: ReadinessSummaryViewModel
  locale: ProductLocale
  onClose: () => void
  onRepair?: (action: HealthSignalState["repairAction"]) => void
}) {
  const c = dailyCopy(locale)
  return <AppSheet open={open} title={c.dataBasis} closeLabel={c.close} onClose={onClose} description={evidence.reason} className="kui-evidence-sheet">
    <RecommendationEvidenceSummary evidence={evidence} locale={locale} onRepair={onRepair} />
    {readiness && evidence.category !== "nutrition" && evidence.category !== "routine" && <section className="kui-evidence-readiness" aria-label={readiness.accessibleSummary}><ReadinessStatus view={readiness} label={c.readiness} /><ReadinessBand view={readiness} /></section>}
  </AppSheet>
}

export function EvidenceRow({ row }: { row: EvidenceRowViewModel }) {
  return <div className={`kui-evidence-row evidence-${row.status}`}><span><small>{row.label}</small><strong>{row.value}</strong>{row.detail && <em>{row.detail}</em>}</span></div>
}

export function MissingSignalRow({ row, onRepair }: { row: EvidenceRowViewModel; onRepair?: () => void }) {
  return <div className="kui-missing-signal-row"><WarningCircle aria-hidden="true" /><span><strong>{row.label}</strong><small>{row.value}</small></span>{onRepair && <IconButton label={`${row.label}: ${row.value}`} onClick={onRepair}><CaretRight /></IconButton>}</div>
}

export function PreparedByKryvio({ items, locale, onOpen }: { items: PreparedActivityViewModel[]; locale: ProductLocale; onOpen?: (item: PreparedActivityViewModel) => void }) {
  if (!items.length) return null
  const c = dailyCopy(locale)
  return <section className="kui-prepared" aria-labelledby="kui-prepared-title">
    <header><h2 id="kui-prepared-title">{c.preparedTitle}</h2></header>
    <div>{items.map((item) => <PreparedActivityRow key={item.id} item={item} locale={locale} onOpen={onOpen && item.route ? () => onOpen(item) : undefined} />)}</div>
  </section>
}

export function PreparedActivityRow({ item, locale, onOpen }: { item: PreparedActivityViewModel; locale: ProductLocale; onOpen?: () => void }) {
  const content = <><Check weight="bold" aria-hidden="true" /><span><strong>{item.title}</strong><small>{item.detail} · {formatTime(item.occurredAt, locale)}</small></span>{onOpen && <CaretRight aria-hidden="true" />}</>
  return onOpen ? <button type="button" className="kui-prepared-row" onClick={onOpen}>{content}</button> : <div className="kui-prepared-row">{content}</div>
}

export function PlanUpdatedNotice({ visible, locale, body, onOpen }: { visible: boolean; locale: ProductLocale; body?: string; onOpen?: () => void }) {
  if (!visible) return null
  const c = dailyCopy(locale)
  const message = body ?? c.planUpdatedBody
  const content = <><span aria-hidden="true" /><div><strong>{c.planUpdated}</strong><p>{body ?? c.planUpdatedBody}</p></div>{onOpen && <CaretRight aria-hidden="true" />}</>
  return <>
    <span className="kui-sr-only" role="status" aria-live="polite">{c.planUpdated}. {message}</span>
    {onOpen ? <button type="button" className="kui-plan-updated" onClick={onOpen}>{content}</button> : <div className="kui-plan-updated">{content}</div>}
  </>
}

export function RecoveryHero({ view, onPrimary, onWhy }: { view: DailyIntelligenceViewModel; onPrimary: () => void; onWhy: () => void }) {
  const c = dailyCopy(view.locale)
  const hero = view.recoveryHero
  return <section className={`kui-recovery-meaning-hero${view.adaptiveExperience ? " is-adaptive" : ""}`} aria-label={`${c.readiness}. ${view.readiness.meaning}. ${hero.recommendationTitle}`}>
    <div className="kui-recovery-meaning-copy"><p>{c.readiness}</p><h1>{view.readiness.meaning}</h1></div>
    <RecoveryReadinessMeter view={view.readiness} />
    <div className="kui-recovery-recommendation"><strong>{hero.recommendationTitle}</strong><span>{hero.recommendationReason}</span></div>
    <div className="kui-recovery-meaning-actions">{hero.actionLabel && <PrimaryButton onClick={onPrimary}>{hero.actionLabel}<CaretRight /></PrimaryButton>}<TertiaryButton onClick={onWhy}><Info />{c.whyToday}</TertiaryButton></div>
  </section>
}

export function RecoveryDriverList({ rows, locale, onRepair }: { rows: EvidenceRowViewModel[]; locale: ProductLocale; onRepair?: (action: HealthSignalState["repairAction"]) => void }) {
  const c = dailyCopy(locale)
  const visible = rows.slice(0, 4)
  if (!visible.length) return null
  return <section className="kui-recovery-drivers"><header><h2>{c.mainDrivers}</h2></header><div>{visible.map((row) => <RecoveryDriverRow key={row.key} row={row} onRepair={onRepair && row.repairAction ? () => onRepair(row.repairAction) : undefined} />)}</div></section>
}

export function RecoveryDriverRow({ row, onRepair }: { row: EvidenceRowViewModel; onRepair?: () => void }) {
  return <div className={`kui-recovery-driver-row driver-${row.status}`}>
    <span className="kui-recovery-driver-icon"><KryvioGlyph name={recoveryDriverGlyph(row.key)} size={21} /></span>
    <span><small>{row.label}</small><strong>{row.value}</strong>{row.detail && <em>{row.detail}</em>}</span>
    {onRepair && <IconButton label={`${row.label}: ${row.value}`} onClick={onRepair}><CaretRight /></IconButton>}
  </div>
}

export function RecoveryEvidenceSheet({ open, view, onClose, onRepair }: {
  open: boolean
  view: DailyIntelligenceViewModel
  onClose: () => void
  onRepair?: (action: HealthSignalState["repairAction"]) => void
}) {
  const c = dailyCopy(view.locale)
  return <AppSheet open={open} title={c.whyToday} closeLabel={c.close} onClose={onClose} description={view.recoveryHero.recommendationReason} className="kui-evidence-sheet kui-recovery-evidence-sheet">
    {view.recoveryHero.usesDailyDecision
      ? <RecommendationEvidenceSummary evidence={view.evidence} locale={view.locale} onRepair={onRepair} />
      : <header className="kui-evidence-intro"><h3>{view.readiness.meaning}</h3><div><time>{c.calculated}: {formatTime(view.lastUpdatedAt, view.locale)}</time></div></header>}
    <section className="kui-evidence-readiness" aria-label={view.readiness.accessibleSummary}><ReadinessStatus view={view.readiness} label={c.readiness} /><ReadinessBand view={view.readiness} /></section>
    <RecoveryDriverList rows={view.recoveryDrivers} locale={view.locale} onRepair={onRepair} />
  </AppSheet>
}

export function CompactTrendSummary({ locale, detail, onOpen }: { locale: ProductLocale; detail?: string; onOpen: () => void }) {
  const c = dailyCopy(locale)
  return <section className="kui-compact-trends"><div><small>{c.trends}</small><strong>{detail ?? c.noTrends}</strong></div><SecondaryButton onClick={onOpen}>{c.openTrends}<CaretRight /></SecondaryButton></section>
}

export function DayCompletionSummary({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <section className="kui-day-completion"><div><strong>{title}</strong><p>{detail}</p></div>{action}</section>
}

function planGlyph(id: DailyPlanRowViewModel["id"]): KryvioGlyphName {
  if (id === "nutrition") return "nutrition"
  if (id === "training") return "training"
  if (id === "supplements") return "supplement"
  return "recovery"
}

function signalGlyph(key: SignalViewModel["key"]): KryvioGlyphName {
  if (key === "sleep") return "sleep"
  if (key === "hrv") return "hrv"
  if (key === "restingHeartRate") return "heartRate"
  if (key === "steps") return "steps"
  if (key === "activeEnergy") return "calories"
  if (key === "weight") return "weight"
  return "training"
}

function recoveryDriverGlyph(key: string): KryvioGlyphName {
  if (key === "sleep") return "sleep"
  if (key === "hrv") return "hrv"
  if (key === "restingHeartRate") return "heartRate"
  if (key === "workouts" || key === "trainingLoad") return "training"
  return "recovery"
}
