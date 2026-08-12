"use client"

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Activity, ArrowLeft, ArrowRight, Bike, Check, Clock, Copy, Dumbbell, Edit3, HeartPulse, Pause, Play, Plus, Route, Share2, Star, Trash2, X } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { BottomSheet } from "@/components/ui/BottomSheet"
import { Button } from "@/components/ui/Button"
import { Input, Select } from "@/components/ui/Input"
import { ShareCardSheet } from "@/components/sharing/ShareCardSheet"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { captureProductEvent } from "@/lib/analytics"
import { workoutTemplates as catalogStrengthTemplates } from "@/lib/demo"
import { t } from "@/lib/i18n"
import { duplicateTemplate, isLiveWorkout } from "@/lib/training"
import { nextProgressionForExercise, workoutSummary } from "@/lib/workoutMemory"
import type { ActivityMetrics, ActivityType, Exercise, Locale, WorkoutSession, WorkoutTemplate } from "@/lib/types"
import { id } from "@/lib/utils"
import { createReadinessView, formatMetric, formatNumber, latestTrainingSetupDraft, localizedAdaptiveSessionName, localizedExerciseName, localizedWorkoutName, normalizeWorkoutExerciseDraft, scoreRangeLabel, workoutDraftsFromExercises, workoutExerciseDraftErrors, workoutExercisesFromDrafts, workoutNameForPersistence, type AdaptiveTrainingPlan, type PostWorkoutFeedback, type PostWorkoutReview, type TrainingAdaptationEvent, type TrainingProfile, type TrainingSetupDraftSnapshot, type TrainingSetupReceipt, type WorkoutExerciseDraft } from "@kryvio/core"
import { AdaptiveTrainingHome, AdaptiveTrainingUnavailable, TrainingSetupFlow, confidenceLabel, defaultTrainingSetupAnswers, ExerciseMediaGuide, ProductState, TrainingProductHeader, WorkoutPlanBuilder, type TrainingSetupAnswers } from "@kryvio/product-ui"
import { FullscreenFlow } from "@kryvio/product-ui/overlays"
import { PostWorkoutReviewFlow, emptyPostWorkoutFeedback } from "@kryvio/product-ui/post-workout-review"
import { findExerciseMedia } from "@/lib/exerciseMedia"
import { clearWebTrainingSetupDraft, readWebTrainingSetupDraft, writeWebTrainingSetupDraft } from "@/lib/trainingSetupDraftCache"
import { loadWebTrainingAdaptations, previewWebPostWorkoutReview, resolveWebPostWorkoutReview, revertWebTrainingAdaptation, type WebPostWorkoutReviewRequest } from "@/lib/trainingAdaptationClient"

type View = "today" | "plans" | "history"
type EditorState = { id?: string; name: string; activityType: ActivityType; durationMin: number; exercises: WorkoutExerciseDraft[] }
type TrainingSystemResponse = { profile: TrainingProfile | null; activePlan: AdaptiveTrainingPlan | null; receipt: TrainingSetupReceipt | null; planHistory: Array<{ id: string; planVersion: number; status: string; createdAt: string }>; schemaAvailable: boolean }
type TrainingAdaptationContext = { planId: string; planVersion: number; sessionId: string }

