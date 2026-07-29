"use client"

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react"
import { ArrowRight, CloudSlash, Plus } from "@phosphor-icons/react"
import { formatMetric as formatLocalizedMetric, formatNumber, formatRelativeAge, type AnalyticsPayload, type AnalyticsRange, type DashboardViewModel, type HealthSignalState, type ProductLocale, type TrendMetric, type TrendSeries } from "@kryvio/core"
import { KryvioGlyph, type KryvioGlyphName } from "./icons"
import { prioritizeTodaySignals } from "./signal-priority"
import { AccessibleChartSummary } from "./foundation"

const metricColors: Record<TrendMetric, string> = {
  weight: "var(--color-chart-recovery)",
  expenditure: "var(--color-chart-nutrition)",
  sleep: "var(--color-chart-sleep)",
  hrv: "var(--color-chart-recovery)",
  restingHeartRate: "var(--color-status-error)",
  readiness: "var(--color-status-success)",
  trainingLoad: "var(--color-chart-training)",
}

const copy = {
  de: {
    noData: "Keine Daten",
    partial: "Teilweise Daten",
    repair: "Datenquelle prüfen",
    current: "Aktuell",
    todaySignals: "Wichtige Signale",
    moreSignals: "Weitere Signale",
    coverage: "Abdeckung",
    range: "Zeitraum",
    moreMetrics: "Weitere Metriken",
    metrics: { weight: "Gewicht", expenditure: "Energieverbrauch", sleep: "Schlaf", hrv: "HRV", restingHeartRate: "Ruhepuls", readiness: "Readiness", trainingLoad: "Trainingslast" },
    signals: { sleep: "Schlaf", hrv: "HRV", restingHeartRate: "Ruhepuls", steps: "Schritte", activeEnergy: "Aktive Energie", weight: "Gewicht", workouts: "Workouts" },
    statuses: { current: "Aktuell", stale: "Veraltet", missing: "Keine Daten", permission_required: "Berechtigung fehlt", error: "Fehler" },
  },
  en: {
    noData: "No data",
    partial: "Partial data",
    repair: "Check data source",
    current: "Current",
    todaySignals: "Key signals",
    moreSignals: "More signals",
    coverage: "Coverage",
    range: "Range",
    moreMetrics: "More metrics",
    metrics: { weight: "Weight", expenditure: "Energy expenditure", sleep: "Sleep", hrv: "HRV", restingHeartRate: "Resting heart rate", readiness: "Readiness", trainingLoad: "Training load" },
    signals: { sleep: "Sleep", hrv: "HRV", restingHeartRate: "Resting heart rate", steps: "Steps", activeEnergy: "Active energy", weight: "Weight", workouts: "Workouts" },
    statuses: { current: "Current", stale: "Stale", missing: "No data", permission_required: "Permission required", error: "Error" },
  },
  tr: {
    noData: "Veri yok",
    partial: "Kısmi veri",
    repair: "Veri kaynağını kontrol et",
    current: "Güncel",
    todaySignals: "Önemli sinyaller",
    moreSignals: "Diğer sinyaller",
    coverage: "Kapsam",
    range: "Aralık",
    moreMetrics: "Diğer metrikler",
    metrics: { weight: "Kilo", expenditure: "Enerji harcaması", sleep: "Uyku", hrv: "HRV", restingHeartRate: "Dinlenik nabız", readiness: "Hazır olma", trainingLoad: "Antrenman yükü" },
    signals: { sleep: "Uyku", hrv: "HRV", restingHeartRate: "Dinlenik nabız", steps: "Adımlar", activeEnergy: "Aktif enerji", weight: "Kilo", workouts: "Antrenmanlar" },
    statuses: { current: "Güncel", stale: "Eski", missing: "Veri yok", permission_required: "İzin gerekli", error: "Hata" },
  },
} as const

