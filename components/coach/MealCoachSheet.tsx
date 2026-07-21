"use client"

import { useEffect, useRef, useState } from "react"
import { Camera, Check, Loader2, Plus, RotateCcw, ShieldCheck, Utensils } from "lucide-react"
import { BottomSheet } from "@/components/ui/BottomSheet"
import { Button } from "@/components/ui/Button"
import { Input, Select } from "@/components/ui/Input"
import type { FoodScanItemV2, Locale, MealCoachReview, MealType } from "@/lib/types"
import { formatNumber, scaleFoodScanReference } from "@kryvio/core"
import { AiProcessingState, AiSafetyNotice, FoodClarificationControl, FoodVisualThumb, MealCompositionPanel, confidenceLabel } from "@kryvio/product-ui"

const copy = {
  de: {
    title: "Mahlzeit mit Coach prüfen",
    intro: "Fotografiere deine Mahlzeit. Kryvio bewertet, wie gut sie heute zu Protein, Energie, Recovery und Training passt.",
    choose: "Foto aufnehmen",
    analyze: "Mahlzeit prüfen",
    analyzing: "Sichtbare Lebensmittel werden abgeglichen",
    retake: "Neues Foto",
    confirm: "Bestätigen und speichern",
    saving: "Wird sicher gespeichert",
    private: "Kryvio speichert das Foto nicht. Es wird einmalig ohne Metadaten an den AI-Dienst übertragen.",
    reference: "Nährwertabdeckung",
    confidence: "Einschätzungssicherheit",
    fit: "Fit für dein Tagesziel",
    scorePending: "Ein Zahlenwert erscheint erst ab 65 % verlässlicher Nährwertabdeckung.",
    amount: "Menge",
    meal: "Mahlzeit",
    add: "Zutat ergänzen",
    ingredients: "Erkannte Lebensmittel",
    suggestions: "Passende nächste Schritte",
    error: "Die Mahlzeit konnte nicht sicher analysiert werden. Nutze ein helles, scharfes Foto oder erfasse sie manuell.",
    invalidFile: "Bitte wähle ein JPG-, PNG- oder WebP-Bild bis 5 MB.",
    expired: "Diese Prüfung ist abgelaufen. Analysiere das Foto erneut.",
    breakfast: "Frühstück",
    lunch: "Mittagessen",
    dinner: "Abendessen",
    snacks: "Snacks",
    sauce: "Sauce oder Öl",
    protein: "Protein", carbs: "Kohlenhydrate", fat: "Fett", matchRequired: "Nährwertquelle erforderlich",
    reviewChanged: "Mengen oder Lebensmittel wurden geändert. Der finale Score wird beim Speichern neu berechnet.",
  },
  en: {
    title: "Review meal with Coach",
    intro: "Photograph your meal. Kryvio checks how well it fits today's protein, energy, recovery and training needs.",
    choose: "Take meal photo",
    analyze: "Review meal",
    analyzing: "Matching visible foods to nutrition sources",
    retake: "New photo",
    confirm: "Confirm and save",
    saving: "Saving securely",
    private: "Kryvio does not store the photo. It is sent once without metadata to the AI service.",
    reference: "Nutrition coverage",
    confidence: "Confidence",
    fit: "Fit for today's target",
    scorePending: "A numeric score appears only above 65% reliable nutrition coverage.",
    amount: "Amount",
    meal: "Meal",
    add: "Add ingredient",
    ingredients: "Detected foods",
    suggestions: "Useful next steps",
    error: "The meal could not be analyzed safely. Use a bright, sharp photo or log it manually.",
    invalidFile: "Choose a JPG, PNG or WebP image up to 5 MB.",
    expired: "This review expired. Analyze the photo again.",
    breakfast: "Breakfast",
    lunch: "Lunch",
    dinner: "Dinner",
    snacks: "Snacks",
    sauce: "Sauce or oil",
    protein: "Protein", carbs: "Carbohydrates", fat: "Fat", matchRequired: "Nutrition source required",
    reviewChanged: "Amounts or foods changed. The final score is recalculated when you save.",
  },
  tr: {
    title: "Öğünü Koç ile incele",
    intro: "Öğününün fotoğrafını çek. Kryvio bugünkü protein, enerji, recovery ve antrenman ihtiyacına ne kadar uyduğunu değerlendirir.",
    choose: "Öğün fotoğrafı çek",
    analyze: "Öğünü incele",
    analyzing: "Görünen yiyecekler besin kaynaklarıyla eşleştiriliyor",
    retake: "Yeni fotoğraf",
    confirm: "Onayla ve kaydet",
    saving: "Güvenli şekilde kaydediliyor",
    private: "Kryvio fotoğrafı saklamaz. Meta veriler kaldırılarak AI hizmetine bir kez gönderilir.",
    reference: "Besin verisi kapsamı",
    confidence: "Güven",
    fit: "Bugünkü hedefe uygunluk",
    scorePending: "Sayısal puan yalnızca güvenilir besin verisi kapsamı %65'i geçtiğinde gösterilir.",
    amount: "Miktar",
    meal: "Öğün",
    add: "Malzeme ekle",
    ingredients: "Algılanan yiyecekler",
    suggestions: "Uygun sonraki adımlar",
    error: "Öğün güvenli biçimde analiz edilemedi. Aydınlık ve net bir fotoğraf kullan veya elle kaydet.",
    invalidFile: "En fazla 5 MB JPG, PNG veya WebP görseli seç.",
    expired: "Bu incelemenin süresi doldu. Fotoğrafı yeniden analiz et.",
    breakfast: "Kahvaltı",
    lunch: "Öğle yemeği",
    dinner: "Akşam yemeği",
    snacks: "Atıştırmalık",
    sauce: "Sos veya yağ",
    protein: "Protein", carbs: "Karbonhidrat", fat: "Yağ", matchRequired: "Besin kaynağı gerekli",
    reviewChanged: "Miktarlar veya yiyecekler değişti. Son puan kaydederken yeniden hesaplanır.",
  },
} as const