const copy = {
  de: { today: "Heute", plans: "Pläne", history: "Verlauf", briefing: "Trainingsbereitschaft", plannedLoad: "Geplante Belastung", recommendation: "Empfehlung", reasonReady: "Deine Erholung unterstützt die geplante Belastung.", reasonControl: "Deine Erholung ist reduziert. Umfang und Intensität sollten kontrolliert bleiben.", reasonRecover: "Heute hat Erholung Vorrang. Mobility oder lockeres Cardio ist sinnvoller.", start: "Training starten", adjustedStart: "Angepasst starten", continue: "Training fortsetzen", active: "Unterbrochene Session", noAuto: "Kryvio startet niemals ohne deine Bestätigung.", startBlocked: "Training wurde aufgrund deiner heutigen Angaben gestoppt. Pausiere und hole bei starken, neuen oder zunehmenden Beschwerden medizinische Einschätzung ein.", noSafeExercises: "Alle Übungen dieses Plans belasten einen markierten Bereich. Wähle Mobility oder einen anderen Plan.", startFailed: "Das Training konnte nicht gestartet werden. Versuche es erneut.", preparing: "Training wird sicher vorbereitet …", noSignals: "Noch nicht genug Signale", incomplete: "Unvollständig", createPlan: "Plan erstellen", editPlan: "Plan bearbeiten", planName: "Name des Plans", activity: "Aktivität", strength: "Kraft", run: "Laufen", ride: "Radfahren", mobility: "Mobility", cardio: "Freies Cardio", exerciseFormat: "Übungen: eine Zeile pro Übung, z. B. Bankdrücken 60 kg 3x8", savePlan: "Plan speichern", duplicate: "Duplizieren", favorite: "Favorit", delete: "Löschen", emptyPlans: "Noch keine eigenen Pläne. Erstelle einen Plan oder nutze eine Kryvio-Vorlage.", catalog: "Kryvio Vorlagen", yourPlans: "Deine Pläne", session: "Fokussierte Session", pause: "Pausieren", resume: "Fortsetzen", cancel: "Abbrechen", finish: "Training abschließen", confirmCancel: "Session wirklich abbrechen? Dein gespeicherter Plan bleibt unverändert.", duration: "Dauer", distance: "Distanz", effort: "Belastung", heartRate: "Ø Herzfrequenz", calories: "Aktive kcal", completed: "Session gespeichert", completedBody: "Belastung, Fortschritt und Erholungskontext wurden getrennt vom Plan gespeichert.", back: "Zur Übersicht", noHistory: "Noch keine abgeschlossenen Sessions.", recoveryChange: "Die Anpassung gilt nur für diese Session. Dein gespeicherter Plan bleibt unverändert.", sets: "Sätze", volume: "Volumen", progression: "Progression", share: "Teilen", rest: "Pause", noExercises: "Keine Übungen im Plan", noExercisesBody: "Bearbeite den Plan oder wähle eine andere Vorlage, bevor du die Session abschließt.", saveFailed: "Die abgeschlossene Session konnte noch nicht gespeichert werden. Versuche es erneut." },
  en: { today: "Today", plans: "Plans", history: "History", briefing: "Training readiness", plannedLoad: "Planned load", recommendation: "Recommendation", reasonReady: "Recovery supports the planned load.", reasonControl: "Recovery is reduced. Keep volume and intensity controlled.", reasonRecover: "Recovery takes priority today. Mobility or easy cardio is more appropriate.", start: "Start training", adjustedStart: "Start adjusted", continue: "Continue training", active: "Interrupted session", noAuto: "Kryvio never starts without your confirmation.", startBlocked: "Training was stopped because of today's information. Pause and seek medical assessment for severe, new, or worsening symptoms.", noSafeExercises: "Every exercise in this plan loads a selected area. Choose mobility or another plan.", startFailed: "The workout could not be started. Try again.", preparing: "Preparing your workout safely …", noSignals: "Not enough signals yet", incomplete: "Incomplete", createPlan: "Create plan", editPlan: "Edit plan", planName: "Plan name", activity: "Activity", strength: "Strength", run: "Running", ride: "Cycling", mobility: "Mobility", cardio: "Free cardio", exerciseFormat: "Exercises: one line each, e.g. Bench Press 60 kg 3x8", savePlan: "Save plan", duplicate: "Duplicate", favorite: "Favorite", delete: "Delete", emptyPlans: "No personal plans yet. Create one or use a Kryvio template.", catalog: "Kryvio templates", yourPlans: "Your plans", session: "Focused session", pause: "Pause", resume: "Resume", cancel: "Cancel", finish: "Finish workout", confirmCancel: "Cancel this session? Your saved plan remains unchanged.", duration: "Duration", distance: "Distance", effort: "Effort", heartRate: "Avg heart rate", calories: "Active kcal", completed: "Session saved", completedBody: "Load, progress and recovery context were saved separately from the plan.", back: "Back to overview", noHistory: "No completed sessions yet.", recoveryChange: "The adjustment applies to this session only. Your saved plan remains unchanged.", sets: "Sets", volume: "Volume", progression: "Progression", share: "Share", rest: "Rest", noExercises: "No exercises in this plan", noExercisesBody: "Edit the plan or choose another template before completing the session.", saveFailed: "The completed session could not be saved yet. Try again." },
  tr: { today: "Bugün", plans: "Planlar", history: "Geçmiş", briefing: "Antrenman hazırlığı", plannedLoad: "Planlanan yük", recommendation: "Öneri", reasonReady: "Toparlanma planlanan yükü destekliyor.", reasonControl: "Toparlanma düşük. Hacim ve yoğunluğu kontrollü tut.", reasonRecover: "Bugün toparlanma öncelikli. Mobility veya hafif kardiyo daha uygun.", start: "Antrenmanı başlat", adjustedStart: "Uyarlanmış başlat", continue: "Antrenmana devam et", active: "Yarım kalan seans", noAuto: "Kryvio onayın olmadan hiçbir zaman başlamaz.", startBlocked: "Bugünkü bilgilerin nedeniyle antrenman durduruldu. Şiddetli, yeni veya artan şikayetlerde antrenmana ara ver ve tıbbi değerlendirme al.", noSafeExercises: "Bu plandaki tüm egzersizler seçilen bir bölgeyi yüklüyor. Mobility veya başka bir plan seç.", startFailed: "Antrenman başlatılamadı. Tekrar dene.", preparing: "Antrenman güvenli biçimde hazırlanıyor …", noSignals: "Henüz yeterli sinyal yok", incomplete: "Tamamlanmadı", createPlan: "Plan oluştur", editPlan: "Planı düzenle", planName: "Plan adı", activity: "Aktivite", strength: "Kuvvet", run: "Koşu", ride: "Bisiklet", mobility: "Mobility", cardio: "Serbest kardiyo", exerciseFormat: "Egzersizler: her satıra bir tane, örn. Bench Press 60 kg 3x8", savePlan: "Planı kaydet", duplicate: "Çoğalt", favorite: "Favori", delete: "Sil", emptyPlans: "Henüz kişisel plan yok. Plan oluştur veya Kryvio şablonu kullan.", catalog: "Kryvio şablonları", yourPlans: "Planların", session: "Odaklı seans", pause: "Duraklat", resume: "Devam et", cancel: "İptal", finish: "Antrenmanı bitir", confirmCancel: "Bu seans iptal edilsin mi? Kayıtlı planın değişmez.", duration: "Süre", distance: "Mesafe", effort: "Efor", heartRate: "Ort. nabız", calories: "Aktif kcal", completed: "Seans kaydedildi", completedBody: "Yük, ilerleme ve toparlanma bağlamı plandan ayrı kaydedildi.", back: "Genel bakışa dön", noHistory: "Henüz tamamlanan seans yok.", recoveryChange: "Uyarlama yalnızca bu seans için geçerlidir. Kayıtlı planın değişmez.", sets: "Set", volume: "Hacim", progression: "İlerleme", share: "Paylaş", rest: "Dinlenme", noExercises: "Bu planda egzersiz yok", noExercisesBody: "Seansı tamamlamadan önce planı düzenle veya başka bir şablon seç.", saveFailed: "Tamamlanan seans henüz kaydedilemedi. Tekrar dene." },
} as const

