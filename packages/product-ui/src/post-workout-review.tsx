"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Check, ChevronDown, CloudOff, RotateCcw, ShieldCheck } from "lucide-react"
import {
  formatNumber,
  type PostWorkoutFeedback,
  type PostWorkoutReview,
  type ProductLocale,
  type TrainingAdaptationEvent,
  type TrainingAdaptationEventType,
} from "@kryvio/core"
import { PrimaryButton, SecondaryButton, TertiaryButton } from "./foundation"
import { AppModal } from "./overlays"

const copy = {
  de: {
    complete: "Training abgeschlossen", summary: "Session-Zusammenfassung", duration: "Dauer", planned: "Geplante Sätze", completed: "Abgeschlossene Sätze", completion: "Abschluss",
    feedback: "Wie lief die Session?", difficulty: "Belastung", comfortable: "Gut kontrollierbar", challenging: "Fordernd", tooHard: "Zu schwer", technique: "Technik", controlled: "Kontrolliert", uncertain: "Unsicher", compromised: "Nicht sauber", energy: "Energie", low: "Niedrig", normal: "Normal", high: "Hoch", concern: "Eine Bewegung hat sich unangenehm oder unsicher angefühlt.", concernHelp: "Kryvio stellt daraus keine Diagnose und nimmt bei diesem Signal keine automatische Progression vor.",
    review: "Session auswerten", reviewing: "Session wird geprüft", skip: "Später", done: "Fertig", used: "Für diese Auswertung verwendet", missing: "Fehlende Eingaben", confidence: "Sicherheit dieser Auswertung", proposal: "Vorgeschlagene Anpassung", before: "Bisher", after: "Vorschlag", sets: "Sätze", load: "Last", confirm: "Anpassung bestätigen", reject: "Nicht übernehmen", save: "Auswertung speichern", saving: "Wird gespeichert", noChange: "Keine Anpassung vorgeschlagen", noChangeBody: "Die Session wurde ausgewertet. Dein Plan bleibt unverändert.", history: "Anpassungsverlauf", revert: "Rückgängig machen", proposed: "Vorgeschlagen", applied: "Bestätigt", rejected: "Nicht übernommen", recorded: "Gespeichert", reverted: "Rückgängig gemacht", superseded: "Ersetzt", queued: "Für Synchronisierung vorgemerkt", queuedBody: "Die bestätigte Auswertung wird nach der Verbindung mit derselben Request-ID übertragen.", unavailable: "Die Auswertung ist derzeit nicht verfügbar. Dein abgeschlossenes Training bleibt gespeichert.", retry: "Erneut versuchen", reviewOnly: "Keine dauerhafte Änderung ohne deine Bestätigung.", revertTitle: "Anpassung rückgängig machen?", revertBody: "Prüfe die Wiederherstellung. Erst deine Bestätigung ändert die nächste Session.", current: "Aktuell", restored: "Wiederhergestellt", confirmRevert: "Wiederherstellen", keep: "Anpassung behalten", close: "Schließen",
  },
  en: {
    complete: "Workout complete", summary: "Session summary", duration: "Duration", planned: "Planned sets", completed: "Completed sets", completion: "Completion",
    feedback: "How did the session feel?", difficulty: "Effort", comfortable: "Comfortable", challenging: "Challenging", tooHard: "Too hard", technique: "Technique", controlled: "Controlled", uncertain: "Uncertain", compromised: "Compromised", energy: "Energy", low: "Low", normal: "Normal", high: "High", concern: "A movement felt uncomfortable or unsafe.", concernHelp: "Kryvio does not diagnose this and will not progress training automatically when it is selected.",
    review: "Review session", reviewing: "Reviewing session", skip: "Later", done: "Done", used: "Used for this review", missing: "Missing inputs", confidence: "Confidence in this review", proposal: "Suggested adjustment", before: "Before", after: "Proposed", sets: "sets", load: "load", confirm: "Confirm adjustment", reject: "Do not apply", save: "Save review", saving: "Saving", noChange: "No adjustment suggested", noChangeBody: "The session was reviewed. Your plan remains unchanged.", history: "Adjustment history", revert: "Undo", proposed: "Proposed", applied: "Confirmed", rejected: "Not applied", recorded: "Saved", reverted: "Undone", superseded: "Replaced", queued: "Queued for sync", queuedBody: "The confirmed review will be sent with the same request ID after reconnecting.", unavailable: "The review is currently unavailable. Your completed workout remains saved.", retry: "Try again", reviewOnly: "No permanent change is made without your confirmation.", revertTitle: "Undo this adjustment?", revertBody: "Review the restored value. Only your confirmation changes the next session.", current: "Current", restored: "Restored", confirmRevert: "Restore", keep: "Keep adjustment", close: "Close",
  },
  tr: {
    complete: "Antrenman tamamlandı", summary: "Seans özeti", duration: "Süre", planned: "Planlanan set", completed: "Tamamlanan set", completion: "Tamamlama",
    feedback: "Seans nasıl geçti?", difficulty: "Zorluk", comfortable: "Kontrollüydü", challenging: "Zorlayıcıydı", tooHard: "Çok zordu", technique: "Teknik", controlled: "Kontrollü", uncertain: "Belirsiz", compromised: "Bozuldu", energy: "Enerji", low: "Düşük", normal: "Normal", high: "Yüksek", concern: "Bir hareket rahatsız veya güvensiz hissettirdi.", concernHelp: "Kryvio bundan tanı çıkarmaz ve bu işaret varken otomatik ilerleme uygulamaz.",
    review: "Seansı değerlendir", reviewing: "Seans değerlendiriliyor", skip: "Daha sonra", done: "Bitti", used: "Bu değerlendirmede kullanılanlar", missing: "Eksik girdiler", confidence: "Bu değerlendirmeye güven", proposal: "Önerilen uyarlama", before: "Önce", after: "Öneri", sets: "set", load: "yük", confirm: "Uyarlamayı onayla", reject: "Uygulama", save: "Değerlendirmeyi kaydet", saving: "Kaydediliyor", noChange: "Uyarlama önerilmedi", noChangeBody: "Seans değerlendirildi. Planın değişmeden kalır.", history: "Uyarlama geçmişi", revert: "Geri al", proposed: "Önerildi", applied: "Onaylandı", rejected: "Uygulanmadı", recorded: "Kaydedildi", reverted: "Geri alındı", superseded: "Değiştirildi", queued: "Senkronizasyon için sıraya alındı", queuedBody: "Onaylanan değerlendirme yeniden bağlanınca aynı istek kimliğiyle gönderilecek.", unavailable: "Değerlendirme şu anda kullanılamıyor. Tamamlanan antrenmanın kayıtlı kalır.", retry: "Tekrar dene", reviewOnly: "Onayın olmadan kalıcı değişiklik yapılmaz.", revertTitle: "Bu uyarlama geri alınsın mı?", revertBody: "Geri yüklenecek değeri kontrol et. Sonraki seans yalnızca onayından sonra değişir.", current: "Şu an", restored: "Geri yüklenecek", confirmRevert: "Geri yükle", keep: "Uyarlamayı koru", close: "Kapat",
  },
} as const

