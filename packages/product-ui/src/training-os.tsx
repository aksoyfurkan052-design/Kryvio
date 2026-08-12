"use client"

import { useState, type ReactNode } from "react"
import { ArrowLeft, ArrowRight, Check, ChevronDown, Clock, Dumbbell, Loader2, RotateCcw, ShieldCheck } from "lucide-react"
import {
  diffTrainingPlans,
  formatNumber,
  localizedAdaptiveSessionName,
  type AdaptiveTrainingPlan,
  type ProductLocale,
  type TrainingConstraint,
  type TrainingMusclePriority,
  type TrainingProfile,
  type TrainingSetupDraft,
} from "@kryvio/core"

export type TrainingSetupAnswers = TrainingSetupDraft

const copy = {
  de: {
    setup: "Training einrichten", title: "Dein Plan soll zu deinem Alltag passen.", body: "Kryvio nutzt Ziel, Zeit, Equipment und Erfahrung. Belastung und Sicherheit werden mit festen, versionierten Regeln geprüft.",
    steps: ["Fokus", "Rahmen", "Erfahrung"], priority: "Was ist dir im Training jetzt am wichtigsten?", style: "Wie möchtest du trainieren?", schedule: "Wie viele Einheiten schaffst du realistisch?", duration: "Maximale Dauer", equipment: "Verfügbares Equipment", experience: "Trainingserfahrung", muscles: "Prioritäten (maximal 2)", session: "Einheitenstil", constraints: "Aktuelle Grenzen", back: "Zurück", next: "Weiter", preview: "Planvorschau erstellen", preparing: "Plan wird mit Regeln erstellt", confirm: "Plan bestätigen", change: "Antworten ändern", planPreview: "Planvorschau", planPreviewBody: "Noch nichts wurde gespeichert. Prüfe Umfang und Struktur vor der Bestätigung.", noSilent: "Dauerhafte Änderungen benötigen deine Bestätigung.", currentPlan: "Aktiver Plan", nextSession: "Nächste Einheit", weekly: "Wochenstruktur", progression: "Progression", planSettings: "Plan-Einstellungen", rebuild: "Training neu einrichten", unavailable: "Adaptives Training wartet auf die freigegebene Preview-Schema-Anwendung. Deine bestehenden Pläne und Sessions bleiben verfügbar.", sessions: "Einheiten pro Woche", min: "Min.", exercises: "Übungen", sets: "Arbeitssätze", starting: "Startschätzung", profile: "Profilbasiert", history: "Verlaufsbasiert", review: "Plan prüfen", why: "Warum dieser Plan?", source: "Versionierter Regelplan", error: "Der Plan konnte nicht erstellt werden. Versuche es erneut.",
    planChanges: "Planänderungen", noPlanChanges: "Keine strukturelle Änderung", splitChange: "Split", sessionChange: "Einheiten pro Woche", durationChange: "Gesamtdauer pro Woche", setChange: "Arbeitssätze pro Woche", affectedSessions: "Betroffene Einheiten",
    goals: { build_muscle: "Muskeln aufbauen", get_stronger: "Stärker werden", improve_endurance: "Ausdauer verbessern", fat_loss_performance: "Fett reduzieren und Leistung erhalten", recomposition: "Rekomposition", general_fitness: "Allgemeine Fitness", sport_performance: "Sportleistung" },
    styles: { let_kryvio_decide: "Kryvio entscheiden lassen", upper_lower: "Upper / Lower", full_body: "Ganzkörper", push_pull_legs: "Push / Pull / Legs", strength_focused: "Kraftfokus", hypertrophy_focused: "Hypertrophiefokus", mixed_strength_hypertrophy: "Kraft und Hypertrophie", running_endurance: "Laufen / Ausdauer", hybrid: "Hybrid" },
    equipmentLabels: { full_gym: "Vollständiges Gym", home_gym: "Home Gym", dumbbells: "Kurzhanteln", bands: "Bänder", bodyweight: "Körpergewicht", outdoor: "Outdoor", sport_specific: "Sportspezifisch" },
    experienceLabels: { new: "Neu", beginner: "Anfänger", intermediate: "Fortgeschritten", advanced: "Sehr erfahren" },
    muscleLabels: { chest: "Brust", back: "Rücken", shoulders: "Schultern", arms: "Arme", quads: "Quadrizeps", hamstrings: "Beinbeuger", glutes: "Gesäß", calves: "Waden", core: "Core", balanced: "Ausgewogen" },
    volumeLabels: { short_focused: "Kurz und fokussiert", balanced: "Ausgewogen", longer_volume: "Länger mit mehr Volumen" },
    constraintLabels: { limited_time: "Wenig Zeit", low_recovery: "Geringe Erholung", returning: "Wiedereinstieg", low_impact: "Niedrige Belastung", joint_sensitivity: "Gelenksensibilität", movement_exclusion: "Bewegung ausschließen" },
    days: "Bevorzugte Trainingstage", flexible: "Flexible Woche", dayLabels: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"], dayShort: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], movementExclusions: "Zu vermeidende Bewegungsmuster", safety: "Bei starken, neuen oder zunehmenden Beschwerden pausiere und hole professionelle Einschätzung ein.",
    movementLabels: { horizontal_push: "Horizontales Drücken", horizontal_pull: "Horizontales Ziehen", vertical_push: "Überkopfdrücken", vertical_pull: "Vertikales Ziehen", squat: "Kniebeuge", hinge: "Hüftbeuge", unilateral: "Einbeinige Bewegung", knee_flexion: "Kniebeugung", calf_raise: "Wadenheben", core: "Rumpf", running: "Laufen", cycling: "Radfahren" },
  },
  en: {
    setup: "Set up training", title: "Your plan should fit your life.", body: "Kryvio uses your goal, time, equipment and experience. Load and safety are checked with fixed, versioned rules.",
    steps: ["Focus", "Framework", "Experience"], priority: "What matters most in your training right now?", style: "How do you want to train?", schedule: "How many sessions can you realistically complete?", duration: "Maximum duration", equipment: "Available equipment", experience: "Training experience", muscles: "Priorities (maximum 2)", session: "Session preference", constraints: "Current constraints", back: "Back", next: "Continue", preview: "Build plan preview", preparing: "Building the plan with deterministic rules", confirm: "Confirm plan", change: "Change answers", planPreview: "Plan preview", planPreviewBody: "Nothing has been saved yet. Review the structure and volume before confirming.", noSilent: "Permanent changes require your confirmation.", currentPlan: "Active plan", nextSession: "Next session", weekly: "Weekly structure", progression: "Progression", planSettings: "Plan settings", rebuild: "Rebuild training setup", unavailable: "Adaptive training is waiting for the approved Preview schema application. Your existing plans and sessions remain available.", sessions: "sessions per week", min: "min", exercises: "exercises", sets: "working sets", starting: "Starting estimate", profile: "Profile based", history: "History informed", review: "Review plan", why: "Why this plan?", source: "Versioned rule-based plan", error: "The plan could not be created. Try again.",
    planChanges: "Plan changes", noPlanChanges: "No structural change", splitChange: "Split", sessionChange: "Sessions per week", durationChange: "Total weekly duration", setChange: "Working sets per week", affectedSessions: "Affected sessions",
    goals: { build_muscle: "Build muscle", get_stronger: "Get stronger", improve_endurance: "Improve endurance", fat_loss_performance: "Lose fat while maintaining performance", recomposition: "Recomposition", general_fitness: "General fitness", sport_performance: "Sport performance" },
    styles: { let_kryvio_decide: "Let Kryvio decide", upper_lower: "Upper / Lower", full_body: "Full Body", push_pull_legs: "Push / Pull / Legs", strength_focused: "Strength focused", hypertrophy_focused: "Hypertrophy focused", mixed_strength_hypertrophy: "Strength and hypertrophy", running_endurance: "Running / Endurance", hybrid: "Hybrid" },
    equipmentLabels: { full_gym: "Full gym", home_gym: "Home gym", dumbbells: "Dumbbells", bands: "Bands", bodyweight: "Bodyweight", outdoor: "Outdoor", sport_specific: "Sport specific" },
    experienceLabels: { new: "New", beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" },
    muscleLabels: { chest: "Chest", back: "Back", shoulders: "Shoulders", arms: "Arms", quads: "Quads", hamstrings: "Hamstrings", glutes: "Glutes", calves: "Calves", core: "Core", balanced: "Balanced" },
    volumeLabels: { short_focused: "Short and focused", balanced: "Balanced", longer_volume: "Longer with more volume" },
    constraintLabels: { limited_time: "Limited time", low_recovery: "Low recovery", returning: "Returning after a break", low_impact: "Low impact", joint_sensitivity: "Joint sensitivity", movement_exclusion: "Exclude a movement" },
    days: "Preferred training days", flexible: "Flexible week", dayLabels: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], dayShort: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], movementExclusions: "Movement patterns to avoid", safety: "Pause and seek professional assessment for severe, new, or worsening symptoms.",
    movementLabels: { horizontal_push: "Horizontal push", horizontal_pull: "Horizontal pull", vertical_push: "Overhead push", vertical_pull: "Vertical pull", squat: "Squat", hinge: "Hip hinge", unilateral: "Single-leg movement", knee_flexion: "Knee flexion", calf_raise: "Calf raise", core: "Core", running: "Running", cycling: "Cycling" },
  },
  tr: {
    setup: "Antrenmanı ayarla", title: "Planın hayatına uymalı.", body: "Kryvio hedefini, zamanını, ekipmanını ve deneyimini kullanır. Yük ve güvenlik sabit, sürümlenmiş kurallarla kontrol edilir.",
    steps: ["Odak", "Çerçeve", "Deneyim"], priority: "Şu anda antrenmanda en önemli hedefin nedir?", style: "Nasıl antrenman yapmak istiyorsun?", schedule: "Gerçekçi olarak kaç seans tamamlayabilirsin?", duration: "Maksimum süre", equipment: "Kullanılabilir ekipman", experience: "Antrenman deneyimi", muscles: "Öncelikler (en fazla 2)", session: "Seans tercihi", constraints: "Mevcut sınırlamalar", back: "Geri", next: "Devam", preview: "Plan önizlemesi oluştur", preparing: "Plan kurallarla hazırlanıyor", confirm: "Planı onayla", change: "Yanıtları değiştir", planPreview: "Plan önizlemesi", planPreviewBody: "Henüz hiçbir şey kaydedilmedi. Onaylamadan önce yapı ve hacmi kontrol et.", noSilent: "Kalıcı değişiklikler onayını gerektirir.", currentPlan: "Aktif plan", nextSession: "Sıradaki seans", weekly: "Haftalık yapı", progression: "İlerleme", planSettings: "Plan ayarları", rebuild: "Antrenman kurulumunu yenile", unavailable: "Adaptif antrenman, onaylanmış Preview şema uygulamasını bekliyor. Mevcut planların ve seansların kullanılabilir.", sessions: "haftalık seans", min: "dk", exercises: "egzersiz", sets: "çalışma seti", starting: "Başlangıç tahmini", profile: "Profile dayalı", history: "Geçmişe dayalı", review: "Planı incele", why: "Neden bu plan?", source: "Sürümlenmiş kural tabanlı plan", error: "Plan oluşturulamadı. Tekrar dene.",
    planChanges: "Plan değişiklikleri", noPlanChanges: "Yapısal değişiklik yok", splitChange: "Bölüm", sessionChange: "Haftalık seans", durationChange: "Toplam haftalık süre", setChange: "Haftalık çalışma seti", affectedSessions: "Etkilenen seanslar",
    goals: { build_muscle: "Kas geliştir", get_stronger: "Güçlen", improve_endurance: "Dayanıklılığı geliştir", fat_loss_performance: "Performansı koruyarak yağ azalt", recomposition: "Rekompozisyon", general_fitness: "Genel fitness", sport_performance: "Spor performansı" },
    styles: { let_kryvio_decide: "Kryvio karar versin", upper_lower: "Upper / Lower", full_body: "Tüm vücut", push_pull_legs: "Push / Pull / Legs", strength_focused: "Güç odaklı", hypertrophy_focused: "Hipertrofi odaklı", mixed_strength_hypertrophy: "Güç ve hipertrofi", running_endurance: "Koşu / Dayanıklılık", hybrid: "Hibrit" },
    equipmentLabels: { full_gym: "Tam spor salonu", home_gym: "Ev spor salonu", dumbbells: "Dambıl", bands: "Direnç bandı", bodyweight: "Vücut ağırlığı", outdoor: "Açık hava", sport_specific: "Spora özel" },
    experienceLabels: { new: "Yeni", beginner: "Başlangıç", intermediate: "Orta", advanced: "İleri" },
    muscleLabels: { chest: "Göğüs", back: "Sırt", shoulders: "Omuz", arms: "Kol", quads: "Ön bacak", hamstrings: "Arka bacak", glutes: "Kalça", calves: "Baldır", core: "Core", balanced: "Dengeli" },
    volumeLabels: { short_focused: "Kısa ve odaklı", balanced: "Dengeli", longer_volume: "Daha uzun ve hacimli" },
    constraintLabels: { limited_time: "Sınırlı zaman", low_recovery: "Düşük toparlanma", returning: "Aradan sonra dönüş", low_impact: "Düşük darbe", joint_sensitivity: "Eklem hassasiyeti", movement_exclusion: "Bir hareketi hariç tut" },
    days: "Tercih edilen antrenman günleri", flexible: "Esnek hafta", dayLabels: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"], dayShort: ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"], movementExclusions: "Kaçınılacak hareket kalıpları", safety: "Şiddetli, yeni veya artan şikayetlerde ara ver ve profesyonel değerlendirme al.",
    movementLabels: { horizontal_push: "Yatay itiş", horizontal_pull: "Yatay çekiş", vertical_push: "Baş üstü itiş", vertical_pull: "Dikey çekiş", squat: "Çömelme", hinge: "Kalça menteşesi", unilateral: "Tek taraflı hareket", knee_flexion: "Diz bükme", calf_raise: "Baldır kaldırma", core: "Core", running: "Koşu", cycling: "Bisiklet" },
  },
} as const