export function WorkoutsScreen() {
  const { state, targets, dispatch, session } = useFitCore()
  const locale = state.settings.locale
  const c = copy[locale]
  const [view, setView] = useState<View>("today")
  const [liveOpen, setLiveOpen] = useState(false)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [startBusy, setStartBusy] = useState(false)
  const [startError, setStartError] = useState("")
  const [trainingSystem, setTrainingSystem] = useState<TrainingSystemResponse | null>(null)
  const [trainingSystemBusy, setTrainingSystemBusy] = useState(false)
  const [trainingSystemError, setTrainingSystemError] = useState("")
  const [setupOpen, setSetupOpen] = useState(false)
  const [localTrainingDraft, setLocalTrainingDraft] = useState<TrainingSetupDraftSnapshot | null>(null)
  const [localTrainingDraftReady, setLocalTrainingDraftReady] = useState(false)
  const trainingDraftTimer = useRef<number | null>(null)
  const live = useMemo(() => state.workouts.find(isLiveWorkout) ?? null, [state.workouts])
  const completed = useMemo(() => state.workouts.filter((workout) => workout.completed || workout.status === "completed"), [state.workouts])
  const catalog = useMemo(() => buildCatalogTemplates(locale), [locale])
  const plans = useMemo(() => [...state.workoutTemplates].sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt.localeCompare(a.updatedAt)), [state.workoutTemplates])
  const recommendation = plans.find((plan) => plan.favorite) ?? plans[0] ?? catalog[0]
  const recovery = targets.adaptiveEnergyPlan.recovery
  const readiness = createReadinessView(recovery)
  const recoveryReason = readiness.band === "ready" ? c.reasonReady : readiness.band === "balanced" ? c.reasonControl : c.reasonRecover
  const trainingSetupInProgress = trainingSystem?.receipt?.currentPhase === "welcome"
    || trainingSystem?.receipt?.currentPhase === "questions"
    || trainingSystem?.receipt?.currentPhase === "preview"
  const effectiveTrainingDraft = latestTrainingSetupDraft(trainingSystem?.receipt?.draftSnapshot, localTrainingDraft)
  const adaptiveNextSession = trainingSystem?.activePlan?.sessions[0] ?? null
  const liveAdaptiveSession = live && trainingSystem?.activePlan
    ? trainingSystem.activePlan.sessions.find((candidate) => live.templateId === `adaptive-${session?.user.id}-${trainingSystem.activePlan!.version}-${candidate.id}`)
    : null
  const liveAdaptationContext: TrainingAdaptationContext | null = liveAdaptiveSession && trainingSystem?.activePlan
    ? { planId: trainingSystem.activePlan.id, planVersion: trainingSystem.activePlan.version, sessionId: liveAdaptiveSession.id }
    : null
  const trainingSetupVisible = view === "today"
    && trainingSystem?.schemaAvailable === true
    && localTrainingDraftReady
    && (setupOpen || trainingSetupInProgress || (!trainingSystem.receipt && !trainingSystem.activePlan))
    && !live
  const headerRecommendation = live
    ? { name: localizedWorkoutName(live, locale), body: `${live.progress}% / ${formatTime(live.elapsedSeconds || 0)}` }
    : !trainingSetupVisible && adaptiveNextSession
      ? { name: localizedAdaptiveSessionName(adaptiveNextSession.nameKey, locale), body: `${adaptiveNextSession.estimatedDurationMin} ${t(locale, "minutes")} / ${recoveryReason}` }
      : !trainingSetupVisible
        ? { name: localizedWorkoutName(recommendation, locale), body: `${recommendation.durationMin} ${t(locale, "minutes")} / ${recoveryReason}` }
        : null

  useEffect(() => {
    const phase = trainingSystem?.receipt?.currentPhase
    if (!localTrainingDraft || (phase !== "completed" && phase !== "skipped") || !session?.user.id) return
    clearWebTrainingSetupDraft(session.user.id)
    setLocalTrainingDraft(null)
  }, [localTrainingDraft, session?.user.id, trainingSystem?.receipt?.currentPhase])

  const loadTrainingSystem = useCallback(async () => {
    if (!session?.access_token) return
    setTrainingSystemError("")
    const response = await fetch("/api/training/setup", { headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => null)
    const payload = await response?.json().catch(() => null) as TrainingSystemResponse | null
    if (!response?.ok || !payload) { setTrainingSystemError(c.startFailed); return }
    setTrainingSystem(payload)
  }, [c.startFailed, session?.access_token])

  useEffect(() => { void loadTrainingSystem() }, [loadTrainingSystem])
  useEffect(() => {
    setLocalTrainingDraftReady(false)
    if (!session?.user.id || typeof window === "undefined") { setLocalTrainingDraft(null); return }
    setLocalTrainingDraft(readWebTrainingSetupDraft(session.user.id, window.location.origin))
    setLocalTrainingDraftReady(true)
  }, [session?.user.id])
  useEffect(() => () => { if (trainingDraftTimer.current !== null) window.clearTimeout(trainingDraftTimer.current) }, [])

  function queueTrainingDraft(answers: TrainingSetupAnswers, step: 0 | 1 | 2, phase: "questions" | "preview") {
    if (!session?.access_token || !trainingSystem?.schemaAvailable) return
    const snapshot = { answers, step, phase, updatedAt: new Date().toISOString() } satisfies TrainingSetupDraftSnapshot
    writeWebTrainingSetupDraft(session.user.id, window.location.origin, snapshot)
    setLocalTrainingDraft(snapshot)
    if (trainingDraftTimer.current !== null) window.clearTimeout(trainingDraftTimer.current)
    trainingDraftTimer.current = window.setTimeout(() => {
      trainingDraftTimer.current = null
      void fetch("/api/training/setup/draft", {
        method: "PUT",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ answers, step, phase }),
      }).then((response) => { if (!response.ok) setTrainingSystemError(c.startFailed) }).catch(() => setTrainingSystemError(c.startFailed))
    }, 350)
  }

  async function skipTrainingSetup() {
    if (!session?.access_token || trainingSystemBusy) return
    setTrainingSystemBusy(true)
    setTrainingSystemError("")
    try {
      const response = await fetch("/api/training/setup/skip", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: "{}" })
      if (!response.ok) throw new Error("training_skip_failed")
      clearWebTrainingSetupDraft(session.user.id)
      setLocalTrainingDraft(null)
      await loadTrainingSystem()
      setSetupOpen(false)
    } catch { setTrainingSystemError(c.startFailed) }
    finally { setTrainingSystemBusy(false) }
  }

  async function previewTrainingSetup(answers: TrainingSetupAnswers) {
    if (!session?.access_token) throw new Error("unauthorized")
    setTrainingSystemBusy(true)
    setTrainingSystemError("")
    try {
      const response = await fetch("/api/training/setup/preview", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" }, body: JSON.stringify(answers) })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.preview) throw new Error(payload?.error || "training_preview_failed")
      return payload.preview as AdaptiveTrainingPlan
    } finally { setTrainingSystemBusy(false) }
  }

  async function confirmTrainingSetup(answers: TrainingSetupAnswers) {
    if (!session?.access_token || trainingSystemBusy) return
    setTrainingSystemBusy(true)
    setTrainingSystemError("")
    try {
      const response = await fetch("/api/training/setup", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify(answers) })
      const payload = await response.json().catch(() => null) as (TrainingSystemResponse & { activePlan?: AdaptiveTrainingPlan }) | null
      if (!response.ok || !payload?.activePlan) throw new Error("training_confirm_failed")
      clearWebTrainingSetupDraft(session.user.id)
      setLocalTrainingDraft(null)
      setTrainingSystem((current) => ({ profile: payload.profile, activePlan: payload.activePlan!, receipt: payload.receipt, planHistory: current?.planHistory ?? [], schemaAvailable: true }))
      setSetupOpen(false)
    } catch { setTrainingSystemError(c.startFailed) }
    finally { setTrainingSystemBusy(false) }
  }

  async function startAdaptiveSession(plan: AdaptiveTrainingPlan, adaptiveSession: AdaptiveTrainingPlan["sessions"][number]) {
    if (live) { setLiveOpen(true); return }
    if (!session?.access_token || startBusy) { setStartError(c.startFailed); return }
    setStartBusy(true)
    setStartError("")
    try {
      const response = await fetch("/api/training/sessions/start", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ planId: plan.id, sessionId: adaptiveSession.id }) })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.workout) throw new Error(payload?.error || "session_start_failed")
      const workout = payload.workout as WorkoutSession
      dispatch({ type: "startWorkout", workout })
      captureProductEvent("workout_started", { workout_type: workout.activityType || "strength", source: "adaptive_plan", recovery_adjusted: false })
      setLiveOpen(true)
    } catch (error) {
      const code = error instanceof Error ? error.message : "session_start_failed"
      setStartError(code === "training_blocked_safety" ? c.startBlocked : code === "no_unaffected_exercises_available" ? c.noSafeExercises : c.startFailed)
    } finally { setStartBusy(false) }
  }

  async function start(template: WorkoutTemplate, adjusted = false) {
    if (live) { setLiveOpen(true); return }
    if (!session || startBusy) { setStartError(c.startFailed); return }
    setStartBusy(true)
    setStartError("")
    try {
      let templateId = template.id
      if (!plans.some((plan) => plan.id === template.id)) {
        const templateResponse = await fetch("/api/workouts/templates", {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
          body: JSON.stringify({ name: template.name, activityType: template.activityType, type: template.type, durationMin: template.durationMin, exercises: template.exercises, favorite: false }),
        })
        const templatePayload = await templateResponse.json().catch(() => null)
        if (!templateResponse.ok) throw new Error(templatePayload?.error || "template_create_failed")
        templateId = String(templatePayload.template.id)
      }
      const response = await fetch("/api/workouts/sessions", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ templateId, recoverySnapshot: {}, adjusted }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.error || "session_start_failed")
      const workout = payload.workout as WorkoutSession
      dispatch({ type: "startWorkout", workout })
      captureProductEvent("workout_started", { workout_type: workout.activityType || "strength", source: template.source, recovery_adjusted: adjusted })
      setLiveOpen(true)
    } catch (error) {
      const code = error instanceof Error ? error.message : "session_start_failed"
      setStartError(code === "training_blocked_safety" ? c.startBlocked : code === "no_unaffected_exercises_available" ? c.noSafeExercises : c.startFailed)
    } finally {
      setStartBusy(false)
    }
  }

  function saveEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor?.name.trim()) return
    const existing = editor.id ? plans.find((plan) => plan.id === editor.id) : undefined
    if (editor.activityType === "strength" && workoutExerciseDraftErrors(editor.exercises).length) return
    const now = new Date().toISOString()
    const template: WorkoutTemplate = {
      ...existing,
      id: existing?.id ?? id("template"), name: existing ? workoutNameForPersistence(existing, editor.name, locale) : editor.name.trim(), activityType: editor.activityType,
      type: activityTypeToWorkoutType(editor.activityType), durationMin: Math.max(1, Number(editor.durationMin || 45)),
      exercises: editor.activityType === "strength" ? workoutExercisesFromDrafts(editor.exercises) : [], favorite: existing?.favorite ?? false,
      source: existing?.source ?? "user", createdAt: existing?.createdAt ?? now, updatedAt: now,
    }
    dispatch({ type: existing ? "updateWorkoutTemplate" : "createWorkoutTemplate", template })
    setEditor(null)
  }

  function duplicate(plan: WorkoutTemplate) { dispatch({ type: "duplicateWorkoutTemplate", template: duplicateTemplate(plan) }) }
  function favorite(plan: WorkoutTemplate) {
    if (plans.some((item) => item.id === plan.id)) dispatch({ type: "toggleWorkoutTemplateFavorite", id: plan.id })
    else dispatch({ type: "createWorkoutTemplate", template: { ...duplicateTemplate(plan), name: plan.name, favorite: true } })
  }
  function edit(plan: WorkoutTemplate) {
    const isSaved = plans.some((item) => item.id === plan.id)
    setEditor({ id: isSaved ? plan.id : undefined, name: localizedWorkoutName(plan, locale), activityType: plan.activityType, durationMin: plan.durationMin, exercises: workoutDraftsFromExercises(plan.exercises.map((exercise) => ({ ...exercise, name: localizedExerciseName(exercise, locale) }))) })
  }

  if (live && liveOpen) return <AppShell title={t(locale, "training")} immersive><LiveWorkout workout={live} adaptationContext={liveAdaptationContext} locale={locale} onExit={() => setLiveOpen(false)} /></AppShell>

  return <AppShell title={t(locale, "training")}>
    <div className="mobile-page mx-auto max-w-6xl space-y-6">
      <TrainingProductHeader locale={locale} view={view} recommendation={headerRecommendation} recoveryLabel={readiness.range ? `${scoreRangeLabel(readiness.range)} · ${confidenceLabel(locale, recovery.confidence, { coverage: readiness.coverage, freshness: readiness.freshness, insufficientData: readiness.insufficientData })}` : c.noSignals} actionLabel={live ? c.continue : undefined} onView={setView} onStart={() => live ? setLiveOpen(true) : adaptiveNextSession && trainingSystem?.activePlan ? void startAdaptiveSession(trainingSystem.activePlan, adaptiveNextSession) : void start(recommendation, readiness.band !== "ready")} />
      {startError && <p role="alert" className="rounded-lg border border-[var(--color-status-error)]/30 bg-[var(--color-status-error)]/[0.06] px-4 py-3 text-sm leading-6 text-[var(--color-status-error)]">{startError}</p>}
      {startBusy && <p role="status" className="text-sm text-white/45">{c.preparing}</p>}
      {view === "today" && trainingSystemError && <p role="alert" className="rounded-lg border border-[var(--color-status-error)]/30 bg-[var(--color-status-error)]/[0.06] px-4 py-3 text-sm leading-6 text-[var(--color-status-error)]">{trainingSystemError}</p>}
      {view === "today" && trainingSystem?.schemaAvailable === false && <AdaptiveTrainingUnavailable locale={locale} />}
      {view === "today" && trainingSystem?.schemaAvailable && localTrainingDraftReady && (setupOpen || trainingSetupInProgress || (!trainingSystem.receipt && !trainingSystem.activePlan)) && !live && <TrainingSetupFlow locale={locale} initial={effectiveTrainingDraft?.answers ?? defaultTrainingSetupAnswers(trainingSystem.profile)} currentPlan={trainingSystem.activePlan} initialStep={effectiveTrainingDraft?.step ?? 0} busy={trainingSystemBusy} error={trainingSystemError} canSkip={Boolean(trainingSystem.activePlan || plans.some((plan) => plan.activityType !== "strength" || plan.exercises.length > 0))} onPreview={previewTrainingSetup} onConfirm={(answers) => confirmTrainingSetup(answers)} onDraftChange={queueTrainingDraft} onSkip={skipTrainingSetup} onCancel={trainingSystem.activePlan ? () => setSetupOpen(false) : undefined} />}
      {view === "today" && trainingSystem?.activePlan && !setupOpen && !live && <AdaptiveTrainingHome locale={locale} plan={trainingSystem.activePlan} onReview={() => setSetupOpen(true)} onRebuild={() => setSetupOpen(true)} />}
      {view === "today" && live && <section className="border-y border-core-green/20 bg-core-green/[0.035] px-1 py-5"><p className="text-xs font-semibold uppercase text-core-green">{c.active}</p><div className="mt-3 flex items-end justify-between gap-4"><div><h2 className="text-2xl font-semibold">{localizedWorkoutName(live, locale)}</h2><p className="mt-2 text-sm text-white/38">{formatTime(live.elapsedSeconds || 0)}</p></div><Button onClick={() => setLiveOpen(true)}><Play className="h-4 w-4" />{c.continue}</Button></div></section>}
      {view === "plans" && <PlansView plans={plans} catalog={catalog} copy={c} locale={locale} onCreate={() => setEditor({ name: "", activityType: "strength", durationMin: 45, exercises: [normalizeWorkoutExerciseDraft()] })} onStart={start} onEdit={edit} onDuplicate={duplicate} onFavorite={favorite} onDelete={(plan) => dispatch({ type: "deleteWorkoutTemplate", id: plan.id })} />}
      {view === "history" && <HistoryView workouts={completed} copy={c} locale={locale} />}
    </div>
    <BottomSheet open={Boolean(editor)} title={editor?.id ? c.editPlan : c.createPlan} onClose={() => setEditor(null)}>{editor && <PlanEditor state={editor} copy={c} locale={locale} onChange={setEditor} onSubmit={saveEditor} />}</BottomSheet>
  </AppShell>
}

