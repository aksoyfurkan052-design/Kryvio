import { z } from "zod"
import { authenticateRequest } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { findNutritionReference } from "@/lib/foodSearchServer"
import { normalizeLocale } from "@/lib/i18n"
import { reconcileScanItem } from "@/lib/foodReconciliation"
import { buildMealCompositionInsights } from "@/lib/mealComposition"
import { resolveFoodVisual } from "@/lib/foodVisuals"
import { validateApiRequest } from "@/lib/apiSecurity"
import { tokenizeNutritionReference } from "@/lib/nutritionToken"
import { loadServerCoachContext, normalizeMealType } from "@/lib/coachServer"
import { scoreMealFit } from "@/lib/mealCoach"
import type { FoodScanItemV2 } from "@/lib/types"

const itemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  canonicalName: z.string().trim().min(1).max(120).optional(),
  estimatedGrams: z.number().min(1).max(3000),
  gramsRange: z.object({ low: z.number().min(1).max(3000), high: z.number().min(1).max(3000) }),
  portionConfidence: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  hiddenIngredientsLikely: z.boolean().default(false),
  uncertaintyReasons: z.array(z.string().max(160)).max(3).default([]),
  componentId: z.string().max(80).optional(),
  evidence: z.enum(["visible", "likely_hidden", "user_confirmed"]).optional(),
  role: z.enum(["protein", "plant", "carb", "fat", "sauce", "mixed"]).optional(),
})

const assumptionSchema = z.object({
  id: z.string().max(80),
  ingredientKey: z.enum(["added_oil", "sauce"]),
  name: z.string().trim().min(1).max(80),
  reason: z.string().max(180),
}).nullable()

const payloadSchema = z.object({
  locale: z.string().optional(),
  dishName: z.string().trim().max(120).optional(),
  items: z.array(itemSchema).min(1).max(8),
  assumption: assumptionSchema.optional(),
  includeFit: z.boolean().optional(),
  mealType: z.string().max(40).optional(),
  clarification: z.object({
    type: z.enum(["portion_size", "total_weight", "hidden_ingredients"]),
    answer: z.union([z.string().max(40), z.number().min(0).max(3000)]),
    optionId: z.string().max(40).optional(),
    customGrams: z.number().min(1).max(3000).optional(),
  }).nullable().optional(),
})

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 96_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required" }, { status: 401 })
  const parsed = payloadSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_reconciliation" }, { status: 400 })
  const locale = normalizeLocale(parsed.data.locale)
  const adjusted = applyClarification(parsed.data.items, parsed.data.clarification)
  const items: FoodScanItemV2[] = await Promise.all(adjusted.map(async (item, index) => {
    const reference = await findNutritionReference(item.name, locale, "global", item.canonicalName ? [item.canonicalName] : [])
    const reconciled = reconcileScanItem({
      ...item,
      componentId: item.componentId || `component-${index + 1}`,
      evidence: item.evidence || "visible",
      role: item.role || "mixed",
      visual: resolveFoodVisual({ name: item.name }),
    }, reference ?? undefined, item.estimatedGrams)
    if (!reconciled.reference) return reconciled
    const signedReference = tokenizeNutritionReference(auth.user.id, reconciled.reference, reconciled.name)
    return { ...reconciled, visual: signedReference.visual ?? reconciled.visual, reference: signedReference, referenceToken: signedReference.referenceToken }
  }))

  const hiddenAddition = confirmedHiddenIngredient(parsed.data.assumption ?? null, parsed.data.clarification, locale)
  if (hiddenAddition && hiddenAddition.grams > 0) {
    const reference = await findNutritionReference(hiddenAddition.lookupName, locale)
    const addition = reconcileScanItem({
      name: hiddenAddition.name,
      estimatedGrams: hiddenAddition.grams,
      gramsRange: { low: hiddenAddition.grams, high: hiddenAddition.grams },
      portionConfidence: 1,
      confidence: 1,
      hiddenIngredientsLikely: false,
      uncertaintyReasons: [],
      componentId: parsed.data.assumption?.id || `component-confirmed-${hiddenAddition.kind}`,
      evidence: "user_confirmed",
      role: hiddenAddition.kind === "added_oil" ? "fat" : "sauce",
      visual: resolveFoodVisual({ name: hiddenAddition.lookupName }),
    }, reference ?? undefined, hiddenAddition.grams)
    if (addition.reference) {
      const signedReference = tokenizeNutritionReference(auth.user.id, addition.reference, addition.name)
      items.push({ ...addition, visual: signedReference.visual ?? addition.visual, reference: signedReference, referenceToken: signedReference.referenceToken })
    } else {
      items.push(addition)
    }
  }

  const compositionInsights = buildMealCompositionInsights({ locale, items: compositionItems(items) })
  const dishName = parsed.data.dishName || localizedDishName(locale)
  const components = items.map((item, index) => ({
    id: item.componentId || `component-${index + 1}`,
    name: item.name,
    evidence: item.evidence || "visible" as const,
    role: item.role || "mixed" as const,
    estimatedGrams: item.estimatedGrams,
    gramsRange: item.gramsRange,
    confidence: item.confidence,
    visual: item.visual ?? resolveFoodVisual({ name: item.name }),
  }))
  const fit = parsed.data.includeFit ? await scoreForToday(auth, items, parsed.data.mealType) : null
  return nativeJson(request, {
    version: 3,
    dishName,
    items,
    components,
    assumption: null,
    compositionInsights,
    visual: resolveFoodVisual({ name: dishName }),
    clarification: null,
    fit,
    generatedAt: new Date().toISOString(),
  })
}

