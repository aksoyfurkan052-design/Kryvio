"use client"

import { useMemo, useRef, useState } from "react"
import { ArrowRight, Check, ChevronDown, Download, Eye, Pencil, RotateCcw, Trash2, Undo2 } from "lucide-react"
import type { ProductLocale } from "@kryvio/core"
import { AppModal } from "./overlays"
import { DestructiveButton, PrimaryButton, SecondaryButton } from "./foundation"

export type PersonalizationTypedValue =
  | { kind: "boolean"; value: boolean }
  | { kind: "number"; value: number; unit?: string | null }
  | { kind: "enum"; value: string }
  | { kind: "string_list"; value: string[] }

export type PersonalizationMemoryItem = {
  id: string
  stableId: string
  memoryClass: string
  category: string
  key: string
  value: unknown
  sourceKind: string
  evidenceIds: string[]
  confidence: "low" | "medium" | "high"
  updatedAt: string
  expiresAt: string | null
  reviewAt: string | null
  userEditable: boolean
  policyVersion: string
  resultVersion: number
}

export type PersonalizationExerciseProfile = {
  id: string
  exerciseIdentityKey?: string
  exerciseIdentity?: Record<string, unknown>
  profile?: Record<string, unknown>
  confidence: "low" | "medium" | "high"
  evidenceSessionIds: string[]
  evidenceOutcomeIds: string[]
  updatedAt: string
  expiresAt?: string
  policyVersion?: string
  resultVersion?: number
}

export type PersonalizationDecision = {
  id: string
  decisionKey: string
  subjectKey?: string | null
  domain: string
  candidateType: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  confidence: "low" | "medium" | "high"
  usedInputs: Array<{ id: string; kind: string }>
  evidence: Array<{ code: string; sourceIds: string[] }>
  missingEvidence: Array<{ code: string }>
  safetyConstraints: Array<{ code: string }>
  userConfirmationRequired: boolean
  reversible: boolean
  recommendationId: string | null
  recommendationVersion: string | null
  policyVersion: string
  modelVersion: string | null
  resultVersion: number
  generatedAt: string
  expiresAt: string
}

export type PersonalizationProgressionHistory = {
  id: string
  eventType: string
  status: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  reversible: boolean
  parentEventId: string | null
  createdAt: string
  appliedAt: string | null
  revertedAt: string | null
}

export type PersonalizationExperienceData = {
  schemaVersion: 1
  personalizationEnabled: boolean
  memory: PersonalizationMemoryItem[]
  exerciseProfiles: PersonalizationExerciseProfile[]
  currentDecisions?: PersonalizationDecision[]
  progressionHistory?: PersonalizationProgressionHistory[]
  currentDecisionCount: number
  lastSnapshotAt: string | null
  canReset: boolean
  globalLearningEnabled: false
}

export type PersonalizationConfirmationResult = {
  queued: boolean
  replayed?: boolean
}

export type PersonalizationPendingConfirmation = {
  decisionId: string
  state: "pending" | "retry_pending" | "terminal"
  error: string | null
}

type Copy = ReturnType<typeof getPersonalizationCopy>