function PlansView({ plans, catalog, copy: c, locale, onCreate, onStart, onEdit, onDuplicate, onFavorite, onDelete }: { plans: WorkoutTemplate[]; catalog: WorkoutTemplate[]; copy: typeof copy.de | typeof copy.en | typeof copy.tr; locale: Locale; onCreate: () => void; onStart: (plan: WorkoutTemplate) => void; onEdit: (plan: WorkoutTemplate) => void; onDuplicate: (plan: WorkoutTemplate) => void; onFavorite: (plan: WorkoutTemplate) => void; onDelete: (plan: WorkoutTemplate) => void }) {
  return <><div className="flex items-center justify-between gap-4"><h1 className="text-2xl font-semibold">{c.plans}</h1><Button size="sm" onClick={onCreate}><Plus className="h-4 w-4" />{c.createPlan}</Button></div>{plans.length > 0 ? <PlanList title={c.yourPlans} plans={plans} saved copy={c} locale={locale} onStart={onStart} onEdit={onEdit} onDuplicate={onDuplicate} onFavorite={onFavorite} onDelete={onDelete} /> : <p className="border-y border-white/[0.08] py-5 text-sm font-medium text-white/38">{c.emptyPlans}</p>}<PlanList title={c.catalog} plans={catalog} copy={c} locale={locale} onStart={onStart} onEdit={onEdit} onDuplicate={onDuplicate} onFavorite={onFavorite} onDelete={onDelete} /></>
}