type Props = {
  open: boolean
  locale: Locale
  accessToken?: string
  onClose: () => void
}

export function MealCoachSheet({ open, locale, accessToken, onClose }: Props) {
  const c = copy[locale]
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState("")
  const [mealType, setMealType] = useState<MealType>("Mittagessen")
  const [review, setReview] = useState<MealCoachReview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) return
    setFile(null)
    setPreview("")
    setReview(null)
    setError("")
    setBusy(false)
  }, [open])

  function selectFile(next?: File) {
    setError("")
    setReview(null)
    if (!next) return
    if (!/^image\/(jpeg|png|webp)$/.test(next.type) || next.size > 5_000_000) {
      setError(c.invalidFile)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setFile(next)
      setPreview(String(reader.result || ""))
    }
    reader.readAsDataURL(next)
  }

  async function analyze() {
    if (!file || !accessToken || busy) return
    setBusy(true)
    setError("")
    try {
      const body = new FormData()
      body.set("image", file)
      body.set("locale", locale)
      body.set("mealType", mealType)
      const response = await fetchWithDeadline("/api/coach/meal-review", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Idempotency-Key": crypto.randomUUID(),
        },
        body,
      }, 22_000)
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.review) throw new Error(payload?.error || "meal_review_failed")
      setReview(payload.review as MealCoachReview)
      setMealType(payload.review.mealType)
    } catch {
      setError(c.error)
    } finally {
      setBusy(false)
    }
  }

  function updateItem(index: number, patch: Partial<FoodScanItemV2>) {
    setReview((current) => current ? {
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? updateCoachFoodItem(item, patch) : item),
      score: null,
      scoreRange: null,
      headline: c.reviewChanged,
      reasons: [],
    } : current)
  }

  function addIngredient() {
    setReview((current) => current ? {
      ...current,
      items: [...current.items, {
        name: c.sauce,
        estimatedGrams: 15,
        gramsRange: { low: 5, high: 30 },
        portionConfidence: 0.35,
        confidence: 0.35,
        hiddenIngredientsLikely: true,
        uncertaintyReasons: ["user_added"],
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
      }].slice(0, 8),
    } : current)
  }

  async function answerClarification(answer: string) {
    if (!review?.clarification || !accessToken || busy) return
    setBusy(true)
    setError("")
    try {
      const optionId = review.assumption?.options.find((option) => option.label === answer)?.id
      const response = await fetchWithDeadline("/api/foods/reconcile", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          locale,
          dishName: review.dishName,
          items: review.items,
          assumption: review.assumption,
          includeFit: true,
          mealType,
          clarification: { type: review.clarification.type, answer, optionId, customGrams: optionId ? undefined : Number(answer) || undefined },
        }),
      }, 15_000)
      const payload = await response.json().catch(() => null)
      if (!response.ok || !Array.isArray(payload?.items)) throw new Error("reconciliation_failed")
      const fit = payload.fit
      setReview({
        ...review,
        items: payload.items,
        components: payload.components,
        assumption: null,
        compositionInsights: payload.compositionInsights || [],
        clarification: null,
        score: fit?.score ?? review.score,
        scoreRange: fit?.scoreRange ?? review.scoreRange,
        confidence: fit?.confidence ?? review.confidence,
        referenceCoverage: fit?.referenceCoverage ?? review.referenceCoverage,
        breakdown: fit?.breakdown ?? review.breakdown,
        totals: fit?.totals ?? review.totals,
        gaps: fit?.gaps ?? review.gaps,
      })
    } catch {
      setError(c.error)
    } finally {
      setBusy(false)
    }
  }

  async function confirm() {
    if (!review || !accessToken || busy) return
    setBusy(true)
    setError("")
    try {
      const response = await fetchWithDeadline("/api/coach/meal-review/confirm", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          reviewToken: review.reviewToken,
          mealType,
          items: review.items.map((item) => ({ name: item.name.trim(), grams: Number(item.estimatedGrams) })),
        }),
      }, 15_000)
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.error || "meal_save_failed")
      window.location.assign("/nutrition")
    } catch (requestError) {
      setError(requestError instanceof Error && requestError.message === "review_expired" ? c.expired : c.error)
    } finally {
      setBusy(false)
    }
  }

  const score = review?.scoreRange
    ? `${review.scoreRange.low}-${review.scoreRange.high}/10`
    : review?.score !== null && review?.score !== undefined
      ? `${review.score}/10`
      : "-"

  return (
    <BottomSheet
      open={open}
      title={c.title}
      onClose={onClose}
      footer={review ? <Button className="w-full" onClick={() => void confirm()} disabled={busy || review.items.some((item) => !item.name.trim() || item.estimatedGrams <= 0)}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{busy ? c.saving : c.confirm}</Button> : undefined}
    >
      <p className="text-sm font-medium leading-6 text-white/50">{c.intro}</p>
      <div className="mt-5 overflow-hidden rounded-lg border border-white/[0.1] bg-[#101113]">
        {preview ? <div className="relative aspect-[4/3] bg-black"><img src={preview} alt="" className="h-full w-full object-cover" />{busy && <div className="absolute inset-0 grid place-items-center bg-black/70 p-5 backdrop-blur-sm"><AiProcessingState locale={locale} label={review ? c.saving : c.analyzing} /></div>}</div> : <button type="button" className="grid aspect-[4/3] w-full place-items-center text-white/48 transition hover:bg-white/[0.025]" onClick={() => inputRef.current?.click()}><span className="flex flex-col items-center gap-3"><Camera className="h-7 w-7" /><strong className="text-sm">{c.choose}</strong></span></button>}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={(event) => selectFile(event.target.files?.[0])} />

      {!review && preview && <div className="mt-4 grid grid-cols-[1fr_auto] gap-2"><Button onClick={() => void analyze()} disabled={busy || !accessToken}><Utensils className="h-4 w-4" />{c.analyze}</Button><Button variant="secondary" aria-label={c.retake} title={c.retake} onClick={() => inputRef.current?.click()}><RotateCcw className="h-4 w-4" /></Button></div>}
      <p className="mt-4 flex items-start gap-2 text-xs font-medium leading-5 text-white/34"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{c.private}</p>
      {error && <p role="alert" className="mt-4 rounded-lg border border-[#e38b84]/25 bg-[#e38b84]/[0.07] p-3 text-sm font-medium leading-5 text-[#efaaa4]">{error}</p>}

      {review && <div className="mt-6 space-y-6">
        <MealCompositionPanel locale={locale} dishName={review.dishName} insights={review.compositionInsights || []} />
        <section className="border-y border-white/[0.08] py-5">
          <div className="flex items-end justify-between gap-4"><div><p className="text-[0.65rem] font-semibold uppercase text-white/32">{c.fit}</p><p className="metric-number mt-2 text-4xl font-semibold">{score}</p></div><div className="text-right text-xs font-medium text-white/38"><p>{c.reference} {formatNumber(review.referenceCoverage * 100, locale, { maximumFractionDigits: 0 })}%</p><p className="mt-1">{c.confidence} {confidenceLabel(locale, review.confidence, { context: "ai_estimate" })}</p></div></div>
          <p className="mt-4 text-sm font-semibold leading-6 text-white/72">{review.headline}</p>
          {review.score === null && <p className="mt-2 text-xs font-medium leading-5 text-[#d8b66a]">{c.scorePending}</p>}
          <div className="mt-3 space-y-1.5">{review.reasons.slice(0, 3).map((reason) => <p key={reason} className="text-xs font-medium leading-5 text-white/42">{reason}</p>)}</div>
          <AiSafetyNotice locale={locale} compact />
        </section>

        {review.clarification && <FoodClarificationControl locale={locale} clarification={review.clarification} busy={busy} onAnswer={(answer) => void answerClarification(answer)} />}

        <section>
          <div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold uppercase text-white/32">{c.ingredients}</p><button type="button" className="flex items-center gap-1.5 text-xs font-semibold text-white/48" onClick={addIngredient} disabled={review.items.length >= 8}><Plus className="h-3.5 w-3.5" />{c.add}</button></div>
          <div className="mt-3 space-y-3">{review.items.map((item, index) => <div key={`${index}-${item.name}`} className="border-b border-white/[0.07] pb-3 last:border-b-0"><div className="grid grid-cols-[50px_minmax(0,1fr)_96px] gap-2"><FoodVisualThumb visual={item.visual || item.reference?.visual} name={item.name} /><Input aria-label={`${c.ingredients} ${index + 1}`} value={item.name} onChange={(event) => updateItem(index, { name: event.target.value })} /><label className="relative"><Input aria-label={c.amount} type="number" inputMode="decimal" min={1} max={3000} value={Math.round(item.estimatedGrams)} onChange={(event) => updateItem(index, { estimatedGrams: Number(event.target.value) })} className="pr-7" /><span className="pointer-events-none absolute right-3 top-4 text-xs font-semibold text-white/30">g</span></label></div><CoachItemMacros item={item} copy={c} locale={locale} /></div>)}</div>
        </section>

        <label className="block"><span className="mb-2 block text-xs font-semibold uppercase text-white/32">{c.meal}</span><Select value={mealType} onChange={(event) => setMealType(event.target.value as MealType)}><option value="Frühstück">{c.breakfast}</option><option value="Mittagessen">{c.lunch}</option><option value="Abendessen">{c.dinner}</option><option value="Snacks">{c.snacks}</option></Select></label>

        {review.suggestions.length > 0 && <section><p className="text-xs font-semibold uppercase text-white/32">{c.suggestions}</p><div className="mt-3 space-y-2">{review.suggestions.map((suggestion) => <a key={suggestion.id} href={suggestion.route} className="flex min-h-12 items-center justify-between rounded-lg border border-white/[0.09] px-4 text-sm font-semibold text-white/64 transition hover:bg-white/[0.03] hover:text-white"><span>{suggestion.label}</span><span className="metric-number text-xs text-white/34">+{Math.round(suggestion.protein)} g P</span></a>)}</div></section>}
      </div>}
    </BottomSheet>
  )
}

