"use client"

import { useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  Apple,
  Bean,
  Beef,
  Check,
  ChevronDown,
  Drumstick,
  Droplets,
  Egg,
  Fish,
  Info,
  Loader2,
  Milk,
  Pill,
  RefreshCw,
  Sprout,
  Trash2,
  Utensils,
  Wheat,
} from "lucide-react"
import {
  updateFoodReviewGrams,
  updateFoodReviewName,
  updateFoodReviewProfile,
  hasUsableNutritionData,
  formatNumber,
  parseNutritionDecimal,
  type FoodReviewDraft,
  type FoodVisual,
  type MealCoachFeedback,
  type MealCompositionInsight,
  type MicroNutrientKey,
  type NutrientAmounts,
  type NutrientKey,
  type NutritionToday,
  type ProductLocale,
} from "@kryvio/core"
import { NutrientIcon } from "./nutrition-intelligence"
import { AiSafetyNotice } from "./trust"

const labels = {
  de: {
    review: "Mahlzeit prüfen", amount: "Menge", per100: "Werte pro 100 g", macros: "Makronährstoffe", otherNutrients: "Weitere Nährwerte", micros: "Mikronährstoffe",
    calories: "Kalorien", protein: "Protein", carbs: "Kohlenhydrate", fat: "Fett", fiber: "Ballaststoffe", sugar: "Zucker", salt: "Salz",
    remaining: "Nach dieser Mahlzeit offen", proteinOpen: "Protein offen", caloriesOpen: "kcal offen", source: "Nährwertquelle", quality: "Datenqualität", updated: "Datenstand",
    verified: "Geprüft", good: "Gut", limited: "Begrenzt", user_entered: "Manuell", correct: "Werte korrigieren", details: "Details anzeigen",
    closeDetails: "Details schließen", save: "Mahlzeit speichern", invalidAmount: "Menge muss zwischen 1 und 3000 g liegen.",
    rematch: "Neue Nährwertquelle suchen", manualValues: "Werte selbst eintragen", matchRequired: "Nährwertquelle erforderlich", nameChanged: "Der Name wurde geändert. Ordne vor dem Speichern eine neue Nährwertquelle zu.", referenceMissing: "Für dieses Lebensmittel fehlen verlässliche Nährwerte. Suche eine Quelle oder trage die Werte pro 100 g selbst ein.", remove: "Lebensmittel entfernen",
    unavailable: "Nicht verfügbar", confidence: "Abdeckung", success: "Mahlzeit gespeichert", score: "Fit für dein heutiges Ziel", noScore: "Noch nicht genug verlässliche Nährwerte für einen Score.", foodName: "Lebensmittelname", done: "Fertig", illustrative: "Illustratives Bild",
  },
  en: {
    review: "Review meal", amount: "Amount", per100: "Values per 100 g", macros: "Macronutrients", otherNutrients: "Additional nutrients", micros: "Micronutrients",
    calories: "Calories", protein: "Protein", carbs: "Carbohydrates", fat: "Fat", fiber: "Fiber", sugar: "Sugar", salt: "Salt",
    remaining: "Remaining after this meal", proteinOpen: "protein remaining", caloriesOpen: "kcal remaining", source: "Nutrition source", quality: "Data quality", updated: "Data date",
    verified: "Verified", good: "Good", limited: "Limited", user_entered: "Manual", correct: "Correct values", details: "Show details",
    closeDetails: "Hide details", save: "Save meal", invalidAmount: "Amount must be between 1 and 3000 g.",
    rematch: "Find a new nutrition source", manualValues: "Enter values manually", matchRequired: "Nutrition source required", nameChanged: "The name changed. Match a new nutrition source before saving.", referenceMissing: "Reliable nutrition values are missing for this food. Find a source or enter values per 100 g.", remove: "Remove food",
    unavailable: "Unavailable", confidence: "Coverage", success: "Meal saved", score: "Fit for today's target", noScore: "Not enough reliable nutrition data for a score yet.", foodName: "Food name", done: "Done", illustrative: "Illustrative image",
  },
  tr: {
    review: "Öğünü kontrol et", amount: "Miktar", per100: "100 g başına değerler", macros: "Makro besinler", otherNutrients: "Ek besinler", micros: "Mikro besinler",
    calories: "Kalori", protein: "Protein", carbs: "Karbonhidrat", fat: "Yağ", fiber: "Lif", sugar: "Şeker", salt: "Tuz",
    remaining: "Bu öğünden sonra kalan", proteinOpen: "protein kaldı", caloriesOpen: "kcal kaldı", source: "Besin kaynağı", quality: "Veri kalitesi", updated: "Veri tarihi",
    verified: "Doğrulandı", good: "İyi", limited: "Sınırlı", user_entered: "Manuel", correct: "Değerleri düzelt", details: "Ayrıntıları göster",
    closeDetails: "Ayrıntıları gizle", save: "Öğünü kaydet", invalidAmount: "Miktar 1 ile 3000 g arasında olmalı.",
    rematch: "Yeni besin kaynağı bul", manualValues: "Değerleri elle gir", matchRequired: "Besin kaynağı gerekli", nameChanged: "Ad değiştirildi. Kaydetmeden önce yeni bir besin kaynağı eşleştir.", referenceMissing: "Bu yiyecek için güvenilir besin değerleri eksik. Bir kaynak bul veya 100 g değerlerini elle gir.", remove: "Yiyeceği kaldır",
    unavailable: "Mevcut değil", confidence: "Kapsam", success: "Öğün kaydedildi", score: "Bugünkü hedefe uyum", noScore: "Puan için henüz yeterli güvenilir besin verisi yok.", foodName: "Yiyecek adı", done: "Bitti", illustrative: "Temsili görsel",
  },
} as const