function PlanList({ title, plans, saved = false, copy: c, locale, onStart, onEdit, onDuplicate, onFavorite, onDelete }: { title: string; plans: WorkoutTemplate[]; saved?: boolean; copy: typeof copy.de | typeof copy.en | typeof copy.tr; locale: Locale; onStart: (plan: WorkoutTemplate) => void; onEdit: (plan: WorkoutTemplate) => void; onDuplicate: (plan: WorkoutTemplate) => void; onFavorite: (plan: WorkoutTemplate) => void; onDelete: (plan: WorkoutTemplate) => void }) {
  return <section><p className="text-xs font-semibold uppercase text-white/28">{title}</p><div className="mt-3 divide-y divide-white/[0.075] border-y border-white/[0.08]">{plans.map((plan) => <article key={plan.id} className="py-5"><div className="flex items-start gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white/[0.045]"><ActivityIcon type={plan.activityType} className="h-5 w-5 text-[#d8d4cb]" /></span><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="truncate text-lg font-semibold">{localizedWorkoutName(plan, locale)}</h2>{plan.favorite && <Star className="h-3.5 w-3.5 fill-[#d8d4cb] text-[#d8d4cb]" />}</div><p className="mt-1 text-xs text-white/34">{activityLabel(plan.activityType, c)} · {plan.durationMin} {t(locale, "minutes")}{plan.exercises.length ? ` · ${plan.exercises.length} ${t(locale, "exercises")}` : ""}</p></div><Button size="sm" aria-label={`${localizedWorkoutName(plan, locale)}. ${c.start}`} onClick={() => onStart(plan)}><Play className="h-4 w-4" />{c.start}</Button></div><div className="mt-4 flex flex-wrap gap-1 border-t border-white/[0.06] pt-3"><IconAction icon={Star} label={c.favorite} onClick={() => onFavorite(plan)} /><IconAction icon={Edit3} label={c.editPlan} onClick={() => onEdit(plan)} /><IconAction icon={Copy} label={c.duplicate} onClick={() => onDuplicate(plan)} />{saved && <IconAction icon={Trash2} label={c.delete} onClick={() => onDelete(plan)} danger />}</div></article>)}</div></section>
}