const dashboardCopy = {
  en: { calories: "Calories", remaining: "remaining", protein: "Protein", fat: "Fat", carbs: "Carbs", manual: "Manual" },
  de: { calories: "Kalorien", remaining: "offen", protein: "Protein", fat: "Fett", carbs: "Kohlenhydrate", manual: "Manuell" },
  tr: { calories: "Kalori", remaining: "kaldı", protein: "Protein", fat: "Yağ", carbs: "Karbonhidrat", manual: "Manuel" },
} as const satisfies Record<ProductLocale, Record<string, string>>

const trendCopy = {
  en: {
    empty: (label: string) => `${label}: No data in the selected range.`,
    unchanged: "unchanged",
    positive: (value: string) => `up ${value}`,
    negative: (value: string) => `down ${value}`,
    summary: (label: string, period: string, start: string, current: string, direction: string) => `${label}, ${period} range. Start ${start}, current ${current}, change ${direction}.`,
  },
  de: {
    empty: (label: string) => `${label}: Keine Daten im ausgewählten Zeitraum.`,
    unchanged: "unverändert",
    positive: (value: string) => `plus ${value}`,
    negative: (value: string) => `minus ${value}`,
    summary: (label: string, period: string, start: string, current: string, direction: string) => `${label}, Zeitraum ${period}. Start ${start}, aktuell ${current}, Veränderung ${direction}.`,
  },
  tr: {
    empty: (label: string) => `${label}: Seçilen dönemde veri yok.`,
    unchanged: "değişmedi",
    positive: (value: string) => `artı ${value}`,
    negative: (value: string) => `eksi ${value}`,
    summary: (label: string, period: string, start: string, current: string, direction: string) => `${label}, ${period} dönemi. Başlangıç ${start}, güncel ${current}, değişim ${direction}.`,
  },
} as const

export function DataCard({ eyebrow, title, value, unit, detail, icon, tone = "neutral", action, children, className = "" }: { eyebrow?: string; title: string; value?: string; unit?: string; detail?: string; icon?: ReactNode; tone?: "neutral" | "cyan" | "coral" | "amber" | "mint" | "violet"; action?: ReactNode; children?: ReactNode; className?: string }) {
  return <article className={`kui-data-card kui-data-${tone} ${className}`.trim()}>
    <header>{icon && <span>{icon}</span>}<div>{eyebrow && <small>{eyebrow}</small>}<strong>{title}</strong></div>{action}</header>
    {value !== undefined && <p className="kui-data-value"><strong>{value}</strong>{unit && <span>{unit}</span>}</p>}
    {detail && <p className="kui-data-detail">{detail}</p>}
    {children}
  </article>
}

export function MetricRing({ value, target, label, unit = "", tone = "cyan", locale = "en", displayValue, children }: { value: number; target: number; label: string; unit?: string; tone?: "cyan" | "coral" | "amber" | "mint"; locale?: ProductLocale; displayValue?: string; children?: ReactNode }) {
  const progress = target > 0 ? Math.max(0, Math.min(1, value / target)) : 0
  const formatted = formatNumber(value, locale, { maximumFractionDigits: 0 })
  const visibleValue = displayValue ?? formatted
  return <div className={`kui-metric-ring kui-ring-${tone}`} style={{ "--kui-ring-progress": `${progress * 360}deg` } as CSSProperties} role="img" aria-label={`${label}: ${visibleValue}${unit ? ` ${unit}` : ""}`}>
    <div><small>{label}</small><strong>{visibleValue}</strong><span>{unit}</span>{children}</div>
  </div>
}

export function MacroBar({ label, value, target, unit = "g", tone, locale = "en", icon }: { label: string; value: number; target: number; unit?: string; tone: "protein" | "fat" | "carbs"; locale?: ProductLocale; icon?: ReactNode }) {
  const progress = target > 0 ? Math.max(0, Math.min(1, value / target)) : 0
  return <div className={`kui-macro-bar kui-macro-${tone}`}>
    <div>{icon}<span>{label}</span><strong>{formatNumber(value, locale, { maximumFractionDigits: 0 })} <small>/ {formatNumber(target, locale, { maximumFractionDigits: 0 })} {unit}</small></strong></div>
    <i aria-hidden="true"><b style={{ width: `${progress * 100}%` }} /></i>
  </div>
}

