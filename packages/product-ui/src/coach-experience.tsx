"use client"

import { ArrowRight, CaretDown, SpinnerGap } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import type { ProductLocale } from "@kryvio/core"
import { coachCopy } from "./coach-copy"
import type { DailyPlanRowViewModel } from "./daily-intelligence"
import { RecommendationEvidenceSummary } from "./daily-experience"
import type { CoachExperienceViewModel } from "./coach-view"
import { ReadinessCompact } from "./readiness-meter-view"
import { formatCoachActionValue } from "./coach-action"

export function CoachHomeSummary({ locale, view, onDecision, onReadiness, onTask }: {
  locale: ProductLocale
  view: CoachExperienceViewModel
  onDecision: () => void
  onReadiness?: () => void
  onTask?: (task: DailyPlanRowViewModel) => void
}) {
  const c = coachCopy(locale)
  const openTask = view.openTask
  return <section className="kui-coach-home-summary">
    <button type="button" className="kui-coach-decision" onClick={onDecision} aria-label={`${c.currentDecision}. ${view.decision.title}. ${view.decision.reason}`}>
      <span>
        <small>{c.currentDecision}</small>
        <strong>{view.decision.title}</strong>
        <p>{view.decision.reason}</p>
      </span>
      <ArrowRight aria-hidden="true" />
    </button>
    <ReadinessCompact view={view.readiness} label={c.readiness} detailsLabel={c.readinessDetails} onDetails={onReadiness} />
    {openTask && onTask && <button type="button" className="kui-coach-open-task" onClick={() => onTask(openTask)}>
      <span>
        <small>{c.openTask}</small>
        <strong>{openTask.label}</strong>
        <p>{openTask.status}{openTask.detail ? ` · ${openTask.detail}` : ""}</p>
      </span>
      <ArrowRight aria-hidden="true" />
    </button>}
  </section>
}

export function CoachQuickQuestions({ locale, prompts, busy, onQuestion }: {
  locale: ProductLocale
  prompts: readonly string[]
  busy: boolean
  onQuestion: (prompt: string) => void
}) {
  const c = coachCopy(locale)
  return <section className="kui-coach-quick-questions" aria-labelledby="coach-quick-questions-title">
    <h2 id="coach-quick-questions-title">{c.quickQuestions}</h2>
    <div>{prompts.map((prompt) => <button key={prompt} type="button" disabled={busy} aria-busy={busy || undefined} onClick={() => onQuestion(prompt)}>
      <span>{prompt}</span>
      <ArrowRight aria-hidden="true" />
    </button>)}</div>
  </section>
}

export function CoachStructuredResponse({ locale, answer, view, source, fallbackReason, safetyStop = false, children }: {
  locale: ProductLocale
  answer: string
  view: CoachExperienceViewModel
  source?: "ai" | "fallback"
  fallbackReason?: string
  safetyStop?: boolean
  children?: ReactNode
}) {
  const c = coachCopy(locale)
  const evidence = view.evidence
  return <article className={`kui-coach-response${safetyStop ? " is-safety-stop" : ""}`}>
    <header>
      <small>{c.directAnswer}</small>
      <p>{answer}</p>
    </header>
    <section className="kui-coach-main-reason">
      <small>{c.mainReason}</small>
      <strong>{evidence.reason}</strong>
    </section>
    <details className="kui-coach-evidence">
      <summary>{c.evidence}<CaretDown aria-hidden="true" /></summary>
      <div>
        <RecommendationEvidenceSummary evidence={evidence} locale={locale} />
        <dl className="kui-coach-response-meta">
          {source && <div><dt>{c.source}</dt><dd>{source === "ai" ? c.sourceAi : c.sourceFallback}</dd></div>}
        </dl>
        {fallbackReason && <p className="kui-coach-fallback-note">{c.fallback}</p>}
      </div>
    </details>
    {children && <section className="kui-coach-response-actions"><h3>{c.action}</h3>{children}</section>}
  </article>
}

export function CoachProposalDiff({ locale, payload }: { locale: ProductLocale; payload?: Record<string, string | number | boolean> }) {
  const c = coachCopy(locale)
  if (!payload || payload.before === undefined || payload.after === undefined) return <p className="kui-coach-proposal-note">{c.noChange}</p>
  return <div className="kui-coach-proposal-diff" aria-label={c.change}>
    <div><small>{c.before}</small><strong>{formatCoachActionValue(payload.before, payload.unit, locale)}</strong></div>
    <ArrowRight aria-hidden="true" />
    <div><small>{c.after}</small><strong>{formatCoachActionValue(payload.after, payload.unit, locale)}</strong></div>
  </div>
}

export function CoachProcessingState({ locale }: { locale: ProductLocale }) {
  const c = coachCopy(locale)
  return <div className="kui-coach-processing" role="status" aria-live="polite" aria-busy="true">
    <SpinnerGap className="kui-spin" aria-hidden="true" />
    <span>{c.processing}</span>
  </div>
}