const microUnits: Record<MicroNutrientKey, string> = {
  calcium: "mg",
  iron: "mg",
  magnesium: "mg",
  potassium: "mg",
  zinc: "mg",
  vitaminD: "µg",
  vitaminB12: "µg",
  omega3: "g",
}

const microNames: Record<ProductLocale, Record<MicroNutrientKey, string>> = {
  de: { calcium: "Calcium", iron: "Eisen", magnesium: "Magnesium", potassium: "Kalium", zinc: "Zink", vitaminD: "Vitamin D", vitaminB12: "Vitamin B12", omega3: "Omega-3" },
  en: { calcium: "Calcium", iron: "Iron", magnesium: "Magnesium", potassium: "Potassium", zinc: "Zinc", vitaminD: "Vitamin D", vitaminB12: "Vitamin B12", omega3: "Omega-3" },
  tr: { calcium: "Kalsiyum", iron: "Demir", magnesium: "Magnezyum", potassium: "Potasyum", zinc: "Çinko", vitaminD: "D Vitamini", vitaminB12: "B12 Vitamini", omega3: "Omega-3" },
}

export function FoodReviewSheet({ locale, drafts, nutritionToday, busy = false, allowStoredReference = false, aiGenerated = false, clarification, onDrafts, onAnswer, onSave, onRematch, onRemove }: {
  locale: ProductLocale
  drafts: FoodReviewDraft[]
  nutritionToday: NutritionToday
  busy?: boolean
  allowStoredReference?: boolean
  aiGenerated?: boolean
  clarification?: { question: string; options: string[] } | null
  onDrafts: (drafts: FoodReviewDraft[]) => void
  onAnswer?: (answer: string) => void
  onSave: () => void
  onRematch?: (index: number, name: string) => void
  onRemove?: (index: number) => void
}) {
  const c = labels[locale]
  const [details, setDetails] = useState(false)
  const mealTotals = useMemo(() => sumDrafts(drafts), [drafts])
  const proteinRemaining = Math.max(0, nutritionToday.remaining.protein - mealTotals.protein)
  const caloriesRemaining = Math.max(0, nutritionToday.remaining.calories - mealTotals.calories)
  const invalidName = drafts.some((draft) => normalized(draft.name) !== normalized(draft.originalName) && !draft.profile.referenceToken)
  const missingReference = !allowStoredReference && drafts.some(needsReference)
  const invalidAmount = drafts.some((draft) => draft.grams < 1 || draft.grams > 3000)

  const update = (index: number, draft: FoodReviewDraft) => onDrafts(drafts.map((item, itemIndex) => itemIndex === index ? draft : item))
  return <section className="kui-food-review">
    <header className="kui-food-review-head"><div><small>{c.review}</small><strong>{formatNumber(mealTotals.calories, locale)} kcal</strong></div><div><span>{c.remaining}</span><b>{formatNumber(proteinRemaining, locale)} g {c.proteinOpen}</b><em>{formatNumber(caloriesRemaining, locale)} {c.caloriesOpen}</em></div></header>
    {aiGenerated && <AiSafetyNotice locale={locale} compact />}
    {clarification && <FoodClarificationControl locale={locale} clarification={clarification} busy={busy} onAnswer={(answer) => onAnswer?.(answer)} />}
    <div className="kui-food-items">{drafts.map((draft, index) => {
      const nameChanged = normalized(draft.name) !== normalized(draft.originalName) && !draft.profile.referenceToken
      const referenceMissing = !allowStoredReference && !nameChanged && needsReference(draft)
      return <article className="kui-food-item" key={`${draft.id}-${index}`}>
        <div className="kui-food-identity"><FoodVisualThumb visual={draft.profile.visual} name={draft.name} locale={locale} /><div className="kui-food-copy"><div className="kui-food-name"><input aria-label={c.foodName} value={draft.name} onChange={(event) => update(index, updateFoodReviewName(draft, event.target.value))} />{drafts.length > 1 && <button type="button" title={c.remove} aria-label={c.remove} onClick={() => onRemove ? onRemove(index) : onDrafts(drafts.filter((_, itemIndex) => itemIndex !== index))}><Trash2 /></button>}</div>{draft.evidence && <small className={`kui-food-evidence kui-evidence-${draft.evidence}`}>{evidenceLabels[locale][draft.evidence]}</small>}</div></div>
        {nameChanged && <div className="kui-food-warning"><AlertTriangle /><span>{c.nameChanged}</span>{onRematch && <button type="button" onClick={() => onRematch(index, draft.name)}><RefreshCw />{c.rematch}</button>}</div>}
        {referenceMissing && <div className="kui-food-warning"><AlertTriangle /><span>{c.referenceMissing}</span><div>{onRematch && <button type="button" onClick={() => onRematch(index, draft.name)}><RefreshCw />{c.rematch}</button>}<button type="button" onClick={() => setDetails(true)}><Pill />{c.manualValues}</button></div></div>}
        <div className="kui-amount-row"><DecimalField locale={locale} label={c.amount} value={draft.grams} unit="g" min={1} max={3000} onChange={(value) => update(index, updateFoodReviewGrams(draft, value))} /><div className="kui-source"><small>{c.source}</small><strong>{referenceMissing ? c.matchRequired : draft.profile.sourceLabel}</strong><span>{c.quality}: {c[draft.profile.quality]}{draft.profile.dataAge ? ` · ${c.updated}: ${draft.profile.dataAge}` : ""}{draft.profile.visual?.licenseLabel ? ` · ${draft.profile.visual.licenseLabel}` : ""}</span></div></div>
        <MacroGrid totals={draft.totals} availableNutrients={draft.profile.availableNutrients} locale={locale} />
        <button className="kui-detail-toggle" type="button" aria-expanded={details} onClick={() => setDetails((value) => !value)}><ChevronDown />{details ? c.closeDetails : c.details}</button>
        {details && <div className="kui-nutrient-details"><section><h4>{c.otherNutrients}</h4><AdditionalNutrientRows totals={draft.totals} availableNutrients={draft.profile.availableNutrients} locale={locale} /></section><section><h4>{c.micros}</h4><MicroRows draft={draft} locale={locale} /></section><CorrectionEditor draft={draft} locale={locale} onChange={(value) => update(index, value)} /></div>}
      </article>
    })}</div>
    {invalidAmount && <p className="kui-food-error"><AlertTriangle />{c.invalidAmount}</p>}
    <button className="kui-primary kui-full" type="button" disabled={busy || invalidAmount || invalidName || missingReference || !drafts.length} onClick={onSave}>{busy ? <Loader2 className="kui-spin" /> : <Check />}{c.save}</button>
  </section>
}