const copy = {
  de: {
    eyebrow: "Personalisierung", title: "Was Kryvio gelernt hat", body: "Nachvollziehbare Angaben und Muster, die Kryvio für deine persönlichen Vorschläge verwendet.",
    enabled: "Personalisierung aktiv", disabled: "Personalisierung deaktiviert", enabledBody: "Kryvio darf diese Angaben für persönliche Entscheidungen verwenden.", disabledBody: "Kryvio speichert deine Einträge weiter, verwendet sie aber nicht für neue persönliche Entscheidungen.",
    turnOn: "Aktivieren", turnOff: "Deaktivieren", learned: "Gelernte Angaben", noMemory: "Noch keine belastbaren persönlichen Muster.", noMemoryBody: "Kryvio zeigt hier erst etwas, wenn eine Angabe bestätigt wurde oder genügend passende Ereignisse vorliegen.",
    exercises: "Übungen mit Evidenz", decisions: "Aktuelle Entscheidungen", lastUpdated: "Zuletzt aktualisiert", confidence: "Sicherheit", evidence: "Evidenz ansehen", evidenceCount: "Verwendete Ereignisse", source: "Quelle", review: "Nächste Prüfung", expires: "Gültig bis", correction: "Korrigieren", forget: "Vergessen", confirmForget: "Wirklich vergessen?", cancel: "Abbrechen", save: "Korrektur speichern", saved: "Personalisierung wurde aktualisiert.", reset: "Personalisierung zurücksetzen", confirmReset: "Abgeleitete Muster und Übungsprofile werden zurückgesetzt. Ausdrücklich angegebene Fakten bleiben erhalten.", confirm: "Zurücksetzen bestätigen", export: "Daten exportieren", how: "So funktioniert es", howBody: "Kryvio trennt ausdrücklich angegebene Fakten von abgeleiteten Mustern. Ableitungen brauchen Evidenz, besitzen eine Sicherheit und können korrigiert oder vergessen werden. Es findet kein globales Training mit deinen Daten statt.", globalOff: "Globales Modelltraining ist deaktiviert.", loading: "Wird aktualisiert", failed: "Änderung konnte nicht gespeichert werden.", high: "hoch", medium: "mittel", low: "niedrig", yes: "Ja", no: "Nein", records: "Ereignisse", inferred: "Abgeleitet", declared: "Von dir angegeben", observed: "Beobachtet", preference: "Präferenz", unknown: "Persönliches Muster", notAvailable: "Noch nicht verfügbar", exerciseProfiles: "Übungsreaktion", sessionsUsed: "Vergleichbare Sessions", outcomesUsed: "Beobachtete Ergebnisse", progressionPreview: "Progressionsvorschau", current: "Aktuell", proposed: "Vorgeschlagen", inputsUsed: "Verwendete Eingaben", missingEvidence: "Fehlende Evidenz", confirmationRequired: "Bestätigung erforderlich", readOnlyProposal: "Hier wurde noch keine Planänderung angewendet.", validUntil: "Vorschlag gültig bis",
    reviewProgression: "Vorschlag prüfen", applyProgression: "Für nächste Einheit anwenden", confirmationTitle: "Progression bestätigen", confirmationBody: "Kryvio ändert nur die nächste passende Einheit. Dein Basisplan sowie Kalorien- und Makroziele bleiben unverändert.", close: "Schließen", pendingConfirmation: "Bestätigung wird gesendet", queuedConfirmation: "Offline vorgemerkt. Kryvio prüft den Vorschlag nach der nächsten Verbindung erneut.", appliedConfirmation: "Progression für die nächste passende Einheit angewendet.", replayedConfirmation: "Diese Progression war bereits angewendet.", progressionHistory: "Progressionsverlauf", applied: "Angewendet", reverted: "Zurückgenommen", revert: "Änderung zurücknehmen", revertPending: "Änderung wird zurückgenommen", serverConfirmed: "Vom Server bestätigt", errorConflict: "Der Vorschlag hat sich geändert. Lade die aktuellen Daten neu.", errorExpired: "Dieser Vorschlag ist abgelaufen.", errorSafety: "Die Änderung wurde aus Sicherheitsgründen nicht angewendet.", errorUnavailable: "Die Bestätigung konnte nicht abgeschlossen werden. Versuche es erneut.",
    keys: { progression_style: "Bevorzugte Progression", progression_preference: "Bevorzugte Progression", typical_session_duration: "Typische Trainingsdauer", realistic_training_frequency: "Realistische Trainingshäufigkeit", training_consistency: "Trainingskonsistenz", preferred_days: "Bevorzugte Trainingstage", recovery_sensitivity: "Recovery-Sensitivität", volume_tolerance: "Volumentoleranz", rir_consistency: "RIR-Konsistenz" },
  },
  en: {
    eyebrow: "Personalization", title: "What Kryvio has learned", body: "Explainable facts and patterns Kryvio uses for your personal suggestions.",
    enabled: "Personalization on", disabled: "Personalization off", enabledBody: "Kryvio may use these details for personal decisions.", disabledBody: "Kryvio keeps your entries, but does not use them for new personal decisions.",
    turnOn: "Turn on", turnOff: "Turn off", learned: "Learned details", noMemory: "No reliable personal patterns yet.", noMemoryBody: "Kryvio only shows a detail after you confirm it or enough matching events are available.",
    exercises: "Exercises with evidence", decisions: "Current decisions", lastUpdated: "Last updated", confidence: "Confidence", evidence: "View evidence", evidenceCount: "Events used", source: "Source", review: "Next review", expires: "Valid until", correction: "Correct", forget: "Forget", confirmForget: "Forget this detail?", cancel: "Cancel", save: "Save correction", saved: "Personalization was updated.", reset: "Reset personalization", confirmReset: "Inferred patterns and exercise profiles will be reset. Facts you explicitly provided remain.", confirm: "Confirm reset", export: "Export data", how: "How it works", howBody: "Kryvio separates facts you provide from inferred patterns. Inferences require evidence, include confidence, and can be corrected or forgotten. Your data is not used for global model training.", globalOff: "Global model training is off.", loading: "Updating", failed: "The change could not be saved.", high: "high", medium: "medium", low: "low", yes: "Yes", no: "No", records: "events", inferred: "Inferred", declared: "Provided by you", observed: "Observed", preference: "Preference", unknown: "Personal pattern", notAvailable: "Not available yet", exerciseProfiles: "Exercise response", sessionsUsed: "Comparable sessions", outcomesUsed: "Observed outcomes", progressionPreview: "Progression preview", current: "Current", proposed: "Proposed", inputsUsed: "Inputs used", missingEvidence: "Missing evidence", confirmationRequired: "Confirmation required", readOnlyProposal: "No plan change has been applied here.", validUntil: "Proposal valid until",
    reviewProgression: "Review proposal", applyProgression: "Apply to next session", confirmationTitle: "Confirm progression", confirmationBody: "Kryvio changes only the next matching session. Your base plan, calorie target, and macro targets stay unchanged.", close: "Close", pendingConfirmation: "Sending confirmation", queuedConfirmation: "Saved offline. Kryvio will validate the proposal again after reconnecting.", appliedConfirmation: "Progression applied to the next matching session.", replayedConfirmation: "This progression was already applied.", progressionHistory: "Progression history", applied: "Applied", reverted: "Reverted", revert: "Revert change", revertPending: "Reverting change", serverConfirmed: "Confirmed by server", errorConflict: "The proposal changed. Reload the current data.", errorExpired: "This proposal expired.", errorSafety: "The change was not applied because a safety constraint is active.", errorUnavailable: "The confirmation could not be completed. Try again.",
    keys: { progression_style: "Preferred progression", progression_preference: "Preferred progression", typical_session_duration: "Typical session duration", realistic_training_frequency: "Realistic training frequency", training_consistency: "Training consistency", preferred_days: "Preferred training days", recovery_sensitivity: "Recovery sensitivity", volume_tolerance: "Volume tolerance", rir_consistency: "RIR consistency" },
  },
  tr: {
    eyebrow: "Kişiselleştirme", title: "Kryvio'nun öğrendikleri", body: "Kryvio'nun kişisel önerilerinde kullandığı açıklanabilir bilgiler ve örüntüler.",
    enabled: "Kişiselleştirme açık", disabled: "Kişiselleştirme kapalı", enabledBody: "Kryvio bu bilgileri kişisel kararlar için kullanabilir.", disabledBody: "Kryvio kayıtlarını saklar ancak yeni kişisel kararlar için kullanmaz.",
    turnOn: "Aç", turnOff: "Kapat", learned: "Öğrenilen bilgiler", noMemory: "Henüz güvenilir bir kişisel örüntü yok.", noMemoryBody: "Kryvio bir bilgiyi yalnızca sen onayladıktan veya yeterli eşleşen olay bulunduğunda gösterir.",
    exercises: "Kanıt bulunan egzersizler", decisions: "Güncel kararlar", lastUpdated: "Son güncelleme", confidence: "Güven", evidence: "Kanıtı gör", evidenceCount: "Kullanılan olaylar", source: "Kaynak", review: "Sonraki inceleme", expires: "Geçerlilik sonu", correction: "Düzelt", forget: "Unut", confirmForget: "Bu bilgi unutulsun mu?", cancel: "İptal", save: "Düzeltmeyi kaydet", saved: "Kişiselleştirme güncellendi.", reset: "Kişiselleştirmeyi sıfırla", confirmReset: "Çıkarılan örüntüler ve egzersiz profilleri sıfırlanır. Açıkça verdiğin bilgiler korunur.", confirm: "Sıfırlamayı onayla", export: "Verileri dışa aktar", how: "Nasıl çalışır", howBody: "Kryvio, açıkça verdiğin bilgileri çıkarılan örüntülerden ayırır. Çıkarımlar kanıt gerektirir, bir güven düzeyine sahiptir ve düzeltilebilir veya unutulabilir. Verilerin küresel model eğitimi için kullanılmaz.", globalOff: "Küresel model eğitimi kapalıdır.", loading: "Güncelleniyor", failed: "Değişiklik kaydedilemedi.", high: "yüksek", medium: "orta", low: "düşük", yes: "Evet", no: "Hayır", records: "olay", inferred: "Çıkarım", declared: "Senin verdiğin", observed: "Gözlemlenen", preference: "Tercih", unknown: "Kişisel örüntü", notAvailable: "Henüz mevcut değil", exerciseProfiles: "Egzersiz tepkisi", sessionsUsed: "Karşılaştırılabilir seanslar", outcomesUsed: "Gözlenen sonuçlar", progressionPreview: "İlerleme önizlemesi", current: "Mevcut", proposed: "Önerilen", inputsUsed: "Kullanılan girdiler", missingEvidence: "Eksik kanıt", confirmationRequired: "Onay gerekli", readOnlyProposal: "Burada henüz bir plan değişikliği uygulanmadı.", validUntil: "Öneri geçerlilik sonu",
    reviewProgression: "Öneriyi incele", applyProgression: "Sonraki seansa uygula", confirmationTitle: "İlerlemeyi onayla", confirmationBody: "Kryvio yalnızca sonraki eşleşen seansı değiştirir. Temel planın, kalori ve makro hedeflerin değişmez.", close: "Kapat", pendingConfirmation: "Onay gönderiliyor", queuedConfirmation: "Çevrimdışı kaydedildi. Kryvio yeniden bağlanınca öneriyi tekrar doğrulayacak.", appliedConfirmation: "İlerleme sonraki eşleşen seansa uygulandı.", replayedConfirmation: "Bu ilerleme zaten uygulanmıştı.", progressionHistory: "İlerleme geçmişi", applied: "Uygulandı", reverted: "Geri alındı", revert: "Değişikliği geri al", revertPending: "Değişiklik geri alınıyor", serverConfirmed: "Sunucu tarafından onaylandı", errorConflict: "Öneri değişti. Güncel verileri yeniden yükle.", errorExpired: "Bu önerinin süresi doldu.", errorSafety: "Etkin bir güvenlik kısıtı nedeniyle değişiklik uygulanmadı.", errorUnavailable: "Onay tamamlanamadı. Tekrar dene.",
    keys: { progression_style: "Tercih edilen ilerleme", progression_preference: "Tercih edilen ilerleme", typical_session_duration: "Tipik antrenman süresi", realistic_training_frequency: "Gerçekçi antrenman sıklığı", training_consistency: "Antrenman tutarlılığı", preferred_days: "Tercih edilen antrenman günleri", recovery_sensitivity: "Toparlanma hassasiyeti", volume_tolerance: "Hacim toleransı", rir_consistency: "RIR tutarlılığı" },
  },
} as const