function PlanEditor({ state, copy: c, locale, onChange, onSubmit }: { state: EditorState; copy: typeof copy.de | typeof copy.en | typeof copy.tr; locale: Locale; onChange: (state: EditorState) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const invalid = state.activityType === "strength" && workoutExerciseDraftErrors(state.exercises).length > 0
  return <form onSubmit={onSubmit} className="space-y-4"><label className="block"><span className="mb-2 block text-xs font-semibold uppercase text-white/30">{c.planName}</span><Input value={state.name} onChange={(event) => onChange({ ...state, name: event.target.value })} required /></label><label className="block"><span className="mb-2 block text-xs font-semibold uppercase text-white/30">{c.activity}</span><Select value={state.activityType} onChange={(event) => onChange({ ...state, activityType: event.target.value as ActivityType })}>{(["strength", "run", "ride", "mobility", "cardio"] as ActivityType[]).map((type) => <option key={type} value={type}>{activityLabel(type, c)}</option>)}</Select></label><label className="block"><span className="mb-2 block text-xs font-semibold uppercase text-white/30">{c.duration}</span><Input type="number" min={1} max={1440} value={state.durationMin} onChange={(event) => onChange({ ...state, durationMin: Number(event.target.value) })} /></label>{state.activityType === "strength" && <WorkoutPlanBuilder locale={locale} value={state.exercises} onChange={(exercises) => onChange({ ...state, exercises })} />}<Button className="w-full" disabled={invalid}><Check className="h-4 w-4" />{c.savePlan}</Button></form>
}

function LiveWorkout({ workout: rawWorkout, adaptationContext, locale, onExit }: { workout: WorkoutSession; adaptationContext: TrainingAdaptationContext | null; locale: Locale; onExit: () => void }) {
  const workout = { ...rawWorkout, name: localizedWorkoutName(rawWorkout, locale), exercises: rawWorkout.exercises.map((exercise) => ({ ...exercise, name: localizedExerciseName(exercise, locale) })) }
  const { state, dispatch, dispatchAndWait, session } = useFitCore()
  const c = copy[locale]
  const [elapsed, setElapsed] = useState(workout.elapsedSeconds || 0)
  const [exerciseIndex, setExerciseIndex] = useState(0)
  const [rest, setRest] = useState(0)
  const [finished, setFinished] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [completionBusy, setCompletionBusy] = useState(false)
  const [completionError, setCompletionError] = useState("")
  const [postWorkoutOpen, setPostWorkoutOpen] = useState(false)
  const [postWorkoutFeedback, setPostWorkoutFeedback] = useState<PostWorkoutFeedback>(() => emptyPostWorkoutFeedback())
  const [postWorkoutReview, setPostWorkoutReview] = useState<PostWorkoutReview | null>(null)
  const [postWorkoutVersion, setPostWorkoutVersion] = useState<string | null>(null)
  const [postWorkoutHistory, setPostWorkoutHistory] = useState<TrainingAdaptationEvent[]>([])
  const [postWorkoutEvent, setPostWorkoutEvent] = useState<TrainingAdaptationEvent | null>(null)
  const [postWorkoutBusy, setPostWorkoutBusy] = useState(false)
  const [postWorkoutError, setPostWorkoutError] = useState(false)
  const [metrics, setMetrics] = useState<ActivityMetrics>(workout.metrics ?? { durationSeconds: workout.elapsedSeconds || 0, perceivedExertion: 6 })
  const paused = workout.status === "paused"
  const cardio = workout.activityType !== "strength"
  const exercise = workout.exercises[exerciseIndex]
  const summary = workoutSummary(workout)
  const done = workout.exercises.flatMap((item) => item.sets).filter((set) => set.done).length

  useEffect(() => { if (paused || finished) return; const timer = window.setInterval(() => { setElapsed((value) => value + 1); setRest((value) => Math.max(0, value - 1)) }, 1000); return () => window.clearInterval(timer) }, [finished, paused])

  function pauseResume() { dispatch({ type: "setWorkoutStatus", id: workout.id, status: paused ? "active" : "paused", elapsedSeconds: elapsed }) }
  function cancel() { if (!window.confirm(c.confirmCancel)) return; dispatch({ type: "setWorkoutStatus", id: workout.id, status: "canceled", elapsedSeconds: elapsed }); onExit() }
  function finish() { const finalMetrics = { ...metrics, durationSeconds: elapsed }; dispatch({ type: "updateWorkoutMetrics", id: workout.id, metrics: finalMetrics }); setMetrics(finalMetrics); setFinished(true) }
  const postWorkoutRequest = (): WebPostWorkoutReviewRequest | null => adaptationContext ? { workoutId: workout.id, planId: adaptationContext.planId, planVersion: adaptationContext.planVersion, sessionId: adaptationContext.sessionId, feedback: postWorkoutFeedback } : null
  async function save() {
    if (completionBusy) return
    setCompletionBusy(true)
    setCompletionError("")
    try {
      await dispatchAndWait({ type: "completeWorkout", id: workout.id })
      captureProductEvent("workout_completed", { workout_type: workout.activityType || "strength", duration_bucket: durationBucket(elapsed) })
      if (adaptationContext && session) {
        setPostWorkoutOpen(true)
        void refreshAdaptationHistory()
      } else onExit()
    } catch { setCompletionError(c.saveFailed) }
    finally { setCompletionBusy(false) }
  }
  async function refreshAdaptationHistory() {
    if (!adaptationContext || !session) return
    try { setPostWorkoutHistory(await loadWebTrainingAdaptations(session, { planVersion: adaptationContext.planVersion, sessionId: adaptationContext.sessionId })) }
    catch { /* History is secondary to the completed workout. */ }
  }
  async function previewPostWorkout() {
    const request = postWorkoutRequest()
    if (!request || !session || postWorkoutBusy) return
    setPostWorkoutBusy(true); setPostWorkoutError(false)
    try { const result = await previewWebPostWorkoutReview(session, request); setPostWorkoutReview(result.review); setPostWorkoutVersion(result.reviewVersion) }
    catch { setPostWorkoutError(true) }
    finally { setPostWorkoutBusy(false) }
  }
  async function resolvePostWorkout(resolution: "accepted" | "rejected" | "recorded") {
    const request = postWorkoutRequest()
    if (!request || !session || !postWorkoutVersion || postWorkoutBusy) return
    setPostWorkoutBusy(true); setPostWorkoutError(false)
    try { const result = await resolveWebPostWorkoutReview(session, { ...request, reviewVersion: postWorkoutVersion, resolution }); setPostWorkoutEvent(result.event); await refreshAdaptationHistory() }
    catch { setPostWorkoutError(true) }
    finally { setPostWorkoutBusy(false) }
  }
  async function revertPostWorkout(event: TrainingAdaptationEvent) {
    if (!session || postWorkoutBusy) return
    setPostWorkoutBusy(true); setPostWorkoutError(false)
    try { const result = await revertWebTrainingAdaptation(session, event.id); setPostWorkoutEvent(result.event); await refreshAdaptationHistory() }
    catch { setPostWorkoutError(true) }
    finally { setPostWorkoutBusy(false) }
  }
  function closePostWorkout() { setPostWorkoutOpen(false); onExit() }
  const postWorkoutSummary = { durationSeconds: elapsed, plannedSets: workout.exercises.flatMap((item) => item.sets).length, completedSets: done }

  if (finished) return <><div className="fixed inset-0 z-[130] overflow-y-auto bg-[var(--color-background-base)] px-4 py-6 text-[var(--color-text-primary)] safe-top safe-bottom mobile-scroll"><ShareCardSheet open={shareOpen} onClose={() => setShareOpen(false)} locale={locale} kind="workout" title={workout.name} subtitle={c.completed} firstName={state.user.name.split(" ")[0]} metrics={[{ label: c.duration, value: formatTime(elapsed) }, { label: cardio ? c.distance : c.sets, value: cardio ? formatMetric(metrics.distanceKm || 0, "km", locale) : formatNumber(done, locale), private: false }, { label: cardio ? c.effort : c.volume, value: cardio ? `RPE ${formatNumber(metrics.perceivedExertion || 0, locale)}` : formatMetric(Math.round(summary.volume), "kg", locale), private: true, privateSummary: c.progression }]} /><div className="mx-auto flex min-h-[80vh] max-w-xl flex-col items-center justify-center text-center"><span className="grid h-14 w-14 place-items-center rounded-full bg-[var(--color-status-success)] text-black"><Check className="h-7 w-7" /></span><h1 className="mt-6 text-4xl font-semibold">{c.completed}</h1><p className="mt-3 max-w-md text-sm font-medium leading-6 text-[var(--color-text-secondary)]">{c.completedBody}</p><div className="mt-8 grid w-full grid-cols-3 border-y border-[var(--color-border-subtle)]"><Metric label={c.duration} value={formatTime(elapsed)} /><Metric label={cardio ? c.distance : c.sets} value={cardio ? formatMetric(metrics.distanceKm || 0, "km", locale) : formatNumber(done, locale)} /><Metric label={cardio ? c.effort : c.volume} value={cardio ? `RPE ${formatNumber(metrics.perceivedExertion || 0, locale)}` : formatMetric(Math.round(summary.volume), "kg", locale)} /></div>{completionError && <p className="mt-5 text-sm text-[var(--color-status-error)]" role="alert">{completionError}</p>}<div className="mt-7 grid w-full grid-cols-2 gap-2"><Button variant="secondary" onClick={() => setShareOpen(true)} disabled={completionBusy}><Share2 className="h-4 w-4" />{c.share}</Button><Button onClick={() => void save()} disabled={completionBusy}>{c.back}<ArrowRight className="h-4 w-4" /></Button></div></div></div>{postWorkoutOpen && <FullscreenFlow open title={workout.name} closeLabel={c.cancel} onClose={closePostWorkout} className="web-post-workout-flow"><PostWorkoutReviewFlow locale={locale} summary={postWorkoutSummary} feedback={postWorkoutFeedback} review={postWorkoutReview} reviewVersion={postWorkoutVersion} history={postWorkoutHistory} busy={postWorkoutBusy} error={postWorkoutError} resolvedEvent={postWorkoutEvent} onFeedback={setPostWorkoutFeedback} onReview={() => void previewPostWorkout()} onResolve={(resolution) => void resolvePostWorkout(resolution)} onSkip={closePostWorkout} onRetry={() => void previewPostWorkout()} onRevert={(event) => void revertPostWorkout(event)} /></FullscreenFlow>}</>

  return <div className="fixed inset-0 z-[130] flex min-h-0 flex-col bg-[var(--color-background-base)] text-[var(--color-text-primary)]"><header className="safe-top shrink-0 border-b border-[var(--color-border-subtle)] px-4 pb-4 pt-3"><div className="mx-auto flex max-w-4xl items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase text-[var(--color-text-tertiary)]">{c.session}</p><h1 className="mt-2 text-2xl font-semibold sm:text-4xl">{workout.name}</h1></div><div className="text-right"><p className="metric-number text-xl font-medium">{formatTime(elapsed)}</p>{rest > 0 && <p className="mt-1 text-xs font-semibold text-[var(--color-status-success)]">{c.rest} {formatTime(rest)}</p>}</div></div></header><main className="mobile-scroll safe-bottom min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5"><div className="mx-auto max-w-4xl">{cardio ? <CardioEditor metrics={metrics} copy={c} onChange={setMetrics} /> : exercise ? <StrengthEditor workout={workout} exercise={exercise} locale={locale} onRest={() => setRest(state.settings.restTimerSeconds)} /> : <ProductState kind="empty" compact title={c.noExercises} body={c.noExercisesBody} />} {!cardio && exercise && <div className="mt-6 flex gap-2"><Button variant="ghost" className="flex-1" disabled={exerciseIndex === 0} onClick={() => setExerciseIndex((value) => Math.max(0, value - 1))}><ArrowLeft className="h-4 w-4" />{t(locale, "previous")}</Button>{exerciseIndex < workout.exercises.length - 1 ? <Button className="flex-1" onClick={() => setExerciseIndex((value) => value + 1)}>{t(locale, "nextExercise")}<ArrowRight className="h-4 w-4" /></Button> : <Button className="flex-1" onClick={finish}><Check className="h-4 w-4" />{c.finish}</Button>}</div>}{cardio && <Button className="mt-6 w-full" onClick={finish}><Check className="h-4 w-4" />{c.finish}</Button>}<div className="mt-6 grid grid-cols-3 gap-2 border-t border-[var(--color-border-subtle)] pt-4"><Button variant="secondary" onClick={pauseResume}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}{paused ? c.resume : c.pause}</Button><Button variant="ghost" onClick={onExit}><X className="h-4 w-4" />{c.back}</Button><Button variant="ghost" onClick={cancel}><Trash2 className="h-4 w-4" />{c.cancel}</Button></div></div></main></div>
}

