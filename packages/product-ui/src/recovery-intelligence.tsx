"use client"

import { ArrowRight, Heartbeat, Link } from "@phosphor-icons/react"
import { createReadinessView, formatMetric, formatNumber, type AnalyticsPayload, type HealthSignalState, type ProductLocale, type RecoveryStateV2 } from "@kryvio/core"
import { AnalyticsHub, DataCard, HealthSignalGrid } from "./data-viz"
import { KryvioGlyph } from "./icons"
import type { RecommendationPresentation } from "./recommendations"
import { RecoverySafetyNotice } from "./trust"
import { productCopy } from "./copy"
import { buildReadinessMeterView } from "./readiness-meter"
import { ReadinessHero as ReadinessHeroMeter } from "./readiness-meter-view"

const copy = {
  de: { eyebrow: "Kryvio Recovery Intelligence", title: "Dein Körperzustand, nachvollziehbar.", body: "Kryvio verbindet persönliche Trends mit deinem Check-in. Einzelwerte werden nie als Diagnose interpretiert.", readiness: "Trainingsbereitschaft", confidence: "Einschätzungssicherheit", coverage: "Datenabdeckung", age: "Datenalter", why: "Warum heute", noReasons: "Noch nicht genug verwertbare Signale.", checkin: "30-Sekunden-Check-in", connect: "Health verbinden", manage: "Health verwalten", signals: "Signale", history: "Entwicklung", missing: "Keine Daten", states: { ready: "Sehr gut erholt", balanced: "Solide Basis", recovery: "Heute vorsichtiger belasten", missing: "Noch nicht ausreichend Daten" } },
  en: { eyebrow: "Recovery Intelligence", title: "Your body state, explained.", body: "Kryvio combines personal trends with your check-in. Individual values are never interpreted as a diagnosis.", readiness: "Readiness", confidence: "Confidence", coverage: "Signal coverage", age: "Data age", why: "Why today", noReasons: "Not enough usable signals yet.", checkin: "30-second check-in", connect: "Connect Health", manage: "Manage Health", signals: "Signals", history: "Intelligence", missing: "No data", states: { ready: "Very well recovered", balanced: "Solid base", recovery: "Reduce load today", missing: "Not enough data yet" } },
  tr: { eyebrow: "Recovery Intelligence", title: "Vücut durumun, anlaşılır biçimde.", body: "Kryvio kişisel trendleri check-in verinle birleştirir. Tek ölçümler asla tanı olarak yorumlanmaz.", readiness: "Hazır olma", confidence: "Güven", coverage: "Sinyal kapsamı", age: "Veri yaşı", why: "Neden bugün", noReasons: "Henüz yeterli kullanılabilir sinyal yok.", checkin: "30 saniyelik check-in", connect: "Health'i bağla", manage: "Health'i yönet", signals: "Sinyaller", history: "Eğilimler", missing: "Veri yok", states: { ready: "Çok iyi toparlandın", balanced: "Sağlam temel", recovery: "Bugün yükü azalt", missing: "Henüz yeterli veri yok" } },
} as const

export function RecoveryProductScreen({ locale, recovery, recommendation, signals, analytics, loading = false, onRange, onCheckIn, onConnect, onRecommendation, onRepair, formatReason }: { locale: ProductLocale; recovery: RecoveryStateV2 | null; recommendation?: RecommendationPresentation | null; signals: HealthSignalState[]; analytics: AnalyticsPayload; loading?: boolean; onRange: (range: AnalyticsPayload["range"]) => void; onCheckIn: () => void; onConnect: () => void; onRecommendation?: () => void; onRepair?: (signal: HealthSignalState) => void; formatReason?: (reason: string) => string }) {
  const c = copy[locale]
  const readiness = createReadinessView(recovery)
  const readinessMeter = buildReadinessMeterView({ readiness, locale })
  const sharedCopy = productCopy(locale)
  const recoveryRecommendation = recommendation && recommendation.category !== "nutrition" && recommendation.category !== "routine" ? recommendation : null
  const reasons = recoveryRecommendation?.evidenceLines.length
    ? recoveryRecommendation.evidenceLines
    : (recovery?.reasons.length ? recovery.reasons : [c.noReasons]).slice(0, 5).map((reason) => formatReason?.(reason) ?? reason)
  const meaning = readiness.band === "missing" ? c.states.missing : c.states[readiness.band]
  const needsConnection = signals.length === 0 || signals.every((signal) => !signal.source && signal.status !== "current" && signal.status !== "stale")
  const confidence = recovery ? sharedCopy.confidenceLevels[readiness.confidence.level] : "—"
  const coverage = recovery ? `${formatNumber(readiness.coverage * 100, locale, { maximumFractionDigits: 0 })}%` : "—"
  const age = readiness.dataAgeHours === null ? "—" : formatMetric(Math.round(readiness.dataAgeHours), "h", locale)
  return <section className="kui-recovery-intelligence kui-screen">
    <header className="kui-recovery-hero">
      <p><KryvioGlyph name="recovery" size={22} />{c.eyebrow}</p>
      <h1>{meaning}</h1>
      <span><strong>{recoveryRecommendation?.summary ?? c.title}</strong>{!recoveryRecommendation && ` ${c.body}`}</span>
      <div className="kui-recovery-actions">
        {needsConnection
          ? <><button type="button" className="kui-primary" onClick={onConnect}><Link />{c.connect}</button><button type="button" className="kui-secondary" onClick={onCheckIn}><Heartbeat />{c.checkin}</button></>
          : recoveryRecommendation && onRecommendation
            ? <><button type="button" className="kui-primary" onClick={onRecommendation}><ArrowRight />{recoveryRecommendation.title}</button><button type="button" className="kui-secondary" onClick={onCheckIn}><Heartbeat />{c.checkin}</button></>
            : <><button type="button" className="kui-primary" onClick={onCheckIn}><Heartbeat />{c.checkin}</button><button type="button" className="kui-secondary" onClick={onConnect}><Link />{c.manage}</button></>}
      </div>
    </header>

    <section className="kui-recovery-overview">
      <DataCard title={c.readiness} tone="cyan" className="kui-readiness-card">
        <ReadinessHeroMeter view={readinessMeter} />
        <dl><Metric label={c.confidence} value={confidence} /><Metric label={c.coverage} value={coverage} /><Metric label={c.age} value={age} /></dl>
      </DataCard>
      <DataCard title={c.why} tone="mint" icon={<KryvioGlyph name="hrv" size={22} />}>
        <ul className="kui-recovery-reasons">{reasons.map((reason, index) => <li key={`${index}:${reason}`}>{reason}</li>)}</ul>
        <RecoverySafetyNotice locale={locale} compact />
      </DataCard>
    </section>

    <div className="kui-section-heading"><span>{c.signals}</span><small>{signals.filter((signal) => signal.status === "current").length}/{signals.length}</small></div>
    <HealthSignalGrid locale={locale} signals={signals} onRepair={onRepair} />
    <div className="kui-section-heading"><span>{c.history}</span><ArrowRight /></div>
    <AnalyticsHub locale={locale} analytics={analytics} loading={loading} readinessDisplay={readiness.range ? `${formatNumber(readiness.range.low, locale, { maximumFractionDigits: 0 })}–${formatNumber(readiness.range.high, locale, { maximumFractionDigits: 0 })}` : undefined} onRange={onRange} />
  </section>
}

function Metric({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div> }