export function getPersonalizationCopy(locale: ProductLocale) {
  return copy[locale] ?? copy.en
}

export function PersonalizationIntelligence({ locale, data, busy = false, status, pendingConfirmations = [], onToggle, onCorrect, onForget, onReset, onExport, onConfirmDecision, onRevertProgression }: {
  locale: ProductLocale
  data: PersonalizationExperienceData
  busy?: boolean
  status?: string | null
  pendingConfirmations?: PersonalizationPendingConfirmation[]
  onToggle: (enabled: boolean) => void | Promise<void>
  onCorrect: (item: PersonalizationMemoryItem, value: PersonalizationTypedValue) => void | Promise<void>
  onForget: (item: PersonalizationMemoryItem) => void | Promise<void>
  onReset: () => void | Promise<void>
  onExport: () => void | Promise<void>
  onConfirmDecision?: (decision: PersonalizationDecision, requestId: string) => Promise<PersonalizationConfirmationResult>
  onRevertProgression?: (event: PersonalizationProgressionHistory, requestId: string) => Promise<PersonalizationConfirmationResult>
}) {
  const c = getPersonalizationCopy(locale)
  const [editing, setEditing] = useState<string | null>(null)
  const [forgetting, setForgetting] = useState<string | null>(null)
  const [resetArmed, setResetArmed] = useState(false)
  const [reviewDecision, setReviewDecision] = useState<PersonalizationDecision | null>(null)
  const [confirmationBusy, setConfirmationBusy] = useState(false)
  const [confirmationFeedback, setConfirmationFeedback] = useState("")
  const [revertingEventId, setRevertingEventId] = useState<string | null>(null)
  const confirmationRequestIds = useRef<Record<string, string>>({})
  const revertRequestIds = useRef<Record<string, string>>({})
  const lastUpdated = useMemo(() => latestTimestamp(data), [data])
  const supportedProfiles = data.exerciseProfiles.filter((profile) => profile.evidenceSessionIds.length + profile.evidenceOutcomeIds.length > 0).length
  const pendingDecisions = useMemo(() => new Map(pendingConfirmations.map((item) => [item.decisionId, item])), [pendingConfirmations])
  const reviewableTrainingDecisions = useMemo(
    () => uniqueReviewableTrainingDecisions(data.currentDecisions ?? []).slice(0, 5),
    [data.currentDecisions],
  )
  const progressionHistory = useMemo(
    () => (data.progressionHistory ?? []).filter((event) => event.eventType.includes("progression")).slice(0, 10),
    [data.progressionHistory],
  )
  const editingItem = editing ? data.memory.find((item) => item.stableId === editing) ?? null : null
  const editingValue = editingItem ? safeTypedValue(editingItem.value) : null
  const forgettingItem = forgetting ? data.memory.find((item) => item.stableId === forgetting) ?? null : null

  async function confirmDecision() {
    if (!reviewDecision || !onConfirmDecision || confirmationBusy) return
    setConfirmationBusy(true)
    setConfirmationFeedback(c.pendingConfirmation)
    try {
      const requestId = confirmationRequestIds.current[reviewDecision.id] ?? crypto.randomUUID()
      confirmationRequestIds.current[reviewDecision.id] = requestId
      const result = await onConfirmDecision(reviewDecision, requestId)
      setConfirmationFeedback(result.queued ? c.queuedConfirmation : result.replayed ? c.replayedConfirmation : c.appliedConfirmation)
      setReviewDecision(null)
    } catch (error) {
      setConfirmationFeedback(confirmationErrorMessage(error, c))
    } finally {
      setConfirmationBusy(false)
    }
  }

  async function revertProgression(event: PersonalizationProgressionHistory) {
    if (!onRevertProgression || revertingEventId) return
    setRevertingEventId(event.id)
    setConfirmationFeedback(c.revertPending)
    try {
      const requestId = revertRequestIds.current[event.id] ?? crypto.randomUUID()
      revertRequestIds.current[event.id] = requestId
      const result = await onRevertProgression(event, requestId)
      setConfirmationFeedback(result.queued ? c.queuedConfirmation : c.reverted)
    } catch (error) {
      setConfirmationFeedback(confirmationErrorMessage(error, c))
    } finally {
      setRevertingEventId(null)
    }
  }

  return <section className="kui-personalization" aria-labelledby="kui-personalization-title" aria-busy={busy}>
    <header className="kui-personalization-header">
      <div><small>{c.eyebrow}</small><h2 id="kui-personalization-title">{c.title}</h2><p>{c.body}</p></div>
      <button type="button" className={`kui-personalization-switch${data.personalizationEnabled ? " is-active" : ""}`} role="switch" aria-checked={data.personalizationEnabled} disabled={busy} onClick={() => void onToggle(!data.personalizationEnabled)}><span aria-hidden="true" />{data.personalizationEnabled ? c.turnOff : c.turnOn}</button>
    </header>

    <p className="kui-personalization-state" role="status"><strong>{data.personalizationEnabled ? c.enabled : c.disabled}</strong><span>{data.personalizationEnabled ? c.enabledBody : c.disabledBody}</span></p>

    <dl className="kui-personalization-summary">
      <div><dt>{c.exercises}</dt><dd>{supportedProfiles}</dd></div>
      <div><dt>{c.decisions}</dt><dd>{reviewableTrainingDecisions.length}</dd></div>
      <div><dt>{c.lastUpdated}</dt><dd>{lastUpdated ? formatDate(lastUpdated, locale) : c.notAvailable}</dd></div>
    </dl>

    <div className="kui-personalization-memory">
      <h3>{c.learned}</h3>
      {data.memory.length === 0 ? <div className="kui-personalization-empty"><strong>{c.noMemory}</strong><p>{c.noMemoryBody}</p></div> : data.memory.map((item) => {
        const typedValue = safeTypedValue(item.value)
        const canCorrect = item.memoryClass === "inferred" && item.userEditable && typedValue !== null && supportsCorrection(item.key, typedValue)
        return <article key={`${item.stableId}:${item.resultVersion}`} className="kui-personalization-row">
          <div className="kui-personalization-row-main"><div><small>{memoryClassLabel(item.memoryClass, c)}</small><strong>{memoryLabel(item.key, c)}</strong><span>{typedValue ? formatMemoryValue(typedValue, item.key, locale, c) : c.notAvailable}</span></div><span className={`kui-confidence is-${item.confidence}`}>{c.confidence}: {c[item.confidence]}</span></div>
          <details><summary><Eye aria-hidden="true" />{c.evidence}<ChevronDown aria-hidden="true" /></summary><dl><div><dt>{c.evidenceCount}</dt><dd>{item.evidenceIds.length} {c.records}</dd></div><div><dt>{c.source}</dt><dd>{memoryClassLabel(item.memoryClass, c)}</dd></div>{item.reviewAt && <div><dt>{c.review}</dt><dd>{formatDate(item.reviewAt, locale)}</dd></div>}{item.expiresAt && <div><dt>{c.expires}</dt><dd>{formatDate(item.expiresAt, locale)}</dd></div>}</dl></details>
          <div className="kui-personalization-actions">{canCorrect && <button type="button" disabled={busy} onClick={() => { setEditing(item.stableId); setForgetting(null) }}><Pencil aria-hidden="true" />{c.correction}</button>}{item.userEditable && <button type="button" disabled={busy} onClick={() => { setForgetting(item.stableId); setEditing(null) }}><Trash2 aria-hidden="true" />{c.forget}</button>}</div>
        </article>
      })}
    </div>

    {data.exerciseProfiles.length > 0 && <div className="kui-personalization-memory" aria-labelledby="kui-personalization-profiles-title">
      <h3 id="kui-personalization-profiles-title">{c.exerciseProfiles}</h3>
      {data.exerciseProfiles.map((profile) => <article key={`${profile.id}:${profile.resultVersion ?? 0}`} className="kui-personalization-row">
        <div className="kui-personalization-row-main"><div><small>{c.exerciseProfiles}</small><strong>{exerciseProfileLabel(profile)}</strong><span>{c.lastUpdated}: {formatDate(profile.updatedAt, locale)}</span></div><span className={`kui-confidence is-${profile.confidence}`}>{c.confidence}: {c[profile.confidence]}</span></div>
        <details><summary><Eye aria-hidden="true" />{c.evidence}<ChevronDown aria-hidden="true" /></summary><dl><div><dt>{c.sessionsUsed}</dt><dd>{profile.evidenceSessionIds.length}</dd></div><div><dt>{c.outcomesUsed}</dt><dd>{profile.evidenceOutcomeIds.length}</dd></div>{profile.expiresAt && <div><dt>{c.expires}</dt><dd>{formatDate(profile.expiresAt, locale)}</dd></div>}</dl></details>
      </article>)}
    </div>}

    {reviewableTrainingDecisions.length > 0 && <div className="kui-personalization-memory" aria-labelledby="kui-personalization-decisions-title">
      <h3 id="kui-personalization-decisions-title">{c.progressionPreview}</h3>
      {reviewableTrainingDecisions.map((decision) => {
        const pending = pendingDecisions.get(decision.id)
        return <article key={`${decision.id}:${decision.resultVersion}`} className="kui-personalization-row">
        <div className="kui-personalization-row-main"><div><small>{c.progressionPreview}</small><strong>{progressionLabel(decision.candidateType, locale)}</strong><span>{decision.userConfirmationRequired ? c.confirmationRequired : c.readOnlyProposal}</span></div><span className={`kui-confidence is-${decision.confidence}`}>{c.confidence}: {c[decision.confidence]}</span></div>
        {decision.before && decision.after && <div className="kui-coach-intelligence-diff" aria-label={`${c.current}: ${formatPrescription(decision.before, locale)}. ${c.proposed}: ${formatPrescription(decision.after, locale)}`}><span><small>{c.current}</small><strong>{formatPrescription(decision.before, locale)}</strong></span><ArrowRight aria-hidden="true" /><span><small>{c.proposed}</small><strong>{formatPrescription(decision.after, locale)}</strong></span></div>}
        {pending ? <p className={`kui-personalization-pending${pending.state === "terminal" ? " is-error" : ""}`} role="status">{pending.state === "terminal" ? confirmationErrorMessage(new Error(pending.error ?? "unavailable"), c) : c.queuedConfirmation}</p> : onConfirmDecision ? <div className="kui-personalization-actions"><button type="button" disabled={busy || confirmationBusy} onClick={() => { setConfirmationFeedback(""); setReviewDecision(decision) }}>{c.reviewProgression}<ArrowRight aria-hidden="true" /></button></div> : <p>{c.readOnlyProposal}</p>}
        <details><summary><Eye aria-hidden="true" />{c.evidence}<ChevronDown aria-hidden="true" /></summary><dl><div><dt>{c.inputsUsed}</dt><dd>{decision.usedInputs.length || decision.evidence.length}</dd></div><div><dt>{c.missingEvidence}</dt><dd>{decision.missingEvidence.length}</dd></div><div><dt>{c.validUntil}</dt><dd>{formatDate(decision.expiresAt, locale)}</dd></div></dl></details>
      </article>})}
    </div>}

    {progressionHistory.length > 0 && <div className="kui-personalization-memory" aria-labelledby="kui-personalization-history-title">
      <h3 id="kui-personalization-history-title">{c.progressionHistory}</h3>
      {progressionHistory.map((event) => {
        const reverted = event.status === "reverted" || Boolean(event.revertedAt)
        const canRevert = event.reversible && !reverted && event.status === "applied" && Boolean(onRevertProgression)
        return <article key={event.id} className="kui-personalization-row">
          <div className="kui-personalization-row-main"><div><small>{c.serverConfirmed}</small><strong>{reverted ? c.reverted : c.applied}</strong><span>{formatDate(event.appliedAt ?? event.createdAt, locale)}</span></div></div>
          {event.before && event.after && <div className="kui-coach-intelligence-diff" aria-label={`${c.current}: ${formatPrescription(event.before, locale)}. ${c.proposed}: ${formatPrescription(event.after, locale)}`}><span><small>{c.current}</small><strong>{formatPrescription(event.before, locale)}</strong></span><ArrowRight aria-hidden="true" /><span><small>{c.proposed}</small><strong>{formatPrescription(event.after, locale)}</strong></span></div>}
          {canRevert && <div className="kui-personalization-actions"><button type="button" disabled={busy || revertingEventId !== null} onClick={() => void revertProgression(event)}><Undo2 aria-hidden="true" />{revertingEventId === event.id ? c.revertPending : c.revert}</button></div>}
        </article>
      })}
    </div>}

    <div className="kui-personalization-controls">
      <button type="button" disabled={busy} onClick={() => void onExport()}><Download aria-hidden="true" />{c.export}</button>
      {data.canReset && <button type="button" disabled={busy} onClick={() => setResetArmed(true)}><RotateCcw aria-hidden="true" />{c.reset}</button>}
    </div>
    <details className="kui-personalization-how"><summary>{c.how}<ChevronDown aria-hidden="true" /></summary><p>{c.howBody}</p><strong>{c.globalOff}</strong></details>
    {(confirmationFeedback || status) && <p className="kui-personalization-feedback" role="status" aria-live="polite">{confirmationFeedback || status}</p>}
    <AppModal
      open={editingItem !== null && editingValue !== null}
      title={c.correction}
      description={editingItem ? memoryLabel(editingItem.key, c) : undefined}
      closeLabel={c.close}
      onClose={() => { if (!busy) setEditing(null) }}
      dismissOnBackdrop={!busy}
      dismissOnEscape={!busy}
      kind="modal"
      className="kui-personalization-correction-modal"
    >
      {editingItem && editingValue && <CorrectionEditor locale={locale} item={editingItem} value={editingValue} copy={c} busy={busy} onCancel={() => setEditing(null)} onSave={(value) => { setEditing(null); void onCorrect(editingItem, value) }} />}
    </AppModal>
    <AppModal
      open={forgettingItem !== null}
      title={c.confirmForget}
      description={forgettingItem ? memoryLabel(forgettingItem.key, c) : undefined}
      closeLabel={c.close}
      onClose={() => { if (!busy) setForgetting(null) }}
      dismissOnBackdrop={false}
      dismissOnEscape={!busy}
      kind="destructive"
      className="kui-personalization-forget-confirmation"
      footer={<div className="kui-confirmation-actions"><SecondaryButton disabled={busy} onClick={() => setForgetting(null)}>{c.cancel}</SecondaryButton><DestructiveButton loading={busy} onClick={() => { if (!forgettingItem) return; setForgetting(null); void onForget(forgettingItem) }}>{c.forget}</DestructiveButton></div>}
    >
      {null}
    </AppModal>
    <AppModal
      open={resetArmed}
      title={c.reset}
      description={c.confirmReset}
      closeLabel={c.close}
      onClose={() => { if (!busy) setResetArmed(false) }}
      dismissOnBackdrop={false}
      dismissOnEscape={!busy}
      kind="destructive"
      className="kui-personalization-reset-confirmation"
      footer={<div className="kui-confirmation-actions"><SecondaryButton disabled={busy} onClick={() => setResetArmed(false)}>{c.cancel}</SecondaryButton><DestructiveButton loading={busy} onClick={() => { setResetArmed(false); void onReset() }}>{c.confirm}</DestructiveButton></div>}
    >
      {null}
    </AppModal>
    <AppModal
      open={reviewDecision !== null}
      title={c.confirmationTitle}
      description={c.confirmationBody}
      closeLabel={c.close}
      onClose={() => { if (!confirmationBusy) setReviewDecision(null) }}
      dismissOnBackdrop={!confirmationBusy}
      dismissOnEscape={!confirmationBusy}
      kind="confirmation"
      className="kui-personalization-confirmation"
      footer={<div className="kui-confirmation-actions"><SecondaryButton disabled={confirmationBusy} onClick={() => setReviewDecision(null)}>{c.cancel}</SecondaryButton><PrimaryButton loading={confirmationBusy} onClick={() => void confirmDecision()}>{c.applyProgression}</PrimaryButton></div>}
    >
      {reviewDecision && <div className="kui-personalization-confirmation-content">
        <strong>{progressionLabel(reviewDecision.candidateType, locale)}</strong>
        {reviewDecision.before && reviewDecision.after && <div className="kui-coach-intelligence-diff" aria-label={`${c.current}: ${formatPrescription(reviewDecision.before, locale)}. ${c.proposed}: ${formatPrescription(reviewDecision.after, locale)}`}><span><small>{c.current}</small><strong>{formatPrescription(reviewDecision.before, locale)}</strong></span><ArrowRight aria-hidden="true" /><span><small>{c.proposed}</small><strong>{formatPrescription(reviewDecision.after, locale)}</strong></span></div>}
        <EvidenceList title={c.inputsUsed} values={reviewDecision.usedInputs.map((item) => evidenceLabel(item.kind, locale))} emptyLabel={c.notAvailable} />
        <EvidenceList title={c.missingEvidence} values={reviewDecision.missingEvidence.map((item) => evidenceLabel(item.code, locale))} emptyLabel={c.notAvailable} />
        <dl className="kui-personalization-confirmation-meta"><div><dt>{c.confidence}</dt><dd>{c[reviewDecision.confidence]}</dd></div><div><dt>{c.validUntil}</dt><dd>{formatDate(reviewDecision.expiresAt, locale)}</dd></div></dl>
      </div>}
    </AppModal>
  </section>
}