const goals = ["build_muscle", "get_stronger", "improve_endurance", "fat_loss_performance", "recomposition", "general_fitness", "sport_performance"] as const
const styles = ["let_kryvio_decide", "upper_lower", "full_body", "push_pull_legs", "strength_focused", "hypertrophy_focused", "mixed_strength_hypertrophy", "running_endurance", "hybrid"] as const
const equipment = ["full_gym", "home_gym", "dumbbells", "bands", "bodyweight", "outdoor", "sport_specific"] as const
const experiences = ["new", "beginner", "intermediate", "advanced"] as const
const muscles = ["chest", "back", "shoulders", "arms", "quads", "hamstrings", "glutes", "calves", "core", "balanced"] as const
const volumes = ["short_focused", "balanced", "longer_volume"] as const
const constraints = ["limited_time", "low_recovery", "returning", "low_impact", "joint_sensitivity", "movement_exclusion"] as const
const movementPatterns = ["horizontal_push", "horizontal_pull", "vertical_push", "vertical_pull", "squat", "hinge", "unilateral", "knee_flexion", "calf_raise", "core", "running", "cycling"] as const

export function defaultTrainingSetupAnswers(profile?: TrainingProfile | null): TrainingSetupAnswers {
  if (profile) return {
    primaryGoal: profile.primaryGoal, secondaryGoal: profile.secondaryGoal, preferredStyle: profile.preferredStyle,
    sessionsPerWeek: profile.sessionsPerWeek, flexibleSchedule: profile.flexibleSchedule, preferredDays: [...profile.preferredDays],
    sessionDurationMin: profile.sessionDurationMin, equipment: [...profile.equipment], experience: profile.experience,
    musclePriorities: [...profile.musclePriorities], movementPreferences: [...profile.movementPreferences], movementExclusions: [...profile.movementExclusions],
    constraints: [...profile.constraints], recoveryTolerance: profile.recoveryTolerance, volumePreference: profile.volumePreference,
    progressionPreference: profile.progressionPreference, source: profile.source === "onboarding" ? "training_setup" : "user_review",
  }
  return {
    primaryGoal: "general_fitness", secondaryGoal: "none", preferredStyle: "let_kryvio_decide",
    sessionsPerWeek: 3, flexibleSchedule: true, preferredDays: [], sessionDurationMin: 45,
    equipment: ["bodyweight"], experience: "beginner", musclePriorities: ["balanced"],
    movementPreferences: [], movementExclusions: [], constraints: [], recoveryTolerance: "standard",
    volumePreference: "balanced", progressionPreference: "simple", source: "training_setup",
  }
}

