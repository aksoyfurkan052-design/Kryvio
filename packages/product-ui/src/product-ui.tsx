import type { ReactNode } from "react"
import { AlertTriangle, Check, CloudOff, Film, RefreshCw, ShieldCheck, X } from "lucide-react"
import type { CalibrationProgress, ExerciseMedia, SyncStatus } from "@kryvio/core"

export function TitaniumLogo({ compact = false }: { compact?: boolean }) {
  return <span className={`kui-logo ${compact ? "kui-logo-compact" : ""}`} aria-label="Kryvio"><img className="kui-mark" src="/icon-192.png" width={44} height={44} alt="" aria-hidden="true" />{!compact && <span className="kui-wordmark"><strong>Kryvio</strong></span>}</span>
}

export function ScreenTransition({ transitionKey, children, className = "" }: { transitionKey: string; children: ReactNode; className?: string }) {
  return <div key={transitionKey} className={`kui-screen-transition ${className}`.trim()} data-content-key={transitionKey}>{children}</div>
}

const introCopy = {
  de: { line: "Recovery. Training. Fuel.", skip: "Überspringen" },
  en: { line: "Recovery. Training. Fuel.", skip: "Skip" },
  tr: { line: "Toparlanma. Antrenman. Beslenme.", skip: "Atla" },
} as const

export function SignatureIntro({ locale, onDone, staticMode = false }: { locale: "de" | "en" | "tr"; onDone: () => void; staticMode?: boolean }) {
  const copy = introCopy[locale]
  return <div className={`kui-signature-intro ${staticMode ? "kui-signature-intro-static" : ""}`} role="dialog" aria-modal="true" aria-label="Kryvio">
    <button className="kui-intro-skip" type="button" onClick={onDone} aria-label={copy.skip}><X /></button>
    <div className="kui-intro-lockup"><TitaniumLogo compact /><div><strong>Kryvio</strong><span>{copy.line}</span></div></div>
    <div className="kui-intro-progress" aria-hidden="true"><i /></div>
  </div>
}

const mediaCopy = {
  de: { title: "Technikhilfe", pending: "Echter Kryvio Gym-Clip wird vorbereitet", consent: "Nur freigegebenes Originalmaterial", cue: "Technik-Cues" },
  en: { title: "Technique guide", pending: "Real Kryvio gym clip is being prepared", consent: "Approved original footage only", cue: "Technique cues" },
  tr: { title: "Teknik rehberi", pending: "Gerçek Kryvio salon klibi hazırlanıyor", consent: "Yalnızca onaylı özgün çekim", cue: "Teknik ipuçları" },
} as const

export function ExerciseMediaGuide({ media, locale }: { media: ExerciseMedia; locale: "de" | "en" | "tr" }) {
  const copy = mediaCopy[locale]
  const cues = media.cues[locale]
  const ready = media.status === "ready" && Boolean(media.videoUrl)
  return <section className={`kui-exercise-media ${ready ? "kui-exercise-media-ready" : "kui-exercise-media-cues-only"}`}><div className="kui-media-heading"><span><Film />{copy.title}</span><small>{ready ? `${media.durationSeconds}s` : copy.consent}</small></div>{ready && <video controls playsInline preload="metadata" poster={media.posterUrl ?? undefined}><source src={media.videoUrl!} type="video/mp4" /></video>}<div className="kui-media-cues"><small>{copy.cue}</small><ol>{cues.map((cue) => <li key={cue}>{cue}</li>)}</ol></div></section>
}

export function CalibrationRail({ progress, labels }: { progress: CalibrationProgress; labels: { title: string; learning: string; personalized: string; baseline: string; confidence: string; signals?: string } }) {
  return <section className="kui-calibration" aria-label={labels.title}>
    <div className="kui-section-line"><span>{labels.title}</span><strong>{progress.validDays}/28</strong></div>
    <div className="kui-progress"><i style={{ width: `${progress.percent}%` }} /></div>
    <div className="kui-calibration-steps"><span className={progress.validDays > 0 ? "active" : ""}>1 <small>{labels.learning}</small></span><span className={progress.personalized ? "active" : ""}>7 <small>{labels.personalized}</small></span><span className={progress.validDays >= 28 ? "active" : ""}>28 <small>{labels.baseline}</small></span></div>
    <p>{progress.availableSignals.length}/6 {labels.signals ?? "signals"}</p>
  </section>
}

export function SyncCenter({ status, title, labels, onSync, action }: { status: SyncStatus; title: string; labels: { current: string; syncing: string; offline: string; blocked: string; never: string; pending: string; source?: string; permission?: string; syncNow?: string; permissionValues?: Partial<Record<SyncStatus["permission"], string>> }; onSync?: () => void; action?: ReactNode }) {
  const Icon = status.phase === "current" ? Check : status.phase === "offline" ? CloudOff : status.phase === "blocked" || status.phase === "error" ? AlertTriangle : RefreshCw
  const label = status.phase === "current" ? labels.current : status.phase === "syncing" ? labels.syncing : status.phase === "offline" ? labels.offline : status.phase === "blocked" || status.phase === "error" ? labels.blocked : labels.never
  return <section className={`kui-sync kui-sync-${status.phase}`}>
    <div className="kui-sync-title"><span><ShieldCheck />{title}</span><span className="kui-sync-state"><Icon className={status.phase === "syncing" ? "kui-spin" : ""} />{label}</span></div>
    <div className="kui-sync-grid"><Metric label={labels.source ?? "Source"} value={status.source} /><Metric label={labels.permission ?? "Permission"} value={labels.permissionValues?.[status.permission] ?? status.permission.replaceAll("_", " ")} /><Metric label={labels.pending} value={String(status.pendingOperations)} /></div>
    {(onSync || action) && <div className="kui-sync-actions">{onSync && <button type="button" onClick={onSync}><RefreshCw />{labels.syncNow ?? "Sync now"}</button>}{action}</div>}
  </section>
}

function Metric({ label, value }: { label: string; value: string }) {
  return <span><small>{label}</small><strong>{value}</strong></span>
}