function EvidenceList({ title, values, emptyLabel }: { title: string; values: string[]; emptyLabel: string }) {
  const unique = [...new Set(values)]
  return <section className="kui-personalization-evidence-list"><h3>{title}</h3>{unique.length > 0 ? <ul>{unique.map((value) => <li key={value}>{value}</li>)}</ul> : <p>{emptyLabel}</p>}</section>
}

function CorrectionEditor({ locale, item, value, copy: c, busy, onCancel, onSave }: { locale: ProductLocale; item: PersonalizationMemoryItem; value: PersonalizationTypedValue; copy: Copy; busy: boolean; onCancel: () => void; onSave: (value: PersonalizationTypedValue) => void }) {
  const [numberValue, setNumberValue] = useState(value.kind === "number" ? String(value.value) : "")
  const [booleanValue, setBooleanValue] = useState(value.kind === "boolean" ? value.value : false)
  const [enumValue, setEnumValue] = useState(value.kind === "enum" ? value.value : "")
  const [listValue, setListValue] = useState<string[]>(value.kind === "string_list" ? value.value : [])
  const enumOptions = correctionOptions(item.key, value)
  const submit = () => {
    if (value.kind === "number") { const parsed = Number(numberValue.replace(",", ".")); if (Number.isFinite(parsed)) onSave({ kind: "number", value: parsed, unit: value.unit ?? null }); return }
    if (value.kind === "boolean") { onSave({ kind: "boolean", value: booleanValue }); return }
    if (value.kind === "enum" && enumValue) { onSave({ kind: "enum", value: enumValue }); return }
    if (value.kind === "string_list" && listValue.length) onSave({ kind: "string_list", value: listValue })
  }
  return <div className="kui-personalization-editor">
    {value.kind === "number" && <label><span>{memoryLabel(item.key, c)}</span><input type="number" inputMode="decimal" value={numberValue} onChange={(event) => setNumberValue(event.target.value)} /></label>}
    {value.kind === "boolean" && <label><span>{memoryLabel(item.key, c)}</span><select value={booleanValue ? "true" : "false"} onChange={(event) => setBooleanValue(event.target.value === "true")}><option value="true">{c.yes}</option><option value="false">{c.no}</option></select></label>}
    {value.kind === "enum" && <label><span>{memoryLabel(item.key, c)}</span><select value={enumValue} onChange={(event) => setEnumValue(event.target.value)}>{enumOptions.map((option) => <option key={option} value={option}>{semanticValueLabel(option, locale)}</option>)}</select></label>}
    {value.kind === "string_list" && <fieldset><legend>{memoryLabel(item.key, c)}</legend>{enumOptions.map((option) => <label key={option}><input type="checkbox" checked={listValue.includes(option)} onChange={() => setListValue((current) => current.includes(option) ? current.filter((item) => item !== option) : [...current, option])} /><span>{semanticValueLabel(option, locale)}</span></label>)}</fieldset>}
    <div><button type="button" disabled={busy || (value.kind === "string_list" && listValue.length === 0)} onClick={submit}><Check aria-hidden="true" />{c.save}</button><button type="button" disabled={busy} onClick={onCancel}>{c.cancel}</button></div>
  </div>
}