export type PostWorkoutSummary = { durationSeconds: number; plannedSets: number; completedSets: number }

export function emptyPostWorkoutFeedback(): PostWorkoutFeedback {
  return { difficulty: null, technique: null, movementConcern: false, energy: null }
}

export function PostWorkoutReviewFlow({
  locale,
  summary,
  feedback,
  review,
  reviewVersion,
  history = [],
  busy = false,
  error = false,
  pendingSync = false,
  resolvedEvent = null,
  onFeedback,
  onReview,
  onResolve,
  onSkip,
  onRetry,
  onRevert,
}: {
  locale: ProductLocale
  summary: PostWorkoutSummary
  feedback: PostWorkoutFeedback
  review: PostWorkoutReview | null
  reviewVersion: string | null
  history?: TrainingAdaptationEvent[]
  busy?: boolean
  error?: boolean
  pendingSync?: boolean
  resolvedEvent?: TrainingAdaptationEvent | null
  onFeedback: (feedback: PostWorkoutFeedback) => void
  onReview: () => void
  onResolve: (resolution: "accepted" | "rejected" | "recorded") => void
  onSkip: () => void
  onRetry?: () => void
  onRevert?: (event: TrainingAdaptationEvent) => void
}) {
  const c = copy[locale]
  const [revertCandidate, setRevertCandidate] = useState<TrainingAdaptationEvent | null>(null)
  const revertTriggerRef = useRef<HTMLButtonElement | null>(null)
  const closeRevertDialog = () => setRevertCandidate(null)
  useEffect(() => {
    if (revertCandidate || !revertTriggerRef.current) return
    let restoreFrame = 0
    const stackFrame = window.requestAnimationFrame(() => {
      restoreFrame = window.requestAnimationFrame(() => revertTriggerRef.current?.focus())
    })
    return () => {
      window.cancelAnimationFrame(stackFrame)
      if (restoreFrame) window.cancelAnimationFrame(restoreFrame)
    }
  }, [revertCandidate])
  const completed = review?.summary.completedSets ?? summary.completedSets
  const planned = review?.summary.plannedSets ?? summary.plannedSets
  const completion = planned > 0 ? Math.min(100, Math.round(completed / planned * 100)) : 0
  const durationMinutes = Math.max(0, Math.round((review?.summary.durationSeconds ?? summary.durationSeconds) / 60))
  const revertedParentEventIds = new Set(history.flatMap((event) => event.eventType === "adaptation_reverted" && event.parentEventId ? [event.parentEventId] : []))
  return <div className="kui-post-workout" aria-labelledby="post-workout-title">
    <header className="kui-post-workout-intro"><span aria-hidden="true"><Check /></span><div><p>{c.complete}</p><h2 id="post-workout-title">{c.summary}</h2><small>{c.reviewOnly}</small></div></header>
    <dl className="kui-post-workout-summary">
      <Metric label={c.duration} value={`${formatNumber(durationMinutes, locale)} min`} />
      <Metric label={c.completed} value={`${formatNumber(completed, locale)} / ${formatNumber(planned, locale)}`} />
      <Metric label={c.completion} value={`${formatNumber(completion, locale)}%`} />
    </dl>

    {!review && !resolvedEvent && !pendingSync && <FeedbackFields locale={locale} value={feedback} onChange={onFeedback} disabled={busy} />}

    {error && <div className="kui-post-workout-error" role="alert"><strong>{c.unavailable}</strong>{onRetry && <SecondaryButton onClick={onRetry} disabled={busy}>{c.retry}</SecondaryButton>}</div>}

    {review && !resolvedEvent && <ReviewEvidence locale={locale} review={review} />}
    {review?.proposal && !resolvedEvent && <ProposalDiff locale={locale} review={review} />}
    {review && !review.proposal && !resolvedEvent && <div className="kui-post-workout-no-change"><ShieldCheck aria-hidden="true" /><div><strong>{c.noChange}</strong><p>{c.noChangeBody}</p></div></div>}
    {resolvedEvent && <div className="kui-post-workout-result" role="status"><Check aria-hidden="true" /><div><strong>{statusLabel(resolvedEvent.status, locale)}</strong><p>{c.reviewOnly}</p></div></div>}
    {pendingSync && <div className="kui-post-workout-result" role="status"><CloudOff aria-hidden="true" /><div><strong>{c.queued}</strong><p>{c.queuedBody}</p></div></div>}

    <div className="kui-post-workout-actions">
      {!review && !resolvedEvent && !pendingSync && <PrimaryButton onClick={onReview} loading={busy}>{busy ? c.reviewing : c.review}</PrimaryButton>}
      {review?.proposal && reviewVersion && !resolvedEvent && !pendingSync && <><PrimaryButton onClick={() => onResolve("accepted")} loading={busy}>{c.confirm}</PrimaryButton><SecondaryButton onClick={() => onResolve("rejected")} disabled={busy}>{c.reject}</SecondaryButton></>}
      {review && !review.proposal && reviewVersion && !resolvedEvent && !pendingSync && <PrimaryButton onClick={() => onResolve("recorded")} loading={busy}>{busy ? c.saving : c.save}</PrimaryButton>}
      <TertiaryButton onClick={onSkip} disabled={busy}>{resolvedEvent || pendingSync ? c.done : c.skip}</TertiaryButton>
    </div>

    {history.length > 0 && <details className="kui-post-workout-history"><summary>{c.history}<ChevronDown aria-hidden="true" /></summary><ol>{history.map((event) => <li key={event.id}><div><strong>{eventLabel(event.eventType, locale)}</strong><small>{statusLabel(event.status, locale)}</small></div>{event.status === "applied" && event.reversible && !revertedParentEventIds.has(event.id) && onRevert && <button type="button" onClick={(clickEvent) => { revertTriggerRef.current = clickEvent.currentTarget; setRevertCandidate(event) }} disabled={busy}><RotateCcw aria-hidden="true" />{c.revert}</button>}</li>)}</ol></details>}
    {typeof document !== "undefined" && createPortal(<AppModal
      open={Boolean(revertCandidate)}
      title={c.revertTitle}
      description={c.revertBody}
      closeLabel={c.close}
      kind="confirmation"
      dismissOnBackdrop={false}
      dismissOnEscape={!busy}
      onClose={closeRevertDialog}
      footer={<div className="kui-confirmation-actions"><SecondaryButton onClick={closeRevertDialog} disabled={busy}>{c.keep}</SecondaryButton><PrimaryButton onClick={() => { if (!revertCandidate || !onRevert) return; onRevert(revertCandidate); closeRevertDialog() }} loading={busy}>{c.confirmRevert}</PrimaryButton></div>}
    >
      {revertCandidate && <RevertDiff locale={locale} event={revertCandidate} />}
    </AppModal>, document.body)}
  </div>
}