export function MealFeedbackPanel({ locale, feedback, onClose }: { locale: ProductLocale; feedback: MealCoachFeedback; onClose?: () => void }) {
  const c = labels[locale]
  return <section className="kui-meal-feedback" aria-live="polite"><div className="kui-feedback-mark"><Check /></div><small>{c.success}</small><h2>{feedback.score === null ? c.noScore : `${formatNumber(feedback.score, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10 · ${c.score}`}</h2><p>{feedback.headline}</p><div className="kui-feedback-gaps"><span><NutrientIcon nutrient="protein" /><b>{formatNumber(feedback.proteinRemaining, locale)} g</b><small>{c.proteinOpen}</small></span><span><NutrientIcon nutrient="calories" /><b>{formatNumber(feedback.caloriesRemaining, locale)}</b><small>{c.caloriesOpen}</small></span></div>{feedback.suggestion && <div className="kui-feedback-suggestion"><Sprout /><span>{feedback.suggestion}</span></div>}<AiSafetyNotice locale={locale} compact />{onClose && <button className="kui-primary kui-full" type="button" onClick={onClose}><Check />{c.done}</button>}</section>
}

export function FoodClarificationControl({ locale, clarification, busy = false, onAnswer }: { locale: ProductLocale; clarification: { question: string; options: string[] }; busy?: boolean; onAnswer: (answer: string) => void }) {
  const [custom, setCustom] = useState(false)
  const [amount, setAmount] = useState("")
  return <div className="kui-clarification"><strong>{clarification.question}</strong><div>{clarification.options.map((option) => <button key={option} type="button" disabled={busy} onClick={() => isCustomOption(option) ? setCustom(true) : onAnswer(option)}>{option}</button>)}</div>{custom && <div className="kui-custom-amount"><DecimalInput value={amount} onChange={setAmount} placeholder={clarificationCopy[locale].amount} /><button type="button" disabled={busy || !validCustomAmount(amount)} onClick={() => onAnswer(String(parseNutritionDecimal(amount)))}><Check />{clarificationCopy[locale].apply}</button></div>}</div>
}