export function TrendChart({ series, color, height = 112, label, locale = "en", summary }: { series: TrendSeries; color?: string; height?: number; label?: string; locale?: ProductLocale; summary?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const summaryId = useId()
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const draw = () => drawTrend(canvas, series, resolveCssColor(canvas, color ?? metricColors[series.metric]), height)
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [color, height, series])
  const accessibleSummary = summary ?? trendSummary(series, label ?? series.metric, locale)
  return <div className="kui-trend-chart-wrap"><canvas ref={ref} className="kui-trend-chart" style={{ height }} role="img" aria-label={label ?? series.metric} aria-describedby={summaryId} /><AccessibleChartSummary id={summaryId}>{accessibleSummary}</AccessibleChartSummary></div>
}

export function AnalyticsHub({ locale, analytics, loading = false, readinessDisplay, ranges = ["7d", "30d", "90d"], onRange }: { locale: ProductLocale; analytics: AnalyticsPayload; loading?: boolean; readinessDisplay?: string; ranges?: readonly AnalyticsRange[]; onRange: (range: AnalyticsPayload["range"]) => void }) {
  const c = copy[locale]
  const metricOrder: TrendMetric[] = ["readiness", "weight", "sleep", "hrv", "restingHeartRate", "trainingLoad", "expenditure"]
  const metrics = metricOrder.filter((metric) => Boolean(analytics.series[metric]))
  const featuredMetric = metrics.find((metric) => analytics.series[metric].status !== "empty") ?? metrics[0]
  const secondaryMetrics = metrics.filter((metric) => metric !== featuredMetric)
  const renderMetric = (metric: TrendMetric, className = "") => {
    const series = analytics.series[metric]
    const value = metric === "readiness" && readinessDisplay ? { value: readinessDisplay, unit: "" } : formatTrendMetric(series, locale)
    const detail = series.status === "empty" ? c.noData : series.status === "partial" ? c.partial : `${c.coverage} ${formatNumber(series.coverage * 100, locale, { maximumFractionDigits: 0 })}%`
    return <DataCard key={metric} eyebrow={c.current} title={c.metrics[metric]} value={value.value} unit={value.unit} detail={detail} tone={metricTone(metric)} className={className}>
      {series.status === "empty" ? <EmptyData locale={locale} /> : <TrendChart series={series} color={metricColors[metric]} label={c.metrics[metric]} locale={locale} height={className ? 148 : 96} />}
    </DataCard>
  }
  return <section className="kui-analytics-hub">
    <div className="kui-range-control" aria-label={c.range}>{ranges.map((range) => <button type="button" className={analytics.range === range ? "active" : ""} aria-pressed={analytics.range === range} disabled={loading} key={range} onClick={() => onRange(range)}>{range.replace("d", "")}</button>)}</div>
    {featuredMetric && <div className="kui-analytics-featured">{renderMetric(featuredMetric, "kui-trend-featured")}</div>}
    {secondaryMetrics.length > 0 && <details className="kui-analytics-details"><summary>{c.moreMetrics}<span>{secondaryMetrics.length}</span></summary><div className="kui-trend-grid">{secondaryMetrics.map((metric) => renderMetric(metric))}</div></details>}
  </section>
}

export function HealthSignalGrid({ locale, signals, onRepair }: { locale: ProductLocale; signals: HealthSignalState[]; onRepair?: (signal: HealthSignalState) => void }) {
  return <div className="kui-health-grid">{signals.map((signal) => <HealthSignalRow key={signal.key} locale={locale} signal={signal} onRepair={onRepair} />)}</div>
}

export function TodaySignalSummary({ locale, signals, onRepair }: { locale: ProductLocale; signals: HealthSignalState[]; onRepair?: (signal: HealthSignalState) => void }) {
  const c = copy[locale]
  const prioritized = prioritizeTodaySignals(signals)
  return <section className="kui-today-signals">
    <p className="kui-section-kicker">{c.todaySignals}</p>
    <div className="kui-today-signal-primary">{prioritized.primary.map((signal) => <HealthSignalRow key={signal.key} locale={locale} signal={signal} onRepair={onRepair} compact />)}</div>
    {prioritized.secondary.length > 0 && <details><summary>{c.moreSignals}<span>{prioritized.secondary.length}</span></summary><div className="kui-today-signal-secondary">{prioritized.secondary.map((signal) => <HealthSignalRow key={signal.key} locale={locale} signal={signal} onRepair={onRepair} compact />)}</div></details>}
  </section>
}