function FeedbackFields({ locale, value, onChange, disabled }: { locale: ProductLocale; value: PostWorkoutFeedback; onChange: (value: PostWorkoutFeedback) => void; disabled: boolean }) {
  const c = copy[locale]
  return <section className="kui-post-workout-feedback" aria-labelledby="post-workout-feedback-title"><h3 id="post-workout-feedback-title">{c.feedback}</h3>
    <Choice label={c.difficulty} value={value.difficulty} disabled={disabled} options={[["comfortable", c.comfortable], ["challenging", c.challenging], ["too_hard", c.tooHard]]} onChange={(difficulty) => onChange({ ...value, difficulty })} />
    <Choice label={c.technique} value={value.technique} disabled={disabled} options={[["controlled", c.controlled], ["uncertain", c.uncertain], ["compromised", c.compromised]]} onChange={(technique) => onChange({ ...value, technique })} />
    <Choice label={c.energy} value={value.energy} disabled={disabled} options={[["low", c.low], ["normal", c.normal], ["high", c.high]]} onChange={(energy) => onChange({ ...value, energy })} />
    <label className="kui-post-workout-concern"><input type="checkbox" checked={value.movementConcern} disabled={disabled} onChange={(event) => onChange({ ...value, movementConcern: event.target.checked })} /><span><strong>{c.concern}</strong><small>{c.concernHelp}</small></span></label>
  </section>
}