export function MealCompositionPanel({ locale, dishName, insights }: { locale: ProductLocale; dishName?: string; insights: MealCompositionInsight[] }) {
  if (!dishName && !insights.length) return null
  const copy = compositionLabels[locale]
  return <section className="kui-composition" aria-live="polite"><div><span><Utensils /></span><p><small>{copy.label}</small><strong>{dishName || copy.meal}</strong></p></div>{insights.length > 0 && <ul>{insights.map((insight) => <li className={`kui-composition-${insight.tone}`} key={insight.key}><i />{insight.message}</li>)}</ul>}</section>
}

export function FoodVisualThumb({ visual, name, locale = "en", className = "" }: { visual?: FoodVisual; name: string; locale?: ProductLocale; className?: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [visual?.src])
  const Icon = visualIcon(visual?.category)
  return <span className={`kui-food-visual ${className}`.trim()}>{visual?.src && !failed ? <img src={visual.src} alt={name} loading="lazy" onError={() => setFailed(true)} /> : <Icon aria-hidden="true" />}{visual?.illustrative && <small aria-label={labels[locale].illustrative}>AI</small>}</span>
}

function MacroGrid({ totals, availableNutrients, locale }: { totals: NutrientAmounts; availableNutrients: NutrientKey[]; locale: ProductLocale }) {
  const c = labels[locale]
  const value = (key: NutrientKey, amount: number) => availableNutrients.includes(key) ? formatNumber(amount, locale) : null
  return <div className="kui-macro-grid"><Macro nutrient="calories" label={c.calories} value={value("calories", totals.calories)} unit="kcal" unavailable={c.unavailable} /><Macro nutrient="protein" label={c.protein} value={value("protein", totals.protein)} unit="g" unavailable={c.unavailable} /><Macro nutrient="carbs" label={c.carbs} value={value("carbs", totals.carbs)} unit="g" unavailable={c.unavailable} /><Macro nutrient="fat" label={c.fat} value={value("fat", totals.fat)} unit="g" unavailable={c.unavailable} /><Macro nutrient="fiber" label={c.fiber} value={value("fiber", totals.fiber)} unit="g" unavailable={c.unavailable} /></div>
}