export function formatHealthSignalSource(source: string | null, locale: ProductLocale) {
  if (!source) return ""
  const normalized = source.trim().toLowerCase()
  if (normalized.includes("garmin")) return "Garmin"
  if (normalized.includes("samsung")) return "Samsung Health"
  if (normalized === "health_connect" || normalized === "health connect") return "Health Connect"
  if (normalized === "healthkit" || normalized === "apple_health") return "Apple Health"
  if (normalized === "kryvio") return "Kryvio"
  if (normalized === "manual") return dashboardCopy[locale].manual
  return source.replaceAll("_", " ")
}

export function formatHealthSignalAge(signal: HealthSignalState, locale: ProductLocale) {
  if (signal.status !== "stale" || signal.ageHours === null || signal.ageHours < 1) return ""
  return formatRelativeAge(signal.ageHours, locale)
}

export function DashboardMetrics({ locale, dashboard }: { locale: ProductLocale; dashboard: DashboardViewModel }) {
  const labels = dashboardCopy[locale]
  return <section className="kui-dashboard-metrics">
    <DataCard title={labels.calories} tone="cyan" className="kui-fuel-card">
      <MetricRing locale={locale} value={dashboard.calories.consumed} target={dashboard.calories.target} label={labels.calories} unit="kcal"><small>{formatNumber(Math.max(0, dashboard.calories.remaining), locale, { maximumFractionDigits: 0 })} {labels.remaining}</small></MetricRing>
      <div className="kui-macro-stack">
        <MacroBar locale={locale} label={labels.protein} value={dashboard.macros.protein.consumed} target={dashboard.macros.protein.target} tone="protein" icon={<KryvioGlyph name="protein" size={18} />} />
        <MacroBar locale={locale} label={labels.fat} value={dashboard.macros.fat.consumed} target={dashboard.macros.fat.target} tone="fat" icon={<KryvioGlyph name="fat" size={18} />} />
        <MacroBar locale={locale} label={labels.carbs} value={dashboard.macros.carbs.consumed} target={dashboard.macros.carbs.target} tone="carbs" icon={<KryvioGlyph name="carbs" size={18} />} />
      </div>
    </DataCard>
  </section>
}

export function EmptyData({ locale, onAction }: { locale: ProductLocale; onAction?: () => void }) {
  const c = copy[locale]
  return <div className="kui-empty-data"><CloudSlash /><span><strong>{c.noData}</strong><small>{c.repair}</small></span>{onAction && <button type="button" onClick={onAction}><Plus /></button>}</div>
}

function HealthSignalRow({ locale, signal, onRepair, compact = false }: { locale: ProductLocale; signal: HealthSignalState; onRepair?: (signal: HealthSignalState) => void; compact?: boolean }) {
  const c = copy[locale]
  const value = signal.value === null ? c.noData : formatSignal(signal, locale)
  const repairable = signal.repairAction !== null && onRepair
  return <article className={`kui-health-signal kui-signal-${signal.status}${compact ? " kui-health-signal-compact" : ""}`}>
    <KryvioGlyph name={signalGlyph(signal.key)} size={compact ? 21 : 24} />
    <span><small>{c.signals[signal.key]}</small><strong>{value}</strong><em>{[c.statuses[signal.status], formatHealthSignalAge(signal, locale), formatHealthSignalSource(signal.source, locale)].filter(Boolean).join(" · ")}</em></span>
    {repairable && <button type="button" onClick={() => onRepair(signal)} aria-label={`${c.repair}: ${c.signals[signal.key]}`}><ArrowRight /></button>}
  </article>
}

