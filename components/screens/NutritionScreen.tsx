"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import { Check, Database, History, Loader2, Pencil, Plus, Search, Star, Trash2 } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { BottomSheet } from "@/components/ui/BottomSheet"
import { Button } from "@/components/ui/Button"
import { Input, Select } from "@/components/ui/Input"
import { ScannerOverlay } from "@/components/overlays/ScannerOverlay"
import { Cookbook } from "@/components/nutrition/Cookbook"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { searchLocalFoods } from "@/lib/foodSearch"
import type { FoodEntry, FoodSearchResult, MealType } from "@/lib/types"
import { number } from "@/lib/utils"
import { mealLabel, sourceLabel, t } from "@/lib/i18n"
import { FoodReviewSheet, FoodVisualThumb, MealFeedbackPanel, NutritionIntelligence, NutritionProductHeader, ProductStateNotice, classifyProductState, type ProductStateKind } from "@kryvio/product-ui"
import { createFoodReviewDraft, createNutritionTodayV4, nutrientProfileFromServing, type FoodReviewDraft, type MealCoachFeedback, type NutrientKey } from "@kryvio/core"
import { nutrientAmounts, reviewDraftFromFoodEntry, reviewDraftFromSearchResult } from "@/lib/nutritionProfile"
import { confirmMealDrafts, deleteMealById, updateMealDraft } from "@/lib/mealApi"
import { foodEntryDisplay, foodSearchDisplay } from "@/lib/foodDisplay"

const meals: MealType[] = ["Frühstück", "Mittagessen", "Abendessen", "Snacks"]
const localCopy = {
  de: { today: "Heute", cookbook: "Kochbuch", focus: "Nutrition Briefing", primary: "Foto aufnehmen. Prüfen. Bestätigen.", primaryBody: "AI trennt sichtbare Lebensmittel und markiert Unsicherheit. Du behältst die Kontrolle.", todayMeals: "Heutige Mahlzeiten", recentBody: "Mit einem Tap wiederholen und vor dem Speichern prüfen.", staples: "Grundnahrungsmittel", brands: "Markenprodukte", searching: "Internationale Datenbanken werden durchsucht", noResults: "Keine passenden Lebensmittel gefunden. Nutze die manuelle Eingabe.", sourceStatus: "Kryvio, Open Food Facts und USDA werden kombiniert.", recentUsed: "Zuletzt verwendet" },
  en: { today: "Today", cookbook: "Cookbook", focus: "Nutrition Briefing", primary: "Take a photo. Review. Confirm.", primaryBody: "AI separates visible foods and labels uncertainty. You stay in control.", todayMeals: "Today's meals", recentBody: "Repeat with one tap and review before saving.", staples: "Staple foods", brands: "Branded products", searching: "Searching international databases", noResults: "No matching foods found. Use manual entry.", sourceStatus: "Kryvio, Open Food Facts and USDA are combined.", recentUsed: "Recently used" },
  tr: { today: "Bugün", cookbook: "Yemek Kitabı", focus: "Beslenme Brifingi", primary: "Fotoğraf çek. Kontrol et. Onayla.", primaryBody: "AI görünür yiyecekleri ayırır ve belirsizliği işaretler. Kontrol sende kalır.", todayMeals: "Bugünün öğünleri", recentBody: "Tek dokunuşla tekrarla ve kaydetmeden önce kontrol et.", staples: "Temel gıdalar", brands: "Markalı ürünler", searching: "Uluslararası veritabanları aranıyor", noResults: "Eşleşen yiyecek bulunamadı. Manuel girişi kullan.", sourceStatus: "Kryvio, Open Food Facts ve USDA birlikte kullanılır.", recentUsed: "Son kullanılanlar" },
} as const