function StrengthEditor({ workout, exercise, locale, onRest }: { workout: WorkoutSession; exercise: Exercise; locale: Locale; onRest: () => void }) {
  const { dispatch } = useFitCore()
  const c = copy[locale]
  const progression = nextProgressionForExercise([workout], exercise.name)
  const media = findExerciseMedia(exercise.name)
  const update = (setId: string, weight: number, reps: number, rpe: number, done: boolean) => dispatch({ type: "updateWorkoutSet", workoutId: workout.id, exerciseId: exercise.id, setId, weight, reps, rpe, done })
  return <section><p className="text-xs font-semibold uppercase text-[var(--color-text-tertiary)]">{c.progression}</p><h2 className="mt-3 text-4xl font-semibold sm:text-6xl">{exercise.name}</h2><p className="mt-3 text-sm font-medium text-[var(--color-text-secondary)]">{progression}</p>{media && <ExerciseMediaGuide media={media} locale={locale} />}<div className="mt-6 grid grid-cols-[24px_1fr_1fr_1fr_48px] gap-2 text-center text-[0.6rem] font-semibold uppercase text-[var(--color-text-tertiary)]"><span>#</span><span>kg</span><span>{t(locale, "reps")}</span><span>RPE</span><span /></div><div className="mt-2 space-y-2">{exercise.sets.map((set, index) => <div key={set.id} className={`grid grid-cols-[24px_1fr_1fr_1fr_48px] items-center gap-2 rounded-lg border p-2 ${set.done ? "border-[var(--color-status-success)]/20 bg-[var(--color-status-success)]/[0.04]" : "border-[var(--color-border-subtle)] bg-[var(--color-surface-primary)]"}`}><span className="text-center text-xs text-[var(--color-text-tertiary)]">{index + 1}</span><Input className="h-12 px-1 text-center" type="number" value={set.weight} onChange={(event) => update(set.id, Number(event.target.value), set.reps, set.rpe, set.done)} /><Input className="h-12 px-1 text-center" type="number" value={set.reps} onChange={(event) => update(set.id, set.weight, Number(event.target.value), set.rpe, set.done)} /><select className="h-12 min-w-0 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-secondary)] px-1 text-center" value={set.rpe} onChange={(event) => update(set.id, set.weight, set.reps, Number(event.target.value), set.done)}>{[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((value) => <option key={value}>{value}</option>)}</select><button type="button" aria-label={`${c.sets} ${index + 1}`} onClick={() => { update(set.id, set.weight, set.reps, set.rpe, !set.done); if (!set.done) onRest() }} className={`h-12 rounded-lg ${set.done ? "bg-[var(--color-status-success)] text-black" : "bg-[var(--color-surface-interactive)] text-[var(--color-text-secondary)]"}`}>{set.done ? <Check className="mx-auto h-4 w-4" /> : <Dumbbell className="mx-auto h-4 w-4" />}</button></div>)}</div><button type="button" onClick={() => dispatch({ type: "addSetToExercise", workoutId: workout.id, exerciseId: exercise.id })} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--color-border-strong)] text-sm font-semibold text-[var(--color-text-secondary)]"><Plus className="h-4 w-4" />{t(locale, "addSet")}</button></section>
}