function safeTypedValue(value: unknown): PersonalizationTypedValue | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const item = value as Record<string, unknown>
  if (item.kind === "boolean" && typeof item.value === "boolean") return { kind: "boolean", value: item.value }
  if (item.kind === "number" && typeof item.value === "number" && Number.isFinite(item.value)) return { kind: "number", value: item.value, unit: typeof item.unit === "string" ? item.unit : null }
  if (item.kind === "enum" && typeof item.value === "string") return { kind: "enum", value: item.value }
  if (item.kind === "string_list" && Array.isArray(item.value) && item.value.every((entry) => typeof entry === "string")) return { kind: "string_list", value: item.value as string[] }
  return null
}

function uniqueReviewableTrainingDecisions(decisions: PersonalizationDecision[]) {
  const subjects = new Set<string>()
  return decisions.filter((decision) => {
    if (decision.domain !== "training" || !decision.userConfirmationRequired) return false
    const subject = decision.subjectKey ?? decision.id
    if (subjects.has(subject)) return false
    subjects.add(subject)
    return true
  })
}

function confirmationErrorMessage(error: unknown, c: Copy) {
  const record = error && typeof error === "object" ? error as Record<string, unknown> : {}
  const code = typeof record.serverCode === "string"
    ? record.serverCode
    : error instanceof Error
      ? error.message
      : String(error)
  if (code.includes("expired")) return c.errorExpired
  if (code.includes("safety_blocked")) return c.errorSafety
  if (code.includes("conflict") || code.includes("stale") || code.includes("already_applied")) return c.errorConflict
  return c.errorUnavailable
}