function Choice<T extends string,>({ label, value, options, disabled, onChange }: { label: string; value: T | null; options: ReadonlyArray<readonly [T, string]>; disabled: boolean; onChange: (value: T) => void }) {
  return <fieldset className="kui-post-workout-choice"><legend>{label}</legend><div>{options.map(([key, text]) => <button key={key} type="button" aria-pressed={value === key} disabled={disabled} className={value === key ? "is-selected" : ""} onClick={() => onChange(key)}>{text}</button>)}</div></fieldset>
}

function ReviewEvidence({ locale, review }: { locale: ProductLocale; review: PostWorkoutReview }) {
  const c = copy[locale]
  return <section className="kui-post-workout-evidence"><div><h3>{c.used}</h3><ul>{review.inputsUsed.map((input) => <li key={input}>{inputLabel(input, locale)}</li>)}</ul></div>{review.missingInputs.length > 0 && <div><h3>{c.missing}</h3><ul>{review.missingInputs.map((input) => <li key={input}>{inputLabel(input, locale)}</li>)}</ul></div>}<p><span>{c.confidence}</span><strong>{confidenceLabel(review.confidenceClass, locale)}</strong></p></section>
}

function ProposalDiff({ locale, review }: { locale: ProductLocale; review: PostWorkoutReview }) {
  const c = copy[locale]
  const proposal = review.proposal!
  const unit = proposal.beforeSnapshot.field === "load_kg" ? "kg" : c.sets
  return <section className="kui-post-workout-proposal" aria-labelledby="post-workout-proposal-title"><h3 id="post-workout-proposal-title">{c.proposal}</h3><div><span><small>{c.before}</small><strong>{formatSnapshotValue(proposal.beforeSnapshot.value, unit, locale)}</strong></span><span aria-hidden="true">→</span><span><small>{c.after}</small><strong>{formatSnapshotValue(proposal.proposedAfterSnapshot.value, unit, locale)}</strong></span></div></section>
}