export function TrainingSetupFlow({ locale, initial, currentPlan = null, initialStep = 0, busy = false, error = "", canSkip = false, onPreview, onConfirm, onCancel, onSkip, onDraftChange }: {
  locale: ProductLocale
  initial?: TrainingSetupAnswers
  currentPlan?: AdaptiveTrainingPlan | null
  initialStep?: 0 | 1 | 2
  busy?: boolean
  error?: string
  canSkip?: boolean
  onPreview: (answers: TrainingSetupAnswers) => Promise<AdaptiveTrainingPlan>
  onConfirm: (answers: TrainingSetupAnswers, preview: AdaptiveTrainingPlan) => void | Promise<void>
  onCancel?: () => void
  onSkip?: () => void | Promise<void>
  onDraftChange?: (answers: TrainingSetupAnswers, step: 0 | 1 | 2, phase: "questions" | "preview") => void
}) {
  const c = copy[locale]
  const [answers, setAnswers] = useState(() => initial ?? defaultTrainingSetupAnswers())
  const [step, setStep] = useState<0 | 1 | 2>(initialStep)
  const [preview, setPreview] = useState<AdaptiveTrainingPlan | null>(null)
  const [localError, setLocalError] = useState("")
  const update = <K extends keyof TrainingSetupAnswers>(key: K, value: TrainingSetupAnswers[K]) => {
    setAnswers((current) => {
      const next = { ...current, [key]: value }
      onDraftChange?.(next, step, "questions")
      return next
    })
    setPreview(null)
    setLocalError("")
  }
  const updateSchedule = (preferredDays: number[], flexibleSchedule: boolean) => {
    setAnswers((current) => {
      const next = { ...current, preferredDays, flexibleSchedule }
      onDraftChange?.(next, step, "questions")
      return next
    })
    setPreview(null)
    setLocalError("")
  }
  const updateSessionsPerWeek = (sessionsPerWeek: TrainingSetupAnswers["sessionsPerWeek"]) => {
    setAnswers((current) => {
      const next = {
        ...current,
        sessionsPerWeek,
        preferredDays: current.preferredDays.slice(0, sessionsPerWeek),
      }
      onDraftChange?.(next, step, "questions")
      return next
    })
    setPreview(null)
    setLocalError("")
  }
  const updateConstraints = (values: TrainingConstraint[]) => {
    setAnswers((current) => {
      const next = { ...current, constraints: values, movementExclusions: values.includes("movement_exclusion") ? current.movementExclusions : [] }
      onDraftChange?.(next, step, "questions")
      return next
    })
    setPreview(null)
    setLocalError("")
  }
  const moveToStep = (next: 0 | 1 | 2) => { setStep(next); onDraftChange?.(answers, next, "questions") }
  const buildPreview = async () => {
    if (busy) return
    setLocalError("")
    try { onDraftChange?.(answers, step, "preview"); setPreview(await onPreview(answers)) } catch { setLocalError(c.error) }
  }
  if (preview) return <TrainingPlanPreview locale={locale} plan={preview} previousPlan={currentPlan} body={c.planPreviewBody} actions={<><button type="button" onClick={() => { setPreview(null); onDraftChange?.(answers, 2, "questions") }} disabled={busy}>{c.change}</button><button type="button" onClick={() => void onConfirm(answers, preview)} disabled={busy}>{busy ? <Loader2 className="spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}{c.confirm}</button></>} />

  return <section className="kui-training-setup" aria-labelledby="training-setup-title" aria-busy={busy}>
    <header><p>{c.setup}</p><h1 id="training-setup-title">{c.title}</h1><span>{c.body}</span></header>
    <nav aria-label={c.setup}>{c.steps.map((label, index) => <span key={label} className={index === step ? "is-active" : index < step ? "is-complete" : ""} aria-current={index === step ? "step" : undefined}><i aria-hidden="true" />{label}</span>)}</nav>
    <div className="kui-training-fields">
      {step === 0 && <><Choice label={c.priority} value={answers.primaryGoal} options={goals.map((value) => ({ value, label: c.goals[value] }))} onChange={(value) => update("primaryGoal", value as TrainingSetupAnswers["primaryGoal"])} /><Choice label={c.style} value={answers.preferredStyle} options={styles.map((value) => ({ value, label: c.styles[value] }))} onChange={(value) => update("preferredStyle", value as TrainingSetupAnswers["preferredStyle"])} /></>}
      {step === 1 && <><Choice label={c.schedule} value={String(answers.sessionsPerWeek)} options={[2, 3, 4, 5].map((value) => ({ value: String(value), label: String(value) }))} onChange={(value) => updateSessionsPerWeek(Number(value) as TrainingSetupAnswers["sessionsPerWeek"])} /><PreferredDays label={c.days} flexibleLabel={c.flexible} dayLabels={c.dayLabels} dayShort={c.dayShort} values={answers.preferredDays} flexible={answers.flexibleSchedule} maximum={answers.sessionsPerWeek} onChange={updateSchedule} /><label className="kui-training-range"><span>{c.duration}</span><strong>{answers.sessionDurationMin} {c.min}</strong><input type="range" min="20" max="90" step="5" value={answers.sessionDurationMin} aria-valuetext={`${answers.sessionDurationMin} ${c.min}`} onChange={(event) => update("sessionDurationMin", Number(event.target.value))} /></label><MultiChoice label={c.equipment} values={answers.equipment} maximum={7} options={equipment.map((value) => ({ value, label: c.equipmentLabels[value] }))} onChange={(values) => update("equipment", values as TrainingSetupAnswers["equipment"])} /></>}
      {step === 2 && <><Choice label={c.experience} value={answers.experience} options={experiences.map((value) => ({ value, label: c.experienceLabels[value] }))} onChange={(value) => update("experience", value as TrainingSetupAnswers["experience"])} /><MultiChoice label={c.muscles} values={answers.musclePriorities} maximum={2} exclusive="balanced" options={muscles.map((value) => ({ value, label: c.muscleLabels[value] }))} onChange={(values) => update("musclePriorities", values as TrainingMusclePriority[])} /><Choice label={c.session} value={answers.volumePreference} options={volumes.map((value) => ({ value, label: c.volumeLabels[value] }))} onChange={(value) => update("volumePreference", value as TrainingSetupAnswers["volumePreference"])} /><MultiChoice label={c.constraints} values={answers.constraints} minimum={0} maximum={6} options={constraints.map((value) => ({ value, label: c.constraintLabels[value] }))} onChange={(values) => updateConstraints(values as TrainingConstraint[])} />{answers.constraints.includes("movement_exclusion") && <><MultiChoice label={c.movementExclusions} values={answers.movementExclusions} minimum={0} maximum={12} options={movementPatterns.map((value) => ({ value, label: c.movementLabels[value] }))} onChange={(values) => update("movementExclusions", values as TrainingSetupAnswers["movementExclusions"])} /><p className="kui-training-safety" role="note">{c.safety}</p></>}</>}
    </div>
    {(error || localError) && <p className="kui-training-error" role="alert">{error || localError}</p>}
    {canSkip && onSkip && <button type="button" className="kui-training-skip" onClick={() => void onSkip()} disabled={busy}>{trainingSkipLabel(locale)}</button>}
    <footer>{step > 0 || onCancel ? <button type="button" onClick={() => step > 0 ? moveToStep((step - 1) as 0 | 1) : onCancel?.()} disabled={busy}><ArrowLeft aria-hidden="true" />{c.back}</button> : <span />}{step < 2 ? <button type="button" onClick={() => moveToStep((step + 1) as 1 | 2)} disabled={step === 1 && !answers.flexibleSchedule && !answers.preferredDays.length}>{c.next}<ArrowRight aria-hidden="true" /></button> : <button type="button" onClick={() => void buildPreview()} disabled={busy || !answers.equipment.length || !answers.musclePriorities.length || (answers.constraints.includes("movement_exclusion") && !answers.movementExclusions.length)}>{busy ? <Loader2 className="spin" aria-hidden="true" /> : null}{busy ? c.preparing : c.preview}</button>}</footer>
  </section>
}

export function AdaptiveTrainingHome({ locale, plan, onStart, onReview, onRebuild }: { locale: ProductLocale; plan: AdaptiveTrainingPlan; onStart?: (session: AdaptiveTrainingPlan["sessions"][number]) => void; onReview?: () => void; onRebuild?: () => void }) {
  const c = copy[locale]
  const next = plan.sessions[0]
  const sets = next?.exercises.reduce((sum, exercise) => sum + exercise.sets, 0) ?? 0
  return <section className="kui-training-home" aria-labelledby="adaptive-training-title"><header><div><p>{c.currentPlan}</p><h2 id="adaptive-training-title">{splitLabel(plan.split, locale)}</h2><span>{plan.sessionsPerWeek} {c.sessions} · {confidenceLabel(plan.confidence, c)}</span></div>{onRebuild && <button type="button" onClick={onRebuild}><RotateCcw aria-hidden="true" />{c.rebuild}</button>}</header>{next && <div className="kui-training-next"><div><small>{c.nextSession}</small><strong>{localizedAdaptiveSessionName(next.nameKey, locale)}</strong><span><Clock aria-hidden="true" />{next.estimatedDurationMin} {c.min} · {next.exercises.length} {c.exercises} · {sets} {c.sets}</span></div>{onStart && <button type="button" onClick={() => onStart(next)}><Dumbbell aria-hidden="true" />{c.nextSession}</button>}</div>}<div className="kui-training-week"><p>{c.weekly}</p>{plan.sessions.map((session) => <div key={session.id}><span>{session.dayIndex}</span><strong>{localizedAdaptiveSessionName(session.nameKey, locale)}</strong><small>{session.estimatedDurationMin} {c.min}</small></div>)}</div><details><summary>{c.why}<ChevronDown aria-hidden="true" /></summary><p>{c.source}. {c.noSilent}</p></details>{onReview && <button type="button" className="kui-training-review" onClick={onReview}>{c.review}<ArrowRight aria-hidden="true" /></button>}</section>
}

export function AdaptiveTrainingUnavailable({ locale }: { locale: ProductLocale }) {
  const c = copy[locale]
  return <p className="kui-training-unavailable" role="status"><ShieldCheck aria-hidden="true" />{c.unavailable}</p>
}

export function TrainingPlanPreview({ locale, plan, previousPlan = null, body, actions }: { locale: ProductLocale; plan: AdaptiveTrainingPlan; previousPlan?: AdaptiveTrainingPlan | null; body?: string; actions?: ReactNode }) {
  const c = copy[locale]
  const diff = previousPlan ? diffTrainingPlans(previousPlan, plan) : null
  const hasDiff = Boolean(diff && (diff.splitChanged || diff.sessionsChanged || diff.durationDeltaMin || diff.weeklySetDelta || diff.affectedSessionIds.length))
  return <section className="kui-training-preview" aria-labelledby="training-plan-preview-title"><header><p>{c.planPreview}</p><h1 id="training-plan-preview-title">{splitLabel(plan.split, locale)}</h1><span>{body ?? c.noSilent}</span></header><div className="kui-training-preview-summary"><span>{plan.sessionsPerWeek}<small>{c.sessions}</small></span><span>{formatNumber(plan.sessions.reduce((sum, session) => sum + session.exercises.reduce((sets, exercise) => sets + exercise.sets, 0), 0), locale)}<small>{c.sets}</small></span><span>{confidenceLabel(plan.confidence, c)}<small>{c.source}</small></span></div>{diff && <section className="kui-training-plan-diff" aria-labelledby="training-plan-diff-title"><h2 id="training-plan-diff-title">{c.planChanges}</h2>{hasDiff ? <dl>{diff.splitChanged && <div><dt>{c.splitChange}</dt><dd>{splitLabel(previousPlan!.split, locale)} <ArrowRight aria-hidden="true" /> {splitLabel(plan.split, locale)}</dd></div>}<PlanDelta label={c.sessionChange} value={diff.sessionsChanged} locale={locale} /><PlanDelta label={c.durationChange} value={diff.durationDeltaMin} suffix={` ${c.min}`} locale={locale} /><PlanDelta label={c.setChange} value={diff.weeklySetDelta} locale={locale} />{diff.affectedSessionIds.length > 0 && <div><dt>{c.affectedSessions}</dt><dd>{formatNumber(diff.affectedSessionIds.length, locale)}</dd></div>}</dl> : <p>{c.noPlanChanges}</p>}</section>}<div className="kui-training-preview-list">{plan.sessions.map((session) => <article key={session.id}><span>{session.dayIndex}</span><div><strong>{localizedAdaptiveSessionName(session.nameKey, locale)}</strong><small>{session.estimatedDurationMin} {c.min} · {session.exercises.length} {c.exercises}</small></div></article>)}</div>{actions && <footer>{actions}</footer>}</section>
}

function PlanDelta({ label, value, suffix = "", locale }: { label: string; value: number; suffix?: string; locale: ProductLocale }) {
  if (value === 0) return null
  return <div><dt>{label}</dt><dd>{value > 0 ? "+" : ""}{formatNumber(value, locale)}{suffix}</dd></div>
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void }) { return <fieldset className="kui-training-choice"><legend>{label}</legend><div>{options.map((option) => <button key={option.value} type="button" aria-pressed={option.value === value} className={option.value === value ? "is-selected" : ""} onClick={() => onChange(option.value)}>{option.value === value && <Check aria-hidden="true" />}{option.label}</button>)}</div></fieldset> }

function MultiChoice({ label, values, options, maximum, minimum = 1, exclusive, onChange }: { label: string; values: readonly string[]; options: Array<{ value: string; label: string }>; maximum: number; minimum?: number; exclusive?: string; onChange: (values: string[]) => void }) { return <fieldset className="kui-training-choice"><legend>{label}</legend><div>{options.map((option) => { const selected = values.includes(option.value); return <button key={option.value} type="button" aria-pressed={selected} className={selected ? "is-selected" : ""} onClick={() => { if (selected) { if (values.length > minimum) onChange(values.filter((value) => value !== option.value)); return } if (option.value === exclusive) { onChange([option.value]); return } const withoutExclusive = values.filter((value) => value !== exclusive); if (withoutExclusive.length < maximum) onChange([...withoutExclusive, option.value]) }}>{selected && <Check aria-hidden="true" />}{option.label}</button> })}</div></fieldset> }

function PreferredDays({ label, flexibleLabel, dayLabels, dayShort, values, flexible, maximum, onChange }: { label: string; flexibleLabel: string; dayLabels: readonly string[]; dayShort: readonly string[]; values: number[]; flexible: boolean; maximum: number; onChange: (values: number[], flexible: boolean) => void }) {
  return <fieldset className="kui-training-choice kui-training-days"><legend>{label}</legend><div><button type="button" aria-pressed={flexible} className={flexible ? "is-selected" : ""} onClick={() => onChange([], true)}>{flexible && <Check aria-hidden="true" />}{flexibleLabel}</button>{dayLabels.map((day, index) => { const value = index + 1; const selected = values.includes(value); return <button key={day} type="button" aria-label={day} aria-pressed={selected} className={selected ? "is-selected" : ""} onClick={() => onChange(selected ? values.filter((item) => item !== value) : values.length < maximum ? [...values, value].sort() : values, false)}>{selected && <Check aria-hidden="true" />}{dayShort[index]}</button> })}</div></fieldset>
}

function confidenceLabel(value: AdaptiveTrainingPlan["confidence"], c: typeof copy.de | typeof copy.en | typeof copy.tr) { return value === "history_informed" ? c.history : value === "profile_based" ? c.profile : c.starting }
function trainingSkipLabel(locale: ProductLocale) { return locale === "de" ? "Vorhandenen Plan behalten" : locale === "tr" ? "Mevcut planı koru" : "Keep existing plan" }
function splitLabel(value: AdaptiveTrainingPlan["split"], locale: ProductLocale) { const labels = { de: { full_body: "Ganzkörper", upper_lower: "Upper / Lower", push_pull_legs: "Push / Pull / Legs", hybrid: "Hybrid", endurance: "Ausdauer" }, en: { full_body: "Full Body", upper_lower: "Upper / Lower", push_pull_legs: "Push / Pull / Legs", hybrid: "Hybrid", endurance: "Endurance" }, tr: { full_body: "Tüm vücut", upper_lower: "Upper / Lower", push_pull_legs: "Push / Pull / Legs", hybrid: "Hibrit", endurance: "Dayanıklılık" } } as const; return labels[locale][value] }