function evidenceLabel(value: string, locale: ProductLocale) {
  const labels: Record<string, Record<ProductLocale, string>> = {
    workout_session: { de: "Vergleichbare Trainingseinheit", en: "Comparable workout session", tr: "Karşılaştırılabilir antrenman seansı" },
    comparable_exercise_sessions: { de: "Vergleichbare Übungseinheiten", en: "Comparable exercise sessions", tr: "Karşılaştırılabilir egzersiz seansları" },
    exercise_history: { de: "Übungsverlauf", en: "Exercise history", tr: "Egzersiz geçmişi" },
    pain_constraint: { de: "Aktuelle Schmerzangabe", en: "Current pain signal", tr: "Güncel ağrı sinyali" },
    recovery_constraint: { de: "Aktuelle Erholung", en: "Current recovery", tr: "Güncel toparlanma" },
  }
  return labels[value]?.[locale] ?? value.replaceAll("_", " ")
}

function supportsCorrection(key: string, value: PersonalizationTypedValue) {
  return value.kind === "number" || value.kind === "boolean" || correctionOptions(key, value).length > 0
}

function correctionOptions(key: string, value: PersonalizationTypedValue) {
  if (key === "progression_style" || key === "progression_preference") return ["load", "repetitions", "volume", "mixed"]
  if (key === "preferred_days") return ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
  return value.kind === "enum" ? [value.value] : value.kind === "string_list" ? value.value : []
}

