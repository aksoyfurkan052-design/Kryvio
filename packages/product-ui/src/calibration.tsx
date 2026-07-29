"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ArrowLeft, ArrowRight, Bell, Check, Clock3, Dumbbell, HeartPulse, Plus, ShieldCheck, Target, Trash2, Utensils } from "lucide-react"
import {
  calculateOnboardingTargets,
  formatSupplementDose,
  normalizeSupplementDose,
  validateOnboardingDraft,
  validateOnboardingStep,
  type OnboardingDraft,
  type ProductLocale,
  type SupplementDoseUnit,
  type SupplementRoutineDraft,
  type SupplementTemplateKey,
} from "@kryvio/core"
import { TitaniumLogo } from "./product-ui"
import { KryvioGlyph } from "./icons"

const allergies = ["milk", "egg", "peanut", "tree_nuts", "soy", "gluten", "fish", "shellfish", "sesame"] as const
const phases = ["goal", "body", "training", "recovery", "nutrition", "supplements", "review"] as const

const copy = {
  de: {
    calibration: "Coach-Kalibrierung", continue: "Weiter", back: "Zurück", finish: "Ersten Plan erstellen", optional: "Optional", required: "Für deinen ersten Plan",
    titles: ["Was soll sich verändern?", "Dein Ausgangspunkt", "Wie trainierst du?", "Wie sieht dein Alltag aus?", "Wie isst du?", "Supplements & Erinnerungen", "Dein Startplan"],
    bodies: ["Kryvio richtet Training und Ernährung an einem klaren Ziel aus.", "Diese Angaben werden nur für Energie- und Trainingsschätzungen genutzt.", "Der Starterplan muss in deinen echten Alltag passen.", "Schlaf und Tagesstruktur bestimmen, wie Kryvio später personalisiert.", "Allergien und Präferenzen filtern Vorschläge, garantieren aber keine Allergenfreiheit.", "Du bestimmst Name, Menge und Uhrzeit. Kryvio empfiehlt keine Dosierungen.", "Alle Werte sind Startschätzungen und lernen mit deinen echten Daten."],
    consent: "Ich willige ausdrücklich ein, dass Kryvio meine Fitness-, Ernährungs- und Körperdaten verarbeitet, um personalisierte Analysen und Ziele zu berechnen. Diese Einwilligung kann ich jederzeit in den Einstellungen widerrufen.",
    nonMedical: "Kryvio liefert allgemeine Fitness- und Erholungsinformationen. Die App stellt keine Diagnose, behandelt keine Erkrankungen oder Verletzungen und ersetzt keine professionelle medizinische Beratung. Bei starken, neuen, anhaltenden oder sich verschlechternden Beschwerden solltest du das Training pausieren und medizinisches Fachpersonal kontaktieren.",
    consentTitle: "Ausdrückliche Einwilligung", name: "Name", goal: "Ziel", deadline: "Zeitraum in Wochen", age: "Alter", ageRequirement: "Die Closed Beta ist aktuell für Personen ab 18 Jahren.", sex: "Geschlecht", male: "Männlich", female: "Weiblich", other: "Andere / keine Angabe", height: "Größe (cm)", weight: "Gewicht (kg)", targetWeight: "Zielgewicht (kg)", activity: "Alltagsaktivität", experience: "Trainingserfahrung (Monate)", days: "Trainingstage pro Woche", split: "Bevorzugter Plan", equipment: "Equipment", minutes: "Zeit pro Training (Minuten)", limits: "Trainingslimits oder Beschwerden", sleep: "Schlafziel (Stunden)", bedtime: "Übliche Schlafenszeit", wake: "Übliche Aufstehzeit", structure: "Tagesstruktur", diet: "Ernährungsform", meals: "Mahlzeiten pro Tag", cooking: "Zeit zum Kochen (Minuten)", dislikes: "Lebensmittel, die du nicht magst", allergy: "Allergien & Unverträglichkeiten", reminderConsent: "Lokale tägliche Erinnerungen erlauben", reminderBody: "Keine Gesundheitswerte stehen in der Benachrichtigung.", addCustom: "Eigenes Supplement", amount: "Eigene Menge", unit: "Einheit", time: "Uhrzeit", noDose: "Kryvio schlägt keine Dosierung vor.", calories: "Kalorien", protein: "Protein", carbs: "Kohlenhydrate", fat: "Fett", starter: "Starter-Training", first: "Erste Aktion", firstBody: "30-Sekunden-Check-in durchführen", error: "Kalibrierung konnte nicht gespeichert werden.", validation: "Bitte prüfe die Pflichtangaben in diesem Schritt.", presets: { creatine: "Kreatin", vitamin_d: "Vitamin D", protein_powder: "Proteinpulver", custom: "Eigenes Supplement" },
  },
  en: {
    calibration: "Coach calibration", continue: "Continue", back: "Back", finish: "Create first plan", optional: "Optional", required: "For your first plan",
    titles: ["What should change?", "Your starting point", "How do you train?", "What does your day look like?", "How do you eat?", "Supplements & reminders", "Your starter plan"],
    bodies: ["Kryvio aligns training and nutrition to one clear goal.", "These details are used only for energy and training estimates.", "Your starter plan has to fit your real life.", "Sleep and daily structure guide later personalization.", "Allergies and preferences filter suggestions but never guarantee allergen safety.", "You set the name, amount, and time. Kryvio does not recommend doses.", "All values are starting estimates and learn from your real data."],
    consent: "I expressly consent to Kryvio processing my fitness, nutrition, and body data to calculate personalized analyses and goals. I can withdraw this consent at any time in Settings.",
    nonMedical: "Kryvio provides general fitness and recovery information. The app does not diagnose or treat diseases or injuries and does not replace professional medical advice. For severe, new, persistent, or worsening symptoms, pause training and contact a medical professional.",
    consentTitle: "Explicit consent", name: "Name", goal: "Goal", deadline: "Timeline in weeks", age: "Age", ageRequirement: "The closed beta is currently available to people aged 18 and over.", sex: "Sex", male: "Male", female: "Female", other: "Other / prefer not to say", height: "Height (cm)", weight: "Weight (kg)", targetWeight: "Target weight (kg)", activity: "Daily activity", experience: "Training experience (months)", days: "Training days per week", split: "Preferred plan", equipment: "Equipment", minutes: "Time per workout (minutes)", limits: "Training limits or discomfort", sleep: "Sleep target (hours)", bedtime: "Usual bedtime", wake: "Usual wake time", structure: "Day structure", diet: "Diet", meals: "Meals per day", cooking: "Cooking time (minutes)", dislikes: "Foods you dislike", allergy: "Allergies & intolerances", reminderConsent: "Allow local daily reminders", reminderBody: "No health values appear in notifications.", addCustom: "Custom supplement", amount: "Your amount", unit: "Unit", time: "Time", noDose: "Kryvio does not suggest a dose.", calories: "Calories", protein: "Protein", carbs: "Carbs", fat: "Fat", starter: "Starter training", first: "First action", firstBody: "Complete the 30-second check-in", error: "Calibration could not be saved.", validation: "Please check the required details in this step.", presets: { creatine: "Creatine", vitamin_d: "Vitamin D", protein_powder: "Protein powder", custom: "Custom supplement" },
  },
  tr: {
    calibration: "Koç kalibrasyonu", continue: "Devam", back: "Geri", finish: "İlk planı oluştur", optional: "İsteğe bağlı", required: "İlk planın için",
    titles: ["Ne değişsin?", "Başlangıç noktan", "Nasıl antrenman yapıyorsun?", "Günün nasıl geçiyor?", "Nasıl besleniyorsun?", "Takviyeler ve hatırlatıcılar", "Başlangıç planın"],
    bodies: ["Kryvio antrenman ve beslenmeyi tek bir hedefe göre düzenler.", "Bu bilgiler yalnızca enerji ve antrenman tahminleri için kullanılır.", "Başlangıç planın gerçek hayatına uymalıdır.", "Uyku ve günlük yapı sonraki kişiselleştirmeyi yönlendirir.", "Alerjiler ve tercihler önerileri filtreler ancak güvenliği garanti etmez.", "Adı, miktarı ve saati sen belirlersin. Kryvio doz önermez.", "Tüm değerler başlangıç tahminidir ve gerçek verilerinle öğrenir."],
    consent: "Kryvio'nun kişiselleştirilmiş analizler ve hedefler hesaplamak için fitness, beslenme ve vücut verilerimi işlemesine açıkça izin veriyorum. Bu izni Ayarlar'dan istediğim zaman geri çekebilirim.",
    nonMedical: "Kryvio genel fitness ve toparlanma bilgileri sunar. Uygulama hastalık veya yaralanma tanısı koymaz, bunları tedavi etmez ve profesyonel tıbbi danışmanlığın yerini almaz. Şiddetli, yeni, kalıcı veya kötüleşen şikayetlerde antrenmana ara verip sağlık uzmanına başvurmalısın.",
    consentTitle: "Açık rıza", name: "Ad", goal: "Hedef", deadline: "Hafta olarak süre", age: "Yaş", ageRequirement: "Kapalı beta şu anda 18 yaş ve üzeri kişiler içindir.", sex: "Cinsiyet", male: "Erkek", female: "Kadın", other: "Diğer / belirtmek istemiyorum", height: "Boy (cm)", weight: "Kilo (kg)", targetWeight: "Hedef kilo (kg)", activity: "Günlük hareket", experience: "Antrenman deneyimi (ay)", days: "Haftalık antrenman günü", split: "Tercih edilen plan", equipment: "Ekipman", minutes: "Antrenman süresi (dakika)", limits: "Antrenman kısıtları veya rahatsızlık", sleep: "Uyku hedefi (saat)", bedtime: "Genel yatış saati", wake: "Genel kalkış saati", structure: "Günlük düzen", diet: "Beslenme biçimi", meals: "Günlük öğün", cooking: "Yemek hazırlama süresi (dakika)", dislikes: "Sevmediğin yiyecekler", allergy: "Alerji ve intoleranslar", reminderConsent: "Yerel günlük hatırlatıcılara izin ver", reminderBody: "Bildirimlerde sağlık değeri bulunmaz.", addCustom: "Özel takviye", amount: "Kendi miktarın", unit: "Birim", time: "Saat", noDose: "Kryvio doz önermez.", calories: "Kalori", protein: "Protein", carbs: "Karbonhidrat", fat: "Yağ", starter: "Başlangıç antrenmanı", first: "İlk eylem", firstBody: "30 saniyelik check-in'i tamamla", error: "Kalibrasyon kaydedilemedi.", validation: "Lütfen bu adımdaki zorunlu bilgileri kontrol et.", presets: { creatine: "Kreatin", vitamin_d: "D Vitamini", protein_powder: "Protein tozu", custom: "Özel takviye" },
  },
} as const

