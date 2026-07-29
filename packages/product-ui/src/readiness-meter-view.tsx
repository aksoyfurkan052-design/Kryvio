"use client"

import { CaretRight } from "@phosphor-icons/react"
import type { CSSProperties, ReactNode } from "react"
import { IconButton, StatusChip } from "./foundation"
import type { ReadinessMeterViewModel } from "./readiness-meter"

type ReadinessMeterVariant = "compact" | "hero" | "briefing" | "evidence"
type ReadinessStyle = CSSProperties & Record<`--readiness-${string}`, string>

function meterStyle(view: ReadinessMeterViewModel): ReadinessStyle {
  return {
    "--readiness-range-start": `${view.rangeStartDegrees ?? 0}deg`,
    "--readiness-range-end": `${view.rangeEndDegrees ?? 0}deg`,
    "--readiness-score-angle": `${view.scoreDegrees ?? 0}deg`,
    "--readiness-previous-angle": `${view.previousScoreDegrees ?? 0}deg`,
  }
}

function bandStyle(view: ReadinessMeterViewModel): ReadinessStyle {
  return {
    "--readiness-range-left": `${view.rangeStartPercent ?? 0}%`,
    "--readiness-range-width": `${view.rangeWidthPercent ?? 0}%`,
    "--readiness-score-position": `${view.scorePercent ?? 0}%`,
    "--readiness-previous-position": `${view.previousScorePercent ?? 0}%`,
  }
}

export function ReadinessAccessibleSummary({ view }: { view: ReadinessMeterViewModel }) {
  return <span className="kui-sr-only">{view.accessibleSummary}</span>
}

export function ReadinessArc({ view, variant = "hero", reveal = false, updated = false }: {
  view: ReadinessMeterViewModel
  variant?: ReadinessMeterVariant
  reveal?: boolean
  updated?: boolean
}) {
  const classes = [
    "kui-readiness-arc",
    `is-${variant}`,
    `zone-${view.visualZone}`,
    reveal && !view.isStale && !view.isUnavailable ? "is-revealing" : "",
    updated && !view.isStale && !view.isUnavailable ? "is-updated" : "",
    view.scoreOutsideRange ? "has-outside-score" : "",
  ].filter(Boolean).join(" ")

  return <div className={classes} style={meterStyle(view)} role="img" aria-label={view.accessibleSummary}>
    <div className="kui-readiness-arc-visual" aria-hidden="true">
      <span className="kui-readiness-arc-track" />
      {view.hasRange && <span className="kui-readiness-arc-range" />}
      {view.previousScoreDegrees !== null && <span className="kui-readiness-arc-marker is-previous" />}
      {view.hasExactEstimate && <span className="kui-readiness-arc-marker is-current" />}
      <div className="kui-readiness-arc-center">
        {view.isUnavailable
          ? <><strong>{"\u2014"}</strong><small>{view.value}</small></>
          : <><strong>{view.scoreText ?? view.rangeText}</strong><small>{view.scoreText && view.rangeText ? `${view.rangeLabel} ${view.rangeText}` : view.hasExactEstimate ? view.estimateLabel : view.rangeLabel}</small></>}
      </div>
    </div>
  </div>
}

export function ReadinessBand({ view, showMarkers = true, decorative = false }: { view: ReadinessMeterViewModel; showMarkers?: boolean; decorative?: boolean }) {
  return <div className={`kui-readiness-band zone-${view.visualZone}`} style={bandStyle(view)} role={decorative ? undefined : "img"} aria-label={decorative ? undefined : view.accessibleSummary} aria-hidden={decorative || undefined}>
    <span className="kui-readiness-band-track" aria-hidden="true">
      {view.hasRange && <i />}
      {showMarkers && view.previousScorePercent !== null && <b className="is-previous" />}
      {showMarkers && view.scorePercent !== null && <b className={`is-current${view.scoreOutsideRange ? " is-outside" : ""}`} />}
    </span>
  </div>
}

export function ReadinessStatus({ view, label }: { view: ReadinessMeterViewModel; label?: string }) {
  return <div className="kui-readiness-status">
    {label && <small>{label}</small>}
    <strong>{view.statusLabel}</strong>
    <p>{view.guidance}</p>
  </div>
}

export function ReadinessTrend({ view }: { view: ReadinessMeterViewModel }) {
  if (!view.trendLabel) return null
  return <span className={`kui-readiness-trend trend-${view.trend}`}>{view.trendLabel}</span>
}

export function ReadinessConfidence({ view, label }: { view: ReadinessMeterViewModel; label: string }) {
  return <StatusChip tone={view.confidence === "low" ? "warning" : view.confidence === "high" ? "success" : "info"}>
    {label}: {view.confidenceLabel}
  </StatusChip>
}

export function ReadinessUnavailableState({ view }: { view: ReadinessMeterViewModel }) {
  return <div className="kui-readiness-unavailable" role="status">
    <strong>{view.statusLabel}</strong>
    <span>{view.value}</span>
  </div>
}

export function ReadinessSkeleton({ label }: { label: string }) {
  return <div className="kui-readiness-skeleton" role="status" aria-label={label}>
    <span aria-hidden="true" />
    <div aria-hidden="true"><i /><i /></div>
  </div>
}

export function ReadinessMeter({ view, variant = "hero", reveal = false, updated = false, footer }: {
  view: ReadinessMeterViewModel
  variant?: ReadinessMeterVariant
  reveal?: boolean
  updated?: boolean
  footer?: ReactNode
}) {
  return <div className={`kui-readiness-meter is-${variant}`}>
    <ReadinessArc view={view} variant={variant} reveal={reveal} updated={updated} />
    {footer}
  </div>
}

export function ReadinessCompact({ view, label, detailsLabel, onDetails }: {
  view: ReadinessMeterViewModel
  label: string
  detailsLabel: string
  onDetails?: () => void
}) {
  return <section className="kui-readiness-compact" aria-label={view.accessibleSummary}>
    <ReadinessArc view={view} variant="compact" />
    <ReadinessStatus view={view} label={label} />
    {onDetails && <IconButton label={detailsLabel} onClick={onDetails}><CaretRight /></IconButton>}
  </section>
}

export function ReadinessHero({ view, reveal = false, updated = false }: {
  view: ReadinessMeterViewModel
  reveal?: boolean
  updated?: boolean
}) {
  return <div className="kui-readiness-hero-meter">
    <ReadinessArc view={view} variant="hero" reveal={reveal} updated={updated} />
    <ReadinessTrend view={view} />
  </div>
}

export function RecoveryReadinessMeter({ view }: { view: ReadinessMeterViewModel }) {
  const primaryValue = view.scoreText ?? view.rangeText ?? view.value
  const primaryLabel = view.scoreText ? view.estimateLabel : view.rangeLabel

  return <div className="kui-recovery-readiness-meter" role="img" aria-label={view.accessibleSummary}>
    <div className="kui-recovery-readiness-value">
      <small>{primaryLabel}</small>
      <strong>{primaryValue}</strong>
      {view.scoreText && view.rangeText && <span>{view.rangeLabel} {view.rangeText}</span>}
    </div>
    <ReadinessBand view={view} decorative />
    <ReadinessTrend view={view} />
  </div>
}