function Macro({ nutrient, label, value, unit, unavailable }: { nutrient: NutrientKey; label: string; value: string | null; unit: string; unavailable: string }) {
  return <div><NutrientIcon nutrient={nutrient} size={22} /><span>{label}</span><strong title={value === null ? unavailable : undefined}>{value === null ? "—" : value}{value !== null && <small>{unit}</small>}</strong></div>
}

function AdditionalNutrientRows({ totals, availableNutrients, locale }: { totals: NutrientAmounts; availableNutrients: NutrientKey[]; locale: ProductLocale }) {
  const c = labels[locale]
  const value = (key: NutrientKey, amount: number) => availableNutrients.includes(key) ? `${formatNumber(amount, locale)} g` : c.unavailable
  return <dl className="kui-nutrient-rows"><Row nutrient="sugar" label={c.sugar} value={value("sugar", totals.sugar)} /><Row nutrient="salt" label={c.salt} value={value("salt", totals.salt)} /></dl>
}

function MicroRows({ draft, locale }: { draft: FoodReviewDraft; locale: ProductLocale }) {
  const c = labels[locale]
  const available = (Object.keys(microUnits) as MicroNutrientKey[]).filter((key) => draft.profile.availableNutrients.includes(key))
  if (!available.length) return <p className="kui-unavailable"><Info />{c.unavailable}</p>
  return <dl className="kui-nutrient-rows">{available.map((key) => {
    const measured = Object.prototype.hasOwnProperty.call(draft.totals.micros, key)
    const value = measured ? `${formatNumber(Number(draft.totals.micros[key]), locale)} ${microUnits[key]}` : c.unavailable
    return <Row key={key} nutrient={key} label={microNames[locale][key]} value={value} />
  })}</dl>
}

function CorrectionEditor({ draft, locale, onChange }: { draft: FoodReviewDraft; locale: ProductLocale; onChange: (draft: FoodReviewDraft) => void }) {
  const c = labels[locale]
  const [open, setOpen] = useState(false)
  const update = (key: keyof Omit<NutrientAmounts, "micros">, value: number) => onChange(updateFoodReviewProfile(draft, { ...draft.profile.per100g, [key]: value }, key))
  return <section className="kui-correction"><button type="button" onClick={() => setOpen((value) => !value)}><RefreshCw />{c.correct}</button>{open && <div><p>{c.per100}</p><div className="kui-correction-grid"><DecimalField locale={locale} label="kcal" value={draft.profile.per100g.calories} min={0} max={3000} onChange={(value) => update("calories", value)} /><DecimalField locale={locale} label="P" unit="g" value={draft.profile.per100g.protein} min={0} max={100} onChange={(value) => update("protein", value)} /><DecimalField locale={locale} label="C" unit="g" value={draft.profile.per100g.carbs} min={0} max={100} onChange={(value) => update("carbs", value)} /><DecimalField locale={locale} label="F" unit="g" value={draft.profile.per100g.fat} min={0} max={100} onChange={(value) => update("fat", value)} /><DecimalField locale={locale} label={c.fiber} unit="g" value={draft.profile.per100g.fiber} min={0} max={100} onChange={(value) => update("fiber", value)} /><DecimalField locale={locale} label={c.sugar} unit="g" value={draft.profile.per100g.sugar} min={0} max={100} onChange={(value) => update("sugar", value)} /><DecimalField locale={locale} label={c.salt} unit="g" value={draft.profile.per100g.salt} min={0} max={100} onChange={(value) => update("salt", value)} /></div></div>}</section>
}