export function CalibrationFlow({ locale, initial, initialStep = 0, busy = false, error = "", onDraftChange, onProgressChange, onComplete }: { locale: ProductLocale; initial: OnboardingDraft; initialStep?: number; busy?: boolean; error?: string; onDraftChange?: (draft: OnboardingDraft) => void; onProgressChange?: (draft: OnboardingDraft, step: number) => void; onComplete: (draft: OnboardingDraft) => void }) {
  const c = copy[locale]
  const [step, setStep] = useState(Math.min(phases.length - 1, Math.max(0, initialStep)))
  const [draft, setDraft] = useState(initial)
  const [validationError, setValidationError] = useState("")
  const fieldsRef = useRef<HTMLDivElement>(null)
  const targets = useMemo(() => calculateOnboardingTargets(draft), [draft])
  useEffect(() => onDraftChange?.(draft), [draft, onDraftChange])
  useEffect(() => onProgressChange?.(draft, step), [draft, onProgressChange, step])
  const set = <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => {
    setValidationError("")
    setDraft((current) => ({ ...current, [key]: value }))
  }
  const next = () => {
    setValidationError("")
    if (step < phases.length - 1) {
      if (validateOnboardingStep(draft, step).length > 0 || (step === 5 && !supplementsValid)) {
        setValidationError(c.validation)
        focusFirstInvalidField(fieldsRef.current)
        return
      }
      setStep((value) => value + 1)
      return
    }
    const validation = validateOnboardingDraft(draft)
    if (!validation.valid) {
      setStep(validation.firstInvalidStep)
      setValidationError(c.validation)
      focusFirstInvalidField(fieldsRef.current)
      return
    }
    onComplete(draft)
  }
  const createSupplement = (templateKey: SupplementTemplateKey): SupplementRoutineDraft => ({ id: crypto.randomUUID(), templateKey, name: c.presets[templateKey], doseLabel: "", doseAmount: null, doseUnit: templateKey === "vitamin_d" ? "mcg" : "g", reminderTime: "15:00", reminderEnabled: false, active: true })
  const preset = (templateKey: Exclude<SupplementTemplateKey, "custom">) => {
    const existing = draft.supplements.find((item) => item.templateKey === templateKey)
    set("supplements", existing ? draft.supplements.filter((item) => item.id !== existing.id) : [...draft.supplements, createSupplement(templateKey)])
  }
  const addCustom = () => set("supplements", [...draft.supplements, createSupplement("custom")])
  const updateSupplement = (id: string, patch: Partial<SupplementRoutineDraft>) => set("supplements", draft.supplements.map((item) => item.id === id ? updateDoseLabel({ ...item, ...patch }) : item))
  const supplementsValid = draft.supplements.every((item) => normalizeSupplementDose(item.doseAmount, item.doseUnit) !== null)
  const valid = step === phases.length - 1 || ((step !== 5 || supplementsValid) && validateOnboardingStep(draft, step).length === 0)

  return <main className="kui-calibration-shell">
    <div className="kui-calibration-frame">
      <header className="kui-calibration-head"><TitaniumLogo /><span>{c.calibration} {step + 1}/{phases.length}</span></header>
      <div className="kui-calibration-progress"><i style={{ width: `${((step + 1) / phases.length) * 100}%` }} /></div>
      <section className="kui-calibration-content">
        <div className="kui-calibration-title"><p><PhaseIcon step={step} />{step === phases.length - 1 ? c.required : step > 1 ? c.optional : c.required}</p><h1>{c.titles[step]}</h1><span>{c.bodies[step]}</span></div>
        <div className="kui-calibration-fields" ref={fieldsRef}>
          {step === 0 && <>
            <Field label={c.name}><input value={draft.name} maxLength={80} autoComplete="name" onChange={(event) => set("name", event.target.value)} /></Field>
            <Field label={c.goal}><select value={draft.goal} onChange={(event) => set("goal", event.target.value as OnboardingDraft["goal"])}><option value="Fettabbau">Fat loss</option><option value="Muskelaufbau">Muscle gain</option><option value="Recomp">Recomposition</option><option value="Performance">Performance</option><option value="Gewicht halten">Maintain weight</option></select></Field>
            <Field label={c.deadline}><input type="number" min="4" max="104" value={draft.goalDeadlineWeeks} onChange={(event) => set("goalDeadlineWeeks", Number(event.target.value))} /></Field>
            <label className="kui-health-consent"><input type="checkbox" checked={draft.healthDataConsent} onChange={(event) => set("healthDataConsent", event.target.checked)} /><span><ShieldCheck /><b>{c.consentTitle}</b><small>{c.consent}</small></span></label>
            <aside className="kui-onboarding-safety" role="note"><ShieldCheck /><p>{c.nonMedical}</p></aside>
          </>}
          {step === 1 && <div className="kui-field-grid"><Field label={c.age}><input type="number" min="18" max="90" aria-invalid={draft.age < 18 || draft.age > 90} value={draft.age} onChange={(event) => set("age", Number(event.target.value))} />{draft.age < 18 && <small className="kui-field-error">{c.ageRequirement}</small>}</Field><Field label={c.sex}><select value={draft.sex} onChange={(event) => set("sex", event.target.value as OnboardingDraft["sex"])}><option value="male">{c.male}</option><option value="female">{c.female}</option><option value="other">{c.other}</option></select></Field><Field label={c.height}><input type="number" min="120" max="230" value={draft.heightCm} onChange={(event) => set("heightCm", Number(event.target.value))} /></Field><Field label={c.weight}><input type="number" min="35" max="300" step="0.1" value={draft.weightKg} onChange={(event) => set("weightKg", Number(event.target.value))} /></Field><Field label={c.targetWeight}><input type="number" min="35" max="300" step="0.1" value={draft.targetWeightKg} onChange={(event) => set("targetWeightKg", Number(event.target.value))} /></Field></div>}
          {step === 2 && <div className="kui-field-grid"><Field label={c.activity}><select value={draft.activityLevel} onChange={(event) => set("activityLevel", event.target.value as OnboardingDraft["activityLevel"])}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="athlete">Athlete</option></select></Field><Field label={c.experience}><input type="number" min="0" max="600" value={draft.trainingExperienceMonths} onChange={(event) => set("trainingExperienceMonths", Number(event.target.value))} /></Field><Field label={c.days}><input type="number" min="1" max="7" value={draft.trainingDaysPerWeek} onChange={(event) => set("trainingDaysPerWeek", Number(event.target.value))} /></Field><Field label={c.split}><select value={draft.preferredSplit} onChange={(event) => set("preferredSplit", event.target.value as OnboardingDraft["preferredSplit"])}>{["Full Body", "Push Pull Legs", "Upper Lower", "Strength", "Hybrid", "Home"].map((value) => <option key={value}>{value}</option>)}</select></Field><Field label={c.equipment}><select value={draft.equipmentAccess} onChange={(event) => set("equipmentAccess", event.target.value as OnboardingDraft["equipmentAccess"])}>{["Gym", "Home", "Dumbbells", "Bodyweight", "Mixed"].map((value) => <option key={value}>{value}</option>)}</select></Field><Field label={c.minutes}><input type="number" min="10" max="240" step="5" value={draft.trainingMinutes} onChange={(event) => set("trainingMinutes", Number(event.target.value))} /></Field><Field label={c.limits} wide><textarea value={draft.limitations} maxLength={500} onChange={(event) => set("limitations", event.target.value)} /></Field></div>}
          {step === 3 && <div className="kui-field-grid"><Field label={c.sleep}><input type="number" min="5" max="12" step="0.5" value={draft.sleepGoalHours} onChange={(event) => set("sleepGoalHours", Number(event.target.value))} /></Field><Field label={c.bedtime}><input type="time" value={draft.bedtime} onChange={(event) => set("bedtime", event.target.value)} /></Field><Field label={c.wake}><input type="time" value={draft.wakeTime} onChange={(event) => set("wakeTime", event.target.value)} /></Field><Field label={c.structure}><select value={draft.dayStructure} onChange={(event) => set("dayStructure", event.target.value as OnboardingDraft["dayStructure"])}><option value="sedentary">Desk / seated</option><option value="mixed">Mixed</option><option value="active">Active</option><option value="shift">Shift work</option></select></Field></div>}
          {step === 4 && <><div className="kui-field-grid"><Field label={c.diet}><select value={draft.dietPreference} onChange={(event) => set("dietPreference", event.target.value as OnboardingDraft["dietPreference"])}>{["normal", "halal", "vegetarian", "vegan", "highProtein", "custom"].map((value) => <option key={value}>{value}</option>)}</select></Field><Field label={c.meals}><input type="number" min="1" max="8" value={draft.mealsPerDay} onChange={(event) => set("mealsPerDay", Number(event.target.value))} /></Field><Field label={c.cooking}><input type="number" min="0" max="180" step="5" value={draft.cookingMinutes} onChange={(event) => set("cookingMinutes", Number(event.target.value))} /></Field><Field label={c.dislikes} wide><textarea value={draft.foodDislikes} maxLength={500} onChange={(event) => set("foodDislikes", event.target.value)} /></Field></div><fieldset className="kui-calibration-allergies"><legend>{c.allergy}</legend>{allergies.map((item) => <label key={item}><input type="checkbox" checked={draft.foodAllergies.includes(item)} onChange={() => set("foodAllergies", draft.foodAllergies.includes(item) ? draft.foodAllergies.filter((key) => key !== item) : [...draft.foodAllergies, item])} />{item.replace("_", " ")}</label>)}</fieldset></>}
          {step === 5 && <>
            <div className="kui-supplement-presets">{(["creatine", "vitamin_d", "protein_powder"] as const).map((key) => <button className={draft.supplements.some((item) => item.templateKey === key) ? "active" : ""} type="button" onClick={() => preset(key)} key={key}><KryvioGlyph name={key === "creatine" ? "creatine" : key === "vitamin_d" ? "vitaminD" : "proteinPowder"} size={20} />{c.presets[key]}{draft.supplements.some((item) => item.templateKey === key) && <Check />}</button>)}<button type="button" onClick={addCustom}><Plus />{c.addCustom}</button></div>
            <label className="kui-consent-row"><span><Bell /><b>{c.reminderConsent}</b><small>{c.reminderBody}</small></span><input type="checkbox" checked={draft.reminderConsent} onChange={(event) => set("reminderConsent", event.target.checked)} /></label>
            <div className="kui-onboarding-supplements">{draft.supplements.map((item) => <article key={item.id}><div><KryvioGlyph name="supplement" size={22} /><input aria-label={c.addCustom} value={item.name} onChange={(event) => updateSupplement(item.id, { name: event.target.value })} /><button type="button" aria-label="Remove" onClick={() => set("supplements", draft.supplements.filter((value) => value.id !== item.id))}><Trash2 /></button></div><div><Field label={c.amount}><input type="number" inputMode="decimal" min="0.001" max="100000" step={item.doseUnit === "g" ? "0.1" : "1"} value={item.doseAmount ?? ""} onChange={(event) => updateSupplement(item.id, { doseAmount: event.target.value === "" ? null : Number(event.target.value) })} /></Field><Field label={c.unit}><select value={item.doseUnit} onChange={(event) => updateSupplement(item.id, { doseUnit: event.target.value as SupplementDoseUnit })}><option value="mg">mg</option><option value="g">g</option><option value="mcg">mcg</option></select></Field><Field label={c.time}><input type="time" value={item.reminderTime} onChange={(event) => updateSupplement(item.id, { reminderTime: event.target.value })} /></Field><label className="kui-inline-check"><span>{c.reminderConsent}</span><input type="checkbox" disabled={!draft.reminderConsent} checked={draft.reminderConsent && item.reminderEnabled} onChange={(event) => updateSupplement(item.id, { reminderEnabled: event.target.checked })} /></label><small className="kui-dose-note">{c.noDose}</small></div></article>)}</div>
          </>}
          {step === 6 && <div className="kui-calibration-review"><div className="kui-review-metrics"><Metric label={c.calories} value={`${targets.caloriesTarget} kcal`} /><Metric label={c.protein} value={`${targets.proteinTarget} g`} /><Metric label={c.carbs} value={`${targets.carbsTarget} g`} /><Metric label={c.fat} value={`${targets.fatTarget} g`} /></div><div className="kui-review-lines"><span><Dumbbell /><b>{c.starter}</b><small>{draft.preferredSplit} · {draft.trainingDaysPerWeek}x · {draft.trainingMinutes} min</small></span><span><HeartPulse /><b>{c.first}</b><small>{c.firstBody}</small></span><span><ShieldCheck /><b>{draft.supplements.length} Supplements</b><small>{draft.reminderConsent ? c.reminderConsent : c.noDose}</small></span></div></div>}
        </div>
      </section>
      {(validationError || error) && <p className="kui-calibration-error" role="alert" aria-live="assertive">{validationError || error || c.error}</p>}
      <footer className="kui-calibration-actions"><button type="button" className="kui-secondary" disabled={step === 0 || busy} onClick={() => setStep((value) => Math.max(0, value - 1))}><ArrowLeft />{c.back}</button><button type="button" className="kui-primary" disabled={busy} aria-invalid={!valid || undefined} onClick={next}>{step === phases.length - 1 ? c.finish : c.continue}<ArrowRight /></button></footer>
    </div>
  </main>
}

function updateDoseLabel(item: SupplementRoutineDraft): SupplementRoutineDraft {
  return { ...item, doseLabel: formatSupplementDose(item.doseAmount, item.doseUnit) }
}

function Field({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) { return <label className={wide ? "kui-field-wide" : ""}><span>{label}</span>{children}</label> }
function Metric({ label, value }: { label: string; value: string }) { return <span><small>{label}</small><strong>{value}</strong></span> }
function PhaseIcon({ step }: { step: number }) { return step === 0 ? <Target /> : step === 2 ? <Dumbbell /> : step === 4 ? <Utensils /> : step === 5 ? <KryvioGlyph name="supplement" size={20} /> : step === 6 ? <Check /> : step === 3 ? <Clock3 /> : <HeartPulse /> }

function focusFirstInvalidField(container: HTMLDivElement | null) {
  window.requestAnimationFrame(() => {
    const invalid = container?.querySelector<HTMLElement>("input:invalid, select:invalid, textarea:invalid")
    const first = invalid ?? container?.querySelector<HTMLElement>("input, select, textarea, button")
    first?.focus()
  })
}