function signalGlyph(key: HealthSignalState["key"]): KryvioGlyphName {
  if (key === "sleep") return "sleep"
  if (key === "hrv") return "hrv"
  if (key === "restingHeartRate") return "heartRate"
  if (key === "steps") return "steps"
  if (key === "weight") return "weight"
  if (key === "activeEnergy") return "calories"
  if (key === "workouts") return "training"
  return "recovery"
}

function metricTone(metric: TrendMetric): "cyan" | "coral" | "amber" | "mint" | "violet" {
  if (metric === "sleep") return "violet"
  if (metric === "restingHeartRate") return "coral"
  if (metric === "expenditure" || metric === "trainingLoad") return "amber"
  if (metric === "readiness") return "mint"
  return "cyan"
}

function formatTrendMetric(series: TrendSeries, locale: ProductLocale) {
  if (series.current === null) return { value: "—", unit: "" }
  if (series.metric === "sleep") return { value: formatNumber(series.current / 60, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), unit: "h" }
  return { value: formatNumber(series.current, locale), unit: series.unit === "score" || series.unit === "load" ? "" : series.unit }
}

function formatSignal(signal: HealthSignalState, locale: ProductLocale) {
  if (signal.value === null) return "—"
  if (signal.key === "sleep") return formatLocalizedMetric(signal.value / 60, "h", locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  if (signal.key === "steps") return formatLocalizedMetric(signal.value, "steps", locale, { maximumFractionDigits: 0 })
  if (signal.unit === "sessions") return formatNumber(signal.value, locale, { maximumFractionDigits: 0 })
  return formatLocalizedMetric(signal.value, signal.unit, locale)
}

function resolveCssColor(element: HTMLElement, color: string) {
  const match = color.match(/^var\((--[^)]+)\)$/)
  return match ? getComputedStyle(element).getPropertyValue(match[1]).trim() || "#66d9e8" : color
}

function trendSummary(series: TrendSeries, label: string, locale: ProductLocale) {
  const values = series.points.map((point) => point.value).filter((value): value is number => value !== null)
  const labels = trendCopy[locale]
  if (!values.length) return labels.empty(label)
  const start = values[0]
  const current = values[values.length - 1]
  const change = current - start
  const startText = formatNumber(start, locale, { maximumFractionDigits: 1 })
  const currentText = formatNumber(current, locale, { maximumFractionDigits: 1 })
  const changeText = formatNumber(Math.abs(change), locale, { maximumFractionDigits: 1 })
  const period = series.points.length > 1 ? `${series.points[0].dateKey}–${series.points[series.points.length - 1].dateKey}` : series.points[0]?.dateKey ?? ""
  const direction = change === 0
    ? labels.unchanged
    : change > 0
      ? labels.positive(changeText)
      : labels.negative(changeText)
  return labels.summary(label, period, startText, currentText, direction)
}

function drawTrend(canvas: HTMLCanvasElement, series: TrendSeries, color: string, height: number) {
  const width = Math.max(120, canvas.clientWidth || 280)
  const ratio = Math.max(1, window.devicePixelRatio || 1)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const context = canvas.getContext("2d")
  if (!context) return
  context.scale(ratio, ratio)
  context.clearRect(0, 0, width, height)
  const values = series.points.map((point) => point.value).filter((value): value is number => value !== null)
  if (!values.length) return
  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  const padding = 8
  const spread = Math.max(1, maximum - minimum)
  context.strokeStyle = "rgba(255,255,255,.075)"
  context.lineWidth = 1
  for (const y of [padding, height / 2, height - padding]) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke()
  }
  context.strokeStyle = color
  context.lineWidth = 2
  context.lineJoin = "round"
  context.lineCap = "round"
  let started = false
  series.points.forEach((point, index) => {
    if (point.value === null) { started = false; return }
    const x = series.points.length === 1 ? width / 2 : padding + index * ((width - padding * 2) / (series.points.length - 1))
    const y = height - padding - ((point.value - minimum) / spread) * (height - padding * 2)
    if (!started) { context.beginPath(); context.moveTo(x, y); started = true } else context.lineTo(x, y)
    const next = series.points[index + 1]
    if (!next || next.value === null) { context.stroke(); started = false }
  })
}