function formatMemoryValue(value: PersonalizationTypedValue, key: string, locale: ProductLocale, c: Copy) {
  if (value.kind === "boolean") return value.value ? c.yes : c.no
  if (value.kind === "number") return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value.value)}${value.unit ? ` ${unitLabel(value.unit, locale)}` : ""}`
  if (value.kind === "enum") return semanticValueLabel(value.value, locale)
  return value.value.map((item) => semanticValueLabel(item, locale)).join(", ") || memoryLabel(key, c)
}

function unitLabel(unit: string, locale: ProductLocale) {
  if (unit === "minutes") return locale === "de" ? "Min." : locale === "tr" ? "dk." : "min"
  if (unit === "sessions_per_week") return locale === "de" ? "Einheiten/Woche" : locale === "tr" ? "seans/hafta" : "sessions/week"
  return unit
}

function semanticValueLabel(value: string, locale: ProductLocale) {
  const labels: Record<string, Record<ProductLocale, string>> = {
    load: { de: "Gewicht", en: "Load", tr: "Ağırlık" }, repetitions: { de: "Wiederholungen", en: "Repetitions", tr: "Tekrar" }, volume: { de: "Volumen", en: "Volume", tr: "Hacim" }, mixed: { de: "Gemischt", en: "Mixed", tr: "Karma" },
    monday: { de: "Montag", en: "Monday", tr: "Pazartesi" }, tuesday: { de: "Dienstag", en: "Tuesday", tr: "Salı" }, wednesday: { de: "Mittwoch", en: "Wednesday", tr: "Çarşamba" }, thursday: { de: "Donnerstag", en: "Thursday", tr: "Perşembe" }, friday: { de: "Freitag", en: "Friday", tr: "Cuma" }, saturday: { de: "Samstag", en: "Saturday", tr: "Cumartesi" }, sunday: { de: "Sonntag", en: "Sunday", tr: "Pazar" },
  }
  return labels[value]?.[locale] ?? value.replaceAll("_", " ")
}

function memoryLabel(key: string, c: Copy) {
  return c.keys[key as keyof typeof c.keys] ?? c.unknown
}

function memoryClassLabel(value: string, c: Copy) {
  if (value === "inferred") return c.inferred
  if (value === "declared" || value === "constraint") return c.declared
  if (value === "observed") return c.observed
  if (value === "preference") return c.preference
  return c.unknown
}

function latestTimestamp(data: PersonalizationExperienceData) {
  const candidates = [data.lastSnapshotAt, ...data.memory.map((item) => item.updatedAt), ...data.exerciseProfiles.map((item) => item.updatedAt)].filter((value): value is string => typeof value === "string" && Number.isFinite(Date.parse(value)))
  return candidates.sort((left, right) => Date.parse(right) - Date.parse(left))[0] ?? null
}

function formatDate(value: string, locale: ProductLocale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

function exerciseProfileLabel(profile: PersonalizationExerciseProfile) {
  const identity = profile.exerciseIdentity ?? {}
  const raw = [identity.displayName, identity.canonicalExerciseId, identity.userCreatedExerciseId]
    .find((value): value is string => typeof value === "string" && value.trim().length > 0)
  return raw ? raw.replaceAll("_", " ") : "Exercise"
}

function progressionLabel(candidateType: string, locale: ProductLocale) {
  const labels: Record<string, Record<ProductLocale, string>> = {
    increase_load: { de: "Gewicht kontrolliert erhöhen", en: "Increase load with control", tr: "Ağırlığı kontrollü artır" },
    increase_reps: { de: "Wiederholungen erhöhen", en: "Increase repetitions", tr: "Tekrarları artır" },
    hold: { de: "Belastung beibehalten", en: "Keep the current load", tr: "Mevcut ağırlığı koru" },
    insufficient_evidence: { de: "Mehr Evidenz erforderlich", en: "More evidence required", tr: "Daha fazla kanıt gerekli" },
  }
  return labels[candidateType]?.[locale] ?? candidateType.replaceAll("_", " ")
}

function formatPrescription(value: Record<string, unknown>, locale: ProductLocale) {
  const load = typeof value.load === "number" && Number.isFinite(value.load)
    ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value.load)} kg`
    : null
  const requiredSets = typeof value.requiredSets === "number" && Number.isInteger(value.requiredSets) ? value.requiredSets : null
  const repRange = value.repRange && typeof value.repRange === "object" && !Array.isArray(value.repRange)
    ? value.repRange as Record<string, unknown>
    : null
  const minimum = typeof repRange?.minimum === "number" ? repRange.minimum : null
  const maximum = typeof repRange?.maximum === "number" ? repRange.maximum : null
  const sets = requiredSets !== null && minimum !== null && maximum !== null ? `${requiredSets} × ${minimum}–${maximum}` : null
  return [load, sets].filter(Boolean).join(" · ") || "—"
}