export function NutritionScreen() {
  const { state, stats, targets, session, reloadLiveData } = useFitCore()
  const locale = state.settings.locale
  const c = localCopy[locale]
  const [open, setOpen] = useState(false)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [scannerMode, setScannerMode] = useState<"barcode" | "food">("barcode")
  const [view, setView] = useState<"today" | "cookbook">("today")
  const [review, setReview] = useState<FoodReviewDraft | null>(null)
  const [editingMealId, setEditingMealId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<MealCoachFeedback | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [meal, setMeal] = useState<MealType>("Frühstück")
  const [query, setQuery] = useState("")
  const [searchGroups, setSearchGroups] = useState<{ staples: FoodSearchResult[]; brands: FoodSearchResult[] }>({ staples: [], brands: [] })
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchState, setSearchState] = useState<ProductStateKind | null>(null)
  const [searchAttempt, setSearchAttempt] = useState(0)
  const nutritionToday = useMemo(() => createNutritionTodayV4({ calories: stats.calories, protein: stats.protein, carbs: stats.carbs, fat: stats.fat }, { calories: targets.caloriesTarget, protein: targets.proteinTarget, carbs: targets.carbsTarget, fat: targets.fatTarget }, state.foods.map((food) => ({ micros: food.micros, availableNutrients: food.nutrientProfile?.availableNutrients ?? Object.keys(food.micros || {}) as NutrientKey[] }))), [state.foods, stats.calories, stats.carbs, stats.fat, stats.protein, targets.caloriesTarget, targets.carbsTarget, targets.fatTarget, targets.proteinTarget])
  const localOptions = useMemo(() => searchLocalFoods(query, locale), [locale, query])
  const starters = useMemo(() => searchLocalFoods("", locale).slice(0, 4), [locale])
  const recent = useMemo(() => state.mealHistory.filter((food, index, all) => all.findIndex((item) => item.name === food.name) === index).slice(0, 6), [state.mealHistory])

  useEffect(() => {
    const clean = query.trim()
    if (clean.length < 2) { setSearchGroups({ staples: localOptions, brands: [] }); setSearchState(null); return }
    if (!session?.access_token) {
      setSearchGroups({ staples: localOptions, brands: [] })
      setSearchState(localOptions.length ? null : "no_result")
      return
    }
    const controller = new AbortController()
    let timedOut = false
    const timer = window.setTimeout(async () => {
      setSearchLoading(true); setSearchState(null)
      const timeout = window.setTimeout(() => { timedOut = true; controller.abort() }, 12_000)
      try {
        const country = locale === "de" ? "germany" : locale === "tr" ? "turkey" : "global"
        const response = await fetch(`/api/foods/search?q=${encodeURIComponent(clean)}&locale=${locale}&country=${country}`, { headers: { Authorization: `Bearer ${session.access_token}` }, signal: controller.signal })
        const payload = await response.json().catch(() => null)
        if (!response.ok) throw Object.assign(new Error(payload?.error || "food_search_failed"), { status: response.status, code: payload?.code })
        const next = { staples: Array.isArray(payload?.groups?.staples) ? payload.groups.staples : localOptions, brands: Array.isArray(payload?.groups?.brands) ? payload.groups.brands : [] }
        setSearchGroups(next)
        setSearchState(next.staples.length || next.brands.length ? null : "no_result")
      } catch (error) {
        if (controller.signal.aborted && !timedOut) return
        setSearchGroups({ staples: localOptions, brands: [] })
        setSearchState(timedOut ? "timeout" : classifyProductState(error, { online: typeof navigator === "undefined" ? true : navigator.onLine }))
      } finally {
        window.clearTimeout(timeout)
        if (!controller.signal.aborted || timedOut) setSearchLoading(false)
      }
    }, 320)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [locale, localOptions, query, searchAttempt, session?.access_token])

  function retrySearch() {
    if (searchLoading) return
    setSearchAttempt((value) => value + 1)
  }

  function viewSavedFoods() {
    setQuery("")
    setSearchState(null)
  }

  function createManualFood() {
    const input = document.getElementById("nutrition-manual-food-name")
    input?.focus()
    input?.scrollIntoView({ behavior: "smooth", block: "center" })
  }

  function reviewSearchFood(food: FoodSearchResult) { setEditingMealId(null); setReview(reviewDraftFromSearchResult(food, meal)) }
  function repeatFood(food: FoodEntry) { const draft = reviewDraftFromFoodEntry({ ...food, id: `repeat-${crypto.randomUUID()}`, createdAt: new Date().toISOString(), meal, source: "favorite" }); setEditingMealId(null); setReview(draft) }
  function editFood(food: FoodEntry) { setMeal(food.meal); setEditingMealId(food.id); setReview(reviewDraftFromFoodEntry(food)) }
  function submitManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get("name") || t(locale, "meal"))
    const grams = Math.max(1, Number(form.get("grams") || 100))
    const profile = nutrientProfileFromServing({ servingGrams: grams, amounts: nutrientAmounts({ calories: Number(form.get("calories") || 0), protein: Number(form.get("protein") || 0), carbs: Number(form.get("carbs") || 0), fat: Number(form.get("fat") || 0), fiber: 0, sugar: 0, salt: 0 }), source: "user_entered", sourceLabel: t(locale, "manual"), quality: "user_entered" })
    setEditingMealId(null)
    setReview(createFoodReviewDraft({ id: `manual-${crypto.randomUUID()}`, name, originalName: name, brand: t(locale, "manual"), mealType: meal, grams, profile }))
    setOpen(false)
  }

  async function saveReview() {
    if (!review || !session) return
    setSaving(true); setSaveError("")
    try {
      const draft = { ...review, mealType: meal }
      const result = editingMealId
        ? await updateMealDraft({ session, mealId: editingMealId, locale, draft })
        : await confirmMealDrafts({ session, locale, mealType: meal, drafts: [draft] })
      setReview(null); setEditingMealId(null); setFeedback(result.feedback); setQuery("")
      await reloadLiveData()
    } catch (error) { setSaveError(error instanceof Error ? error.message : "meal_save_failed") }
    finally { setSaving(false) }
  }

  async function toggleFavorite(food: FoodEntry) {
    if (!session) return
    try { await updateMealDraft({ session, mealId: food.id, locale, draft: reviewDraftFromFoodEntry(food), favorite: !food.favorite }); await reloadLiveData() } catch {}
  }
  async function removeFood(food: FoodEntry) { if (!session) return; try { await deleteMealById(session, food.id); await reloadLiveData() } catch {} }
  async function rematchReview(_index: number, name: string) {
    if (!session || !review) return
    setSaving(true); setSaveError("")
    try {
      const response = await fetch(`/api/foods/reference?q=${encodeURIComponent(name)}&locale=${locale}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.nutrientProfile) throw new Error(payload?.error || "nutrition_reference_required")
      setReview(createFoodReviewDraft({ id: review.id, name, originalName: name, brand: payload.reference?.brand || review.brand, barcode: payload.reference?.barcode || review.barcode, mealType: meal, grams: review.grams, profile: payload.nutrientProfile }))
    } catch (error) { setSaveError(error instanceof Error ? error.message : "nutrition_reference_required") }
    finally { setSaving(false) }
  }

  return <AppShell title={t(locale, "nutrition")}>
    <ScannerOverlay open={scannerOpen} initialMode={scannerMode} onClose={() => setScannerOpen(false)} onManual={() => { setScannerOpen(false); setOpen(true) }} />
    <div className="mobile-page nutrition-root mx-auto max-w-6xl space-y-6">
      <div className="grid grid-cols-2 border-b border-white/[0.08]" role="tablist" aria-label={t(locale, "nutrition")}>
        <button role="tab" aria-selected={view === "today"} onClick={() => setView("today")} className={`h-12 border-b-2 text-sm font-semibold transition ${view === "today" ? "border-[#d8d4cb] text-white" : "border-transparent text-white/38 hover:text-white/65"}`}>{c.today}</button>
        <button role="tab" aria-selected={view === "cookbook"} onClick={() => setView("cookbook")} className={`h-12 border-b-2 text-sm font-semibold transition ${view === "cookbook" ? "border-[#d8d4cb] text-white" : "border-transparent text-white/38 hover:text-white/65"}`}>{c.cookbook}</button>
      </div>
      {view === "cookbook" ? <Cookbook /> : <>
      <NutritionProductHeader
        locale={locale}
        calories={stats.calories}
        caloriesTarget={targets.caloriesTarget}
        protein={stats.protein}
        proteinTarget={targets.proteinTarget}
        mealCount={state.foods.length}
        nutritionToday={nutritionToday}
        onFoodScan={() => { setScannerMode("food"); setScannerOpen(true) }}
        onBarcode={() => { setScannerMode("barcode"); setScannerOpen(true) }}
        onSearch={() => setOpen(true)}
      />

      {state.foods.length > 0 && <section className="nutrition-meals-section"><p className="text-xs font-semibold uppercase text-white/28">{c.todayMeals}</p><div className="mt-3 border-y border-white/[0.08]">{meals.map((item) => { const foods = state.foods.filter((food) => food.meal === item); if (!foods.length) return null; const total = foods.reduce((sum, food) => sum + food.calories, 0); return <div key={item} className="border-b border-white/[0.08] py-4 last:border-b-0"><div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">{mealLabel(locale, item)}</h2><p className="mt-1 text-sm text-white/34">{number(total)} kcal</p></div><Button size="sm" variant="ghost" onClick={() => { setMeal(item); setOpen(true) }}><Plus className="h-4 w-4" />{t(locale, "add")}</Button></div><div className="mt-3 divide-y divide-white/[0.07] border-t border-white/[0.07]">{foods.map((food) => <FoodRow key={food.id} food={food} locale={locale} onEdit={() => editFood(food)} onFavorite={() => void toggleFavorite(food)} onDelete={() => void removeFood(food)} />)}</div></div> })}</div></section>}

      {recent.length > 0 && <section><div className="flex items-end justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-semibold uppercase text-white/28"><History className="h-4 w-4" />{t(locale, "history")} · {t(locale, "favorites")}</div><p className="mt-2 text-sm font-medium text-white/38">{c.recentBody}</p></div></div><div className="mt-4 divide-y divide-white/[0.075] border-y border-white/[0.08]">{recent.map((food) => <button key={food.id} onClick={() => repeatFood(food)} className="grid min-h-14 w-full grid-cols-[1fr_auto] items-center gap-4 py-3 text-left"><span><span className="flex items-center gap-2 font-semibold">{foodEntryDisplay(food, locale).displayName}{food.favorite && <Star className="h-3.5 w-3.5 fill-[#c9c3b8] text-[#c9c3b8]" />}</span><span className="mt-1 block text-xs text-white/34">{food.calories} kcal · {food.protein}g {t(locale, "protein")}</span></span><Plus className="h-4 w-4 text-white/30" /></button>)}</div></section>}

      {!state.foods.length && starters.length > 0 && <details className="border-t border-white/[0.08]"><summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold text-white/52">{t(locale, "firstMeal")}</summary><p className="pb-3 text-sm leading-6 text-white/38">{t(locale, "firstMealHint")}</p><div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">{starters.map((food) => <button key={food.id} onClick={() => reviewSearchFood(food)} className="flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left"><span className="font-semibold">{foodSearchDisplay(food, locale).displayName}</span><span className="shrink-0 text-xs text-white/38">{food.calories} kcal · {food.protein}g {t(locale, "protein")}</span></button>)}</div></details>}

      {state.foods.length > 0 && <NutritionIntelligence locale={locale} today={nutritionToday} />}

      <BottomSheet open={open} title={t(locale, "addMealSheet")} onClose={() => setOpen(false)}>
        <div className="space-y-4">
          <Select value={meal} onChange={(event) => setMeal(event.target.value as MealType)}>{meals.map((item) => <option key={item} value={item}>{mealLabel(locale, item)}</option>)}</Select>
          <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/28" /><Input className="pl-10" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(locale, "search")} />{searchLoading && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-white/36" />}</div>
          <p className="flex gap-2 text-xs font-medium leading-5 text-white/32"><Database className="mt-0.5 h-4 w-4 shrink-0" />{searchLoading ? c.searching : c.sourceStatus}</p>
          {recent.length > 0 && !query.trim() && <FoodResultGroup title={c.recentUsed}>{recent.slice(0, 4).map((food) => <button key={food.id} onClick={() => { repeatFood(food); setOpen(false) }} className="w-full py-4 text-left"><p className="font-semibold">{foodEntryDisplay(food, locale).displayName}</p><p className="mt-1 text-xs text-white/34">{food.calories} kcal · {food.protein}g {t(locale, "protein")}</p></button>)}</FoodResultGroup>}
          {searchGroups.staples.length > 0 && <FoodResultGroup title={c.staples}>{searchGroups.staples.map((food) => <SearchFoodRow key={food.id} food={food} locale={locale} onSelect={() => { reviewSearchFood(food); setOpen(false) }} />)}</FoodResultGroup>}
          {searchGroups.brands.length > 0 && <FoodResultGroup title={c.brands}>{searchGroups.brands.map((food) => <SearchFoodRow key={food.id} food={food} locale={locale} onSelect={() => { reviewSearchFood(food); setOpen(false) }} />)}</FoodResultGroup>}
          {!searchLoading && query.trim().length >= 2 && searchState && <ProductStateNotice
            locale={locale}
            context="nutrition_search"
            kind={searchState}
            onAction={searchState === "no_result" ? createManualFood : searchState === "offline" ? viewSavedFoods : retrySearch}
            onSecondaryAction={searchState === "offline" ? retrySearch : viewSavedFoods}
            actionBusy={searchLoading}
          />}
          <form onSubmit={submitManual} className="border-t border-white/[0.08] pt-4"><p className="mb-3 text-sm font-semibold">{t(locale, "manualEntry")}</p><div className="grid gap-2"><Input id="nutrition-manual-food-name" name="name" placeholder={t(locale, "name")} /><div className="grid grid-cols-2 gap-2"><Input name="grams" type="number" placeholder={t(locale, "grams")} /><Input name="calories" type="number" placeholder="kcal" /></div><div className="grid grid-cols-3 gap-2"><Input name="protein" type="number" placeholder={t(locale, "protein")} /><Input name="carbs" type="number" placeholder={t(locale, "carbs")} /><Input name="fat" type="number" placeholder={t(locale, "fat")} /></div><Button><Check className="h-4 w-4" />{t(locale, "save")}</Button></div></form>
        </div>
      </BottomSheet>

      <BottomSheet open={Boolean(review)} title={t(locale, "productReview")} onClose={() => { setReview(null); setEditingMealId(null); setSaveError("") }}>{review && <div className="space-y-4"><Select value={meal} onChange={(event) => { const next = event.target.value as MealType; setMeal(next); setReview({ ...review, mealType: next }) }}>{meals.map((item) => <option key={item} value={item}>{mealLabel(locale, item)}</option>)}</Select>{saveError && <p role="status" className="text-sm text-[#d9c695]">{saveError}</p>}<FoodReviewSheet locale={locale} drafts={[review]} nutritionToday={nutritionToday} busy={saving} allowStoredReference={Boolean(editingMealId)} onDrafts={(drafts) => setReview(drafts[0] ?? null)} onRematch={(index, name) => void rematchReview(index, name)} onSave={() => void saveReview()} /></div>}</BottomSheet>
      <BottomSheet open={Boolean(feedback)} title={t(locale, "nutrition")} onClose={() => setFeedback(null)}>{feedback && <MealFeedbackPanel locale={locale} feedback={feedback} onClose={() => setFeedback(null)} />}</BottomSheet>
      </>}
    </div>
  </AppShell>
}

function FoodRow({ food, locale, onEdit, onFavorite, onDelete }: { food: FoodEntry; locale: "de" | "en" | "tr"; onEdit: () => void; onFavorite: () => void; onDelete: () => void }) {
  const display = foodEntryDisplay(food, locale)
  return <div className="flex items-center justify-between gap-3 py-3"><FoodVisualThumb visual={food.nutrientProfile?.visual} name={display.displayName} className="shrink-0" /><button onClick={onEdit} className="min-w-0 flex-1 text-left"><p className="truncate text-sm font-semibold">{display.displayName}</p><p className="mt-1 text-xs text-white/34">{food.calories} kcal · {food.protein}g P · {t(locale, "source")}: {sourceLabel(locale, food.source)}</p></button><div className="flex shrink-0 gap-1"><button onClick={onEdit} aria-label={t(locale, "edit")} className="grid h-12 w-12 place-items-center rounded-lg text-white/40 hover:bg-white/[0.05]"><Pencil className="h-4 w-4" /></button><button onClick={onFavorite} aria-label={t(locale, "favorites")} className="grid h-12 w-12 place-items-center rounded-lg text-white/40 hover:bg-white/[0.05]"><Star className={`h-4 w-4 ${food.favorite ? "fill-[#c9c3b8] text-[#c9c3b8]" : ""}`} /></button><button onClick={onDelete} aria-label={t(locale, "delete")} className="grid h-12 w-12 place-items-center rounded-lg text-white/40 hover:bg-white/[0.05]"><Trash2 className="h-4 w-4" /></button></div></div>
}

function FoodResultGroup({ title, children }: { title: string; children: React.ReactNode }) { return <section><p className="text-[0.62rem] font-semibold uppercase text-white/28">{title}</p><div className="mt-2 divide-y divide-white/[0.07] border-y border-white/[0.08]">{children}</div></section> }
function SearchFoodRow({ food, locale, onSelect }: { food: FoodSearchResult; locale: "de" | "en" | "tr"; onSelect: () => void }) {
  const display = foodSearchDisplay(food, locale)
  return <button onClick={onSelect} className="grid w-full grid-cols-[56px_1fr_auto] items-center gap-3 py-3 text-left"><FoodVisualThumb visual={food.visual || food.nutrientProfile?.visual} name={display.displayName} /><span className="min-w-0"><span className="block truncate font-semibold">{display.displayName}</span>{display.aliasApplied && <span className="mt-1 block truncate text-xs text-white/30">{display.originalName}</span>}<span className="mt-1 block truncate text-xs text-white/34">{food.brand || food.sourceLabel} · {food.servingLabel}</span><span className="mt-1 block text-[0.62rem] font-medium text-white/24">{food.dataAge ? `${food.sourceLabel} · ${food.dataAge}` : food.sourceLabel}{food.visual?.licenseLabel ? ` · ${food.visual.licenseLabel}` : ""}</span></span><span className="text-right"><span className="metric-number block text-sm font-medium">{Math.round(food.calories)}</span><span className="text-[0.6rem] uppercase text-white/28">kcal</span><span className="mt-1 block text-[0.62rem] text-white/32">{Math.round(food.protein)}g {t(locale, "protein")}</span></span></button>
}