function RevertDiff({ locale, event }: { locale: ProductLocale; event: TrainingAdaptationEvent }) {
  const c = copy[locale]
  const current = event.appliedAfterSnapshot ?? event.proposedAfterSnapshot ?? event.beforeSnapshot
  const restored = event.beforeSnapshot
  const unit = restored.field === "load_kg" ? "kg" : c.sets
  return <section className="kui-post-workout-proposal kui-post-workout-revert-diff" aria-label={c.revertTitle}><div><span><small>{c.current}</small><strong>{formatSnapshotValue(current.value, unit, locale)}</strong></span><span aria-hidden="true">→</span><span><small>{c.restored}</small><strong>{formatSnapshotValue(restored.value, unit, locale)}</strong></span></div></section>
}

function Metric({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div> }
function formatSnapshotValue(value: number | string | null, unit: string, locale: ProductLocale) { return typeof value === "number" ? `${formatNumber(value, locale)} ${unit}` : String(value ?? "—") }
function confidenceLabel(value: PostWorkoutReview["confidenceClass"], locale: ProductLocale) { return ({ de: { low: "Niedrig", medium: "Mittel", high: "Hoch" }, en: { low: "Low", medium: "Medium", high: "High" }, tr: { low: "Düşük", medium: "Orta", high: "Yüksek" } } as const)[locale][value] }
function statusLabel(value: TrainingAdaptationEvent["status"], locale: ProductLocale) { return copy[locale][value] }
function inputLabel(value: PostWorkoutReview["inputsUsed"][number] | PostWorkoutReview["missingInputs"][number], locale: ProductLocale) {
  const labels = {
    de: { session_completion: "Session-Abschluss", logged_sets: "Protokollierte Sätze", session_duration: "Sessiondauer", user_difficulty: "Subjektive Belastung", user_technique: "Technikfeedback", movement_concern: "Bewegungshinweis", recovery_context: "Recovery-Kontext", nutrition_phase: "Ernährungsphase", prior_sessions: "Vorherige Sessions", current_load: "Aktuelle Last", fresh_recovery: "Aktueller Recovery-Kontext" },
    en: { session_completion: "Session completion", logged_sets: "Logged sets", session_duration: "Session duration", user_difficulty: "Perceived effort", user_technique: "Technique feedback", movement_concern: "Movement concern", recovery_context: "Recovery context", nutrition_phase: "Nutrition phase", prior_sessions: "Prior sessions", current_load: "Current load", fresh_recovery: "Current recovery context" },
    tr: { session_completion: "Seans tamamlama", logged_sets: "Kaydedilen setler", session_duration: "Seans süresi", user_difficulty: "Algılanan zorluk", user_technique: "Teknik geri bildirimi", movement_concern: "Hareket uyarısı", recovery_context: "Toparlanma bağlamı", nutrition_phase: "Beslenme evresi", prior_sessions: "Önceki seanslar", current_load: "Mevcut yük", fresh_recovery: "Güncel toparlanma bağlamı" },
  } as const
  return labels[locale][value]
}
function eventLabel(eventType: TrainingAdaptationEventType, locale: ProductLocale) {
  const labels = {
    de: { session_volume_reduced: "Optionales Volumen reduziert", session_volume_restored: "Sessionvolumen wiederhergestellt", exercise_substituted: "Übung ersetzt", exercise_restored: "Übung wiederhergestellt", load_progression_proposed: "Lastprogression vorgeschlagen", load_progression_applied: "Lastprogression bestätigt", load_progression_rejected: "Lastprogression nicht übernommen", set_target_adjusted: "Satzziel angepasst", rest_interval_adjusted: "Pausenzeit angepasst", session_duration_adjusted: "Sessiondauer angepasst", recovery_constraint_applied: "Recovery-Rahmen berücksichtigt", soreness_constraint_applied: "Muskelkater berücksichtigt", equipment_constraint_applied: "Ausstattung berücksichtigt", post_workout_review_recorded: "Session-Auswertung gespeichert", plan_review_proposed: "Planprüfung vorgeschlagen", plan_review_applied: "Planprüfung bestätigt", adaptation_reverted: "Anpassung rückgängig gemacht" },
    en: { session_volume_reduced: "Optional volume reduced", session_volume_restored: "Session volume restored", exercise_substituted: "Exercise substituted", exercise_restored: "Exercise restored", load_progression_proposed: "Load progression proposed", load_progression_applied: "Load progression confirmed", load_progression_rejected: "Load progression not applied", set_target_adjusted: "Set target adjusted", rest_interval_adjusted: "Rest interval adjusted", session_duration_adjusted: "Session duration adjusted", recovery_constraint_applied: "Recovery context applied", soreness_constraint_applied: "Soreness context applied", equipment_constraint_applied: "Equipment constraint applied", post_workout_review_recorded: "Session review saved", plan_review_proposed: "Plan review proposed", plan_review_applied: "Plan review confirmed", adaptation_reverted: "Adjustment undone" },
    tr: { session_volume_reduced: "İsteğe bağlı hacim azaltıldı", session_volume_restored: "Seans hacmi geri yüklendi", exercise_substituted: "Egzersiz değiştirildi", exercise_restored: "Egzersiz geri yüklendi", load_progression_proposed: "Yük ilerlemesi önerildi", load_progression_applied: "Yük ilerlemesi onaylandı", load_progression_rejected: "Yük ilerlemesi uygulanmadı", set_target_adjusted: "Set hedefi uyarlandı", rest_interval_adjusted: "Dinlenme aralığı uyarlandı", session_duration_adjusted: "Seans süresi uyarlandı", recovery_constraint_applied: "Toparlanma bağlamı uygulandı", soreness_constraint_applied: "Kas ağrısı bağlamı uygulandı", equipment_constraint_applied: "Ekipman kısıtı uygulandı", post_workout_review_recorded: "Seans değerlendirmesi kaydedildi", plan_review_proposed: "Plan incelemesi önerildi", plan_review_applied: "Plan incelemesi onaylandı", adaptation_reverted: "Uyarlama geri alındı" },
  } satisfies Record<ProductLocale, Record<TrainingAdaptationEventType, string>>
  return labels[locale][eventType]
}