function CardioEditor({ metrics, copy: c, onChange }: { metrics: ActivityMetrics; copy: typeof copy.de | typeof copy.en | typeof copy.tr; onChange: (metrics: ActivityMetrics) => void }) {
  return <section><div className="grid grid-cols-2 gap-3"><MetricInput icon={Clock} label={c.duration} value={Math.round(metrics.durationSeconds / 60)} suffix="min" onChange={(value) => onChange({ ...metrics, durationSeconds: value * 60 })} /><MetricInput icon={Route} label={c.distance} value={metrics.distanceKm || 0} suffix="km" step="0.1" onChange={(value) => onChange({ ...metrics, distanceKm: value })} /><MetricInput icon={HeartPulse} label={c.heartRate} value={metrics.averageHeartRate || 0} suffix="bpm" onChange={(value) => onChange({ ...metrics, averageHeartRate: value })} /><MetricInput icon={Activity} label={c.calories} value={metrics.calories || 0} suffix="kcal" onChange={(value) => onChange({ ...metrics, calories: value })} /></div><label className="mt-5 block"><span className="text-xs font-semibold uppercase text-white/30">{c.effort} · RPE {metrics.perceivedExertion || 6}</span><input className="mt-4 w-full accent-[#d8d4cb]" type="range" min="1" max="10" step="1" value={metrics.perceivedExertion || 6} onChange={(event) => onChange({ ...metrics, perceivedExertion: Number(event.target.value) })} /></label></section>
}

function HistoryView({ workouts: rawWorkouts, copy: c, locale }: { workouts: WorkoutSession[]; copy: typeof copy.de | typeof copy.en | typeof copy.tr; locale: Locale }) {
  const workouts = rawWorkouts.map((workout) => ({ ...workout, name: localizedWorkoutName(workout, locale) }))
  if (!workouts.length) return <ProductState kind="empty" compact title={c.noHistory} body={c.noAuto} />
  return <section><p className="text-xs font-semibold uppercase text-white/28">{c.history}</p><div className="mt-3 divide-y divide-white/[0.075] border-y border-white/[0.08]">{workouts.map((workout) => {
    const summary = workoutSummary(workout)
    const actualDuration = Math.max(workout.elapsedSeconds || 0, workout.metrics?.durationSeconds || 0)
    const durationLabel = actualDuration >= 60 ? formatTime(actualDuration) : c.incomplete
    return <article key={workout.id} className="flex items-center gap-4 py-5"><span className="grid h-11 w-11 place-items-center rounded-lg bg-white/[0.045]"><ActivityIcon type={workout.activityType || "strength"} className="h-5 w-5 text-white/45" /></span><div className="min-w-0 flex-1"><h2 className="truncate font-semibold">{workout.name}</h2><p className="mt-1 text-xs text-white/34">{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(workout.endedAt || workout.createdAt))} · {durationLabel}</p></div><p className="text-right text-xs text-white/38">{workout.activityType === "strength" || !workout.activityType ? `${summary.sets} ${c.sets}` : `${workout.metrics?.distanceKm || 0} km`}</p></article>
  })}</div></section>
}

function buildCatalogTemplates(_locale: Locale): WorkoutTemplate[] {
  const createdAt = "2026-01-01T00:00:00.000Z"
  const strength = catalogStrengthTemplates.map((template) => ({ id: `catalog-${template.id}`, name: template.name, activityType: "strength" as const, type: template.type, durationMin: template.durationMin, favorite: false, source: "kryvio" as const, createdAt, updatedAt: createdAt, exercises: template.exercises.map((exercise, exerciseIndex) => ({ id: `${template.id}-ex-${exerciseIndex}`, name: exercise.name, muscle: exercise.muscle, equipment: exercise.equipment, prKg: exercise.prKg, sets: exercise.sets.map((set, setIndex) => ({ id: `${template.id}-set-${exerciseIndex}-${setIndex}`, weight: set[0], reps: set[1], rpe: set[2], done: false })) })) }))
  return [...strength,
    cardioTemplate("catalog-run-base", "Easy Run", "run", 35, "Cardio", createdAt),
    cardioTemplate("catalog-ride-base", "Aerobic Ride", "ride", 45, "Cardio", createdAt),
    cardioTemplate("catalog-mobility-base", "Recovery Mobility", "mobility", 10, "Mobility", createdAt),
  ]
}
function cardioTemplate(idValue: string, name: string, activityType: ActivityType, durationMin: number, type: WorkoutTemplate["type"], createdAt: string): WorkoutTemplate { return { id: idValue, name, activityType, type, durationMin, exercises: [], favorite: false, source: "kryvio", createdAt, updatedAt: createdAt } }
function activityTypeToWorkoutType(activityType: ActivityType): WorkoutTemplate["type"] { return activityType === "mobility" ? "Mobility" : activityType === "strength" ? "Full Body" : "Cardio" }
function activityLabel(type: ActivityType, c: typeof copy.de | typeof copy.en | typeof copy.tr) { return c[type] }
function ActivityIcon({ type, className }: { type: ActivityType; className?: string }) { const Icon = type === "ride" ? Bike : type === "run" ? Route : type === "strength" ? Dumbbell : Activity; return <Icon className={className} /> }
function IconAction({ icon: Icon, label, onClick, danger = false }: { icon: typeof Star; label: string; onClick: () => void; danger?: boolean }) { return <button onClick={onClick} title={label} aria-label={label} className={`grid h-12 w-12 place-items-center rounded-lg transition hover:bg-white/[0.06] ${danger ? "text-[#d88f89]" : "text-white/38 hover:text-white"}`}><Icon className="h-4 w-4" /></button> }
function Metric({ label, value }: { label: string; value: string }) { return <div className="border-l border-white/[0.08] py-4 first:border-l-0"><p className="text-[0.62rem] font-semibold uppercase text-white/28">{label}</p><p className="metric-number mt-2 text-lg font-medium">{value}</p></div> }
function MetricInput({ icon: Icon, label, value, suffix, step = "1", onChange }: { icon: typeof Clock; label: string; value: number; suffix: string; step?: string; onChange: (value: number) => void }) { return <label className="rounded-lg border border-white/[0.09] bg-[#101113] p-4"><span className="flex items-center gap-2 text-[0.62rem] font-semibold uppercase text-white/30"><Icon className="h-3.5 w-3.5" />{label}</span><span className="mt-3 flex items-baseline gap-2"><input className="metric-number min-w-0 flex-1 bg-transparent text-3xl font-medium outline-none" type="number" min="0" step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} /><span className="text-xs text-white/30">{suffix}</span></span></label> }
function formatTime(seconds: number) { return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.max(0, seconds % 60)).padStart(2, "0")}` }
function durationBucket(seconds: number) { if (seconds < 1200) return "under_20m"; if (seconds < 2700) return "20_45m"; if (seconds < 4500) return "45_75m"; return "75m_plus" }
