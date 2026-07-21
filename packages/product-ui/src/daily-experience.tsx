"use client"

import { CaretRight, Check, Info, WarningCircle } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { formatTime, type HealthSignalState, type ProductLocale } from "@kryvio/core"
import { dailyCopy } from "./daily-copy"
import type {
  BriefingPreparationStepViewModel,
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
import { IconButton, PrimaryButton, SecondaryButton, StatusChip } from "./foundation"
import { KryvioGlyph, type KryvioGlyphName } from "./icons"
import {
  ReadinessBand,
  ReadinessCompact,
  ReadinessHero as ReadinessHeroMeter,
  ReadinessMeter,
  ReadinessStatus,
} from "./readiness-meter-view"

export function TimeAwareGreeting({ greeting, dayKey, actionLabel, onAction }: { greeting: string; dayKey?: string; actionLabel?: string; onAction?: () => void }) {
  return <header className="kui-time-aware-greeting"><h1>{greeting}</h1>{onAction && actionLabel && <button type="button" onClick={onAction}>{actionLabel}</button>}{dayKey && <time dateTime={dayKey}>{dayKey}</time>}</header>
}

export function MorningBriefing({ open, view, onSkip, onContinue, onWhy, onQuestion }: {
  open: boolean
  view: DailyIntelligenceViewModel
  onSkip: () => void
  onContinue: () => void
  onWhy?: () => void
  onQuestion?: () => void
}) {
  const c = dailyCopy(view.locale)
  return <FullscreenFlow
    open={open}
    title={c.briefingTitle}
    closeLabel={c.skip}
    onClose={onSkip}
    action={<button type="button" className="kui-briefing-skip" onClick={onSkip}>{c.skip}</button>}
    className="kui-morning-briefing"
  >
    <div className="kui-morning-briefing-inner">
      <TimeAwareGreeting greeting={view.greeting} />
      {view.preparationSteps.length > 0 && <div className="kui-briefing-preparation" role="status" aria-label={c.briefingBody}>
        {view.preparationSteps.map((step) => <BriefingPreparationStep key={step.id} step={step} />)}
      </div>}
      <ReadinessMeter view={view.readiness} variant="briefing" reveal />
      {view.briefingQuestion && onQuestion && <section className="kui-briefing-question">
        <div><strong>{view.briefingQuestion.title}</strong><p>{view.briefingQuestion.body}</p></div>
        <SecondaryButton onClick={onQuestion}>{c.answerQuestion}</SecondaryButton>
      </section>}
      <section className="kui-briefing-result">
        <p>{c.briefingReady}</p>
        <h2>{view.decision.title}</h2>
        <span>{view.decision.reason}</span>
        <div className="kui-briefing-result-actions">
          <PrimaryButton onClick={onContinue}>{view.decision.actionLabel}<CaretRight /></PrimaryButton>
          {onWhy && view.decision.recommendationId && <SecondaryButton onClick={onWhy}>{c.why}</SecondaryButton>}
        </div>
      </section>
    </div>
  </FullscreenFlow>
}

export function BriefingPreparationStep({ step }: { step: BriefingPreparationStepViewModel }) {
  return <span className="kui-briefing-preparation-step"><Check weight="bold" aria-hidden="true" />{step.label}</span>
}

export function DailyDecisionHero({ decision, locale, adaptive = false, onPrimary, onWhy }: {
  decision: DailyDecisionViewModel
  locale: ProductLocale
  adaptive?: boolean
  onPrimary: () => void
  onWhy?: () => void
}) {
  const c = dailyCopy(locale)
  return <section className={`kui-daily-decision${adaptive ? " is-adaptive" : ""}`} aria-label={`${c.todayImportant}. ${decision.title}. ${decision.reason}`}>
    <div className="kui-daily-decision-copy">
      <p>{c.todayImportant}{adaptive && <span aria-hidden="true" />}</p>
      <h2>{decision.title}</h2>
      <strong>{decision.reason}</strong>
      {decision.generatedAt && <time dateTime={decision.generatedAt}>{formatTime(decision.generatedAt, locale)}</time>}
    </div>
    <div className="kui-daily-decision-actions">
      <PrimaryButton onClick={onPrimary}>{decision.actionLabel}<CaretRight /></PrimaryButton>
      {onWhy && decision.recommendationId && <SecondaryButton onClick={onWhy}><Info />{c.why}</SecondaryButton>}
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

export function DailyPlanGroup({ rows, locale, onOpen }: { rows: DailyPlanRowViewModel[]; locale: ProductLocale; onOpen: (row: DailyPlanRowViewModel) => void }) {
  const c = dailyCopy(locale)
  return <section className="kui-daily-plan" aria-labelledby="kui-daily-plan-title">
    <header><h2 id="kui-daily-plan-title">{c.dailyPlan}</h2></header>
    <div>{rows.map((row) => <DailyPlanRow key={row.id} row={row} onOpen={() => onOpen(row)} />)}</div>
  </section>
}

export function DailyPlanRow({ row, onOpen }: { row: DailyPlanRowViewModel; onOpen: () => void }) {
  return <button type="button" className={`kui-daily-plan-row tone-${row.tone}`} onClick={onOpen}>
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
    <ConfidenceBand level={evidence.confidence} label={evidence.confidenceLabel} />
    <CaretRight aria-hidden="true" />
  </button>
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
    <header className="kui-evidence-intro"><h3>{evidence.title}</h3><div><ConfidenceBand level={evidence.confidence} label={`${c.confidence}: ${evidence.confidenceLabel}`} /><time>{c.calculated}: {evidence.generatedAt}</time></div></header>
    {readiness && <section className="kui-evidence-readiness" aria-label={readiness.accessibleSummary}><ReadinessStatus view={readiness} label={c.readiness} /><ReadinessBand view={readiness} /></section>}
    <dl className="kui-evidence-coverage">
      <div><dt>{c.currentData}</dt><dd>{evidence.availableSignals}</dd></div>
      <div><dt>{c.usedSignals}</dt><dd>{evidence.usedSignals}</dd></div>
      <div><dt>{c.permissions}</dt><dd>{evidence.permissionAttention}</dd></div>
    </dl>
    <div className="kui-evidence-list">{evidence.evidence.map((row) => <EvidenceRow key={row.key} row={row} />)}</div>
    <section className="kui-evidence-missing"><h3>{c.missingSignals}</h3>{evidence.missing.length ? evidence.missing.map((row) => <MissingSignalRow key={row.key} row={row} onRepair={onRepair && row.repairAction ? () => onRepair(row.repairAction) : undefined} />) : <p>{c.noMissingSignals}</p>}</section>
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
  return <section className={`kui-recovery-meaning-hero${view.adaptiveExperience ? " is-adaptive" : ""}`}>
    <div className="kui-recovery-meaning-copy"><p>{c.readiness}</p><h1>{view.readiness.meaning}</h1><strong>{view.decision.title}</strong><span>{view.decision.reason}</span></div>
    <ReadinessHeroMeter view={view.readiness} />
    <div className="kui-recovery-meaning-actions"><PrimaryButton onClick={onPrimary}>{view.decision.actionLabel}<CaretRight /></PrimaryButton>{view.decision.recommendationId && <SecondaryButton onClick={onWhy}><Info />{c.why}</SecondaryButton>}</div>
  </section>
}

export function RecoveryDriverList({ rows, locale, onRepair }: { rows: EvidenceRowViewModel[]; locale: ProductLocale; onRepair?: (action: HealthSignalState["repairAction"]) => void }) {
  const c = dailyCopy(locale)
  const visible = rows.slice(0, 4)
  if (!visible.length) return null
  return <section className="kui-recovery-drivers"><header><h2>{c.importantSignals}</h2></header><div>{visible.map((row) => row.status === "missing" ? <MissingSignalRow key={row.key} row={row} onRepair={onRepair && row.repairAction ? () => onRepair(row.repairAction) : undefined} /> : <EvidenceRow key={row.key} row={row} />)}</div></section>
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