function updateCoachFoodItem(item: FoodScanItemV2, patch: Partial<FoodScanItemV2>): FoodScanItemV2 {
  const nameChanged = typeof patch.name === "string" && normalizeFoodName(patch.name) !== normalizeFoodName(item.name)
  const next: FoodScanItemV2 = nameChanged
    ? { ...item, ...patch, reference: undefined, referenceToken: undefined, calories: 0, protein: 0, carbs: 0, fat: 0 }
    : { ...item, ...patch }
  const totals = scaleFoodScanReference(next.reference, Number(next.estimatedGrams))
  return totals ? { ...next, calories: totals.calories, protein: totals.protein, carbs: totals.carbs, fat: totals.fat } : next
}

function CoachItemMacros({ item, copy: c, locale }: { item: FoodScanItemV2; copy: typeof copy.de | typeof copy.en | typeof copy.tr; locale: Locale }) {
  const totals = scaleFoodScanReference(item.reference, item.estimatedGrams)
  if (!totals) return <p className="mt-2 pl-[58px] text-xs font-semibold text-[#d8b66a]">{c.matchRequired}</p>
  return <p className="metric-number mt-2 pl-[58px] text-xs font-semibold text-white/46">{formatNumber(totals.calories, locale)} kcal · {formatNumber(totals.protein, locale)} g {c.protein} · {formatNumber(totals.carbs, locale)} g {c.carbs} · {formatNumber(totals.fat, locale)} g {c.fat}</p>
}

function normalizeFoodName(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
}

async function fetchWithDeadline(input: RequestInfo | URL, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } finally {
    window.clearTimeout(timer)
  }
}