async function scoreForToday(auth: NonNullable<Awaited<ReturnType<typeof authenticateRequest>>>, items: FoodScanItemV2[], mealType?: string) {
  const context = await loadServerCoachContext(auth)
  return scoreMealFit({
    items,
    mealType: normalizeMealType(mealType, auth.timeZone),
    caloriesTarget: context.targets.calories,
    proteinTarget: context.targets.protein,
    caloriesConsumed: context.today.calories,
    proteinConsumed: context.today.protein,
    trainingStatus: context.training.status,
    recoveryLow: context.recovery.readinessRange?.low,
  })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}

function applyClarification(items: z.infer<typeof itemSchema>[], clarification: z.infer<typeof payloadSchema>["clarification"]) {
  if (!clarification || clarification.type === "hidden_ingredients") return items
  if (clarification.type === "portion_size") {
    const answer = String(clarification.answer).toLocaleLowerCase()
    const numeric = numericAnswer(clarification.answer)
    const factor = /small|klein|küçük/.test(answer) ? 0.8 : /large|groß|büyük/.test(answer) ? 1.25 : numeric ? numeric / items[0].estimatedGrams : 1
    return items.map((item) => ({ ...item, estimatedGrams: rounded(item.estimatedGrams * factor) }))
  }
  const total = numericAnswer(clarification.answer)
  if (!total) return items
  const estimatedTotal = items.reduce((sum, item) => sum + item.estimatedGrams, 0)
  const factor = total / Math.max(1, estimatedTotal)
  return items.map((item) => ({ ...item, estimatedGrams: rounded(item.estimatedGrams * factor) }))
}

function confirmedHiddenIngredient(
  assumption: z.infer<typeof assumptionSchema>,
  clarification: z.infer<typeof payloadSchema>["clarification"],
  locale: "de" | "en" | "tr",
) {
  if (!clarification || clarification.type !== "hidden_ingredients") return null
  const option = clarification.optionId || String(clarification.answer).toLocaleLowerCase()
  const grams = clarification.customGrams ?? hiddenIngredientGrams(option, clarification.answer)
  if (grams <= 0) return null
  const kind = assumption?.ingredientKey || "added_oil"
  const copy = hiddenIngredientCopy[locale][kind]
  return { kind, grams, name: assumption?.name || copy.name, lookupName: copy.lookupName }
}

function hiddenIngredientGrams(option: string, answer: string | number) {
  if (/^(none|no|nein|kein|yok|hayır|hayir)$/.test(option)) return 0
  if (/2tbsp|2\s*(el|tbsp|yemek)/.test(option)) return 30
  if (/^(tbsp|1\s*(el|tbsp|yemek))/.test(option)) return 15
  if (/^(tsp|1\s*(tl|tsp|çay|cay))/.test(option)) return 5
  if (/little|wenig|az/.test(option)) return 5
  if (/lot|viel|çok|cok/.test(option)) return 30
  if (/normal/.test(option)) return 15
  return numericAnswer(answer) ?? 0
}

function compositionItems(items: FoodScanItemV2[]) {
  return items.flatMap((item) => item.reference ? [{
    name: item.name,
    grams: item.estimatedGrams,
    calories: item.calories,
    protein: item.protein,
    fiber: rounded(item.reference.per100g.fiber * item.estimatedGrams / 100),
    sourceFoodId: item.reference.sourceFoodId,
  }] : [])
}

function numericAnswer(answer: string | number) {
  const value = typeof answer === "number" ? answer : Number(answer.replace(/[^0-9.,]/g, "").replace(",", "."))
  return Number.isFinite(value) && value > 0 ? value : null
}

function localizedDishName(locale: "de" | "en" | "tr") {
  return locale === "de" ? "Analysierte Mahlzeit" : locale === "tr" ? "Analiz edilen öğün" : "Analyzed meal"
}

const hiddenIngredientCopy = {
  de: { added_oil: { name: "Zusätzliches Öl", lookupName: "Olivenöl" }, sauce: { name: "Bestätigte Sauce", lookupName: "Sauce" } },
  en: { added_oil: { name: "Added oil", lookupName: "Olive oil" }, sauce: { name: "Confirmed sauce", lookupName: "Sauce" } },
  tr: { added_oil: { name: "Ek yağ", lookupName: "Zeytinyağı" }, sauce: { name: "Onaylanan sos", lookupName: "Sos" } },
} as const

function rounded(value: number) {
  return Math.round(value * 10) / 10
}
