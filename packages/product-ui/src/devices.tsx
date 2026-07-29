"use client"

import type { ReactNode } from "react"
import { AlertTriangle, CheckCircle2, ChevronRight, CloudOff, RefreshCw, ShieldCheck } from "lucide-react"
import { KryvioGlyph, type KryvioGlyphName } from "./icons"
import { ProductStateNotice } from "./foundation"
import type { DeviceSignalKey, DeviceSignalViewModel, DevicesTrustViewModel } from "./devices-view"

export * from "./devices-view"

export function DevicesTrustPanel({ view, onPrimary, onRepair, action }: {
  view: DevicesTrustViewModel
  onPrimary?: () => void
  onRepair?: (action: DeviceSignalViewModel["repairAction"], signal: DeviceSignalKey) => void
  action?: ReactNode
}) {
  const SyncIcon = view.sync.phase === "offline" ? CloudOff : view.sync.phase === "failed" || view.sync.phase === "partial" ? AlertTriangle : view.sync.phase === "complete" ? CheckCircle2 : RefreshCw
  return <section className="kui-devices-trust" aria-label={view.accessibleSummary}>
    <header className="kui-devices-summary">
      <div className="kui-devices-heading"><span aria-hidden="true"><KryvioGlyph name="recovery" size={24} /></span><div><small>{view.connectionLabel}</small><h1>{view.provider}</h1></div></div>
      {view.sync.stateKind
        ? <ProductStateNotice locale={view.locale} context="devices_sync" kind={view.sync.stateKind} onAction={onPrimary} actionBusy={view.sync.busy} />
        : <div className={`kui-device-sync-phase is-${view.sync.phase}`} role="status" aria-live="polite"><SyncIcon className={view.sync.busy ? "kui-spin" : ""} aria-hidden="true" /><span><strong>{view.sync.label}</strong><small>{view.sync.description}</small></span></div>}
      <dl className="kui-device-summary-list">
        <SummaryRow label={view.labels.permissions} value={view.permissionSummary} />
        <SummaryRow label={view.labels.availableData} value={view.availableDataSummary} />
        <SummaryRow label={view.labels.currentData} value={view.currentDataSummary} />
        <SummaryRow label={view.labels.usedByKryvio} value={view.usedByKryvioSummary} />
        {view.needsAttentionSummary && <SummaryRow label={view.labels.needsAttention} value={view.needsAttentionSummary} attention />}
        <SummaryRow label={view.labels.lastSync} value={view.lastSyncSummary} />
      </dl>
      {(onPrimary || action) && <div className="kui-device-primary-actions">{onPrimary && <button type="button" className="kui-primary" disabled={view.sync.busy} aria-busy={view.sync.busy} onClick={onPrimary}><RefreshCw className={view.sync.busy ? "kui-spin" : ""} aria-hidden="true" />{view.sync.busy ? view.sync.label : view.primaryActionLabel}</button>}{action}</div>}
    </header>

    <section className="kui-device-signals" aria-labelledby="kui-device-signals-title">
      <h2 id="kui-device-signals-title">{view.signalsTitle}</h2>
      <div>{view.signals.map((signal) => <DeviceSignalRow key={signal.key} signal={signal} onRepair={onRepair} />)}</div>
    </section>

    <aside className="kui-device-privacy"><ShieldCheck aria-hidden="true" /><div><strong>{view.privacyTitle}</strong><p>{view.privacyBody}</p></div></aside>
  </section>
}

export function DeviceSignalRow({ signal, onRepair }: { signal: DeviceSignalViewModel; onRepair?: (action: DeviceSignalViewModel["repairAction"], signal: DeviceSignalKey) => void }) {
  return <article className={`kui-device-signal is-${signal.status}`} aria-label={signal.accessibleLabel}>
    <span className="kui-device-signal-icon" aria-hidden="true"><KryvioGlyph name={signalIcon(signal.key)} size={22} /></span>
    <div className="kui-device-signal-main"><h3>{signal.label}</h3><strong>{signal.value}</strong><small>{signal.freshness}</small></div>
    <div className="kui-device-signal-trust"><span>{signal.permission}</span><span>{signal.usedLabel}</span>{signal.source && <span>{signal.source}</span>}</div>
    {signal.repairAction && signal.repairLabel && onRepair && <button type="button" onClick={() => onRepair(signal.repairAction, signal.key)} aria-label={`${signal.label}: ${signal.repairLabel}`}>{signal.repairLabel}<ChevronRight aria-hidden="true" /></button>}
  </article>
}

function SummaryRow({ label, value, attention = false }: { label: string; value: string; attention?: boolean }) {
  return <div className={attention ? "is-attention" : ""}><dt>{label}</dt><dd>{value}</dd></div>
}

function signalIcon(key: DeviceSignalKey): KryvioGlyphName {
  if (key === "restingHeartRate") return "heartRate"
  if (key === "activeEnergy") return "calories"
  if (key === "workouts") return "training"
  return key
}