function DecimalField({ label, value, unit, locale, min, max, onChange }: { label: string; value: number; unit?: string; locale: ProductLocale; min: number; max: number; onChange: (value: number) => void }) {
  const [text, setText] = useState(formatDecimal(value, locale))
  useEffect(() => setText(formatDecimal(value, locale)), [locale, value])
  const handle = (next: string) => {
    setText(next)
    const parsed = parseNutritionDecimal(next)
    if (parsed !== null && parsed >= min && parsed <= max) onChange(parsed)
  }
  const commit = () => {
    const parsed = parseNutritionDecimal(text)
    if (parsed === null) { setText(formatDecimal(value, locale)); return }
    const clamped = Math.min(max, Math.max(min, parsed))
    setText(formatDecimal(clamped, locale)); onChange(clamped)
  }
  return <label className="kui-decimal"><span>{label}</span><span><input inputMode="decimal" value={text} onChange={(event) => handle(event.target.value)} onBlur={commit} />{unit && <i>{unit}</i>}</span></label>
}

function DecimalInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label><input inputMode="decimal" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(event) => { const next = event.target.value; if (!next || /^\d{0,4}(?:[.,]\d?)?$/.test(next)) onChange(next) }} /><span>g</span></label>
}

function isCustomOption(value: string) {
  return /custom|eigene|özel|ozel/i.test(value)
}

function validCustomAmount(value: string) {
  const parsed = parseNutritionDecimal(value)
  return parsed !== null && parsed >= 1 && parsed <= 3000
}

function visualIcon(category?: FoodVisual["category"]) {
  if (category === "grain") return Wheat
  if (category === "vegetable") return Sprout
  if (category === "fruit") return Apple
  if (category === "legume") return Bean
  if (["oil", "drink"].includes(category || "")) return Droplets
  if (category === "meat") return Beef
  if (category === "poultry") return Drumstick
  if (category === "fish") return Fish
  if (category === "dairy") return Milk
  if (category === "egg") return Egg
  if (category === "supplement") return Pill
  return Utensils
}

function Row({ nutrient, label, value }: { nutrient?: NutrientKey; label: string; value: string }) { return <div><dt>{nutrient && <NutrientIcon nutrient={nutrient} size={20} />}{label}</dt><dd>{value}</dd></div> }
function sumDrafts(drafts: FoodReviewDraft[]): NutrientAmounts {
  const empty: NutrientAmounts = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, salt: 0, micros: {} }
  return drafts.reduce<NutrientAmounts>((sum, draft) => ({
    calories: sum.calories + draft.totals.calories,
    protein: sum.protein + draft.totals.protein,
    carbs: sum.carbs + draft.totals.carbs,
    fat: sum.fat + draft.totals.fat,
    fiber: sum.fiber + draft.totals.fiber,
    sugar: sum.sugar + draft.totals.sugar,
    salt: sum.salt + draft.totals.salt,
    micros: Object.fromEntries(Object.keys({ ...sum.micros, ...draft.totals.micros }).map((key) => [key, Number(sum.micros[key as MicroNutrientKey] ?? 0) + Number(draft.totals.micros[key as MicroNutrientKey] ?? 0)])),
  }), empty)
}
function formatDecimal(value: number, locale: ProductLocale) { return formatNumber(value, locale, { useGrouping: false, maximumFractionDigits: 1 }) }
function normalized(value: string) { return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim() }
function needsReference(draft: FoodReviewDraft) {
  if (!hasUsableNutritionData(draft.profile)) return true
  return !draft.profile.referenceToken && !["user_entered", "user_corrected"].includes(draft.profile.source)
}

const clarificationCopy = {
  de: { amount: "Eigene Menge", apply: "Übernehmen" },
  en: { amount: "Custom amount", apply: "Apply" },
  tr: { amount: "Özel miktar", apply: "Uygula" },
} as const

const compositionLabels = {
  de: { label: "Erkannte Mahlzeit", meal: "Mahlzeit" },
  en: { label: "Detected meal", meal: "Meal" },
  tr: { label: "Algılanan öğün", meal: "Öğün" },
} as const

const evidenceLabels = {
  de: { visible: "Im Foto sichtbar", likely_hidden: "Noch unbestätigt", user_confirmed: "Von dir bestätigt" },
  en: { visible: "Visible in photo", likely_hidden: "Not confirmed", user_confirmed: "Confirmed by you" },
  tr: { visible: "Fotoğrafta görünür", likely_hidden: "Henüz onaylanmadı", user_confirmed: "Senin tarafından onaylandı" },
} as const
