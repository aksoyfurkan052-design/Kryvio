import type { MealCompositionInsight, ProductLocale } from "@kryvio/core"

export type MealCompositionItem = {
  name: string
  grams: number
  calories: number
  protein: number
  fiber: number
  sourceFoodId?: string
}

export function buildMealCompositionInsights(input: { locale: ProductLocale; items: MealCompositionItem[] }): MealCompositionInsight[] {
  if (!input.items.length) return []
  const totals = input.items.reduce((sum, item) => ({
    calories: sum.calories + Math.max(0, item.calories),
    protein: sum.protein + Math.max(0, item.protein),
    fiber: sum.fiber + Math.max(0, item.fiber),
  }), { calories: 0, protein: 0, fiber: 0 })
  const oilItems = input.items.filter(isConfirmedOil)
  const oilGrams = oilItems.reduce((sum, item) => sum + Math.max(0, item.grams), 0)
  const oilCalories = oilItems.reduce((sum, item) => sum + Math.max(0, item.calories), 0)
  const oilShare = totals.calories > 0 ? oilCalories / totals.calories : 0
  const proteinDensity = totals.calories > 0 ? totals.protein * 100 / totals.calories : 0
  const copy = compositionCopy[input.locale]
  const insights: MealCompositionInsight[] = []

  if (oilGrams >= 15 || oilShare >= 0.25) insights.push({ key: "high_added_oil", tone: "caution", message: copy.highOil(Math.round(oilGrams)), value: Math.round(oilGrams * 10) / 10 })
  if (totals.protein >= 20 && proteinDensity >= 5) insights.push({ key: "protein_present", tone: "positive", message: copy.protein(Math.round(totals.protein)), value: Math.round(totals.protein * 10) / 10 })
  else if (totals.calories >= 150 && proteinDensity < 5) insights.push({ key: "low_protein_density", tone: "caution", message: copy.lowProtein, value: Math.round(proteinDensity * 10) / 10 })
  if (totals.fiber < 3 && totals.calories >= 200) insights.push({ key: "low_plant_coverage", tone: "neutral", message: copy.lowPlants, value: Math.round(totals.fiber * 10) / 10 })
  if (!insights.some((item) => item.tone === "caution") && totals.protein >= 20 && totals.fiber >= 3) insights.push({ key: "balanced_composition", tone: "positive", message: copy.balanced })
  return insights.slice(0, 3)
}

function isConfirmedOil(item: MealCompositionItem) {
  const value = `${item.sourceFoodId || ""} ${item.name}`.toLocaleLowerCase("en").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  return /olive-oil|olive oil|olivenol|zeytinyagi|added oil|zusatzliches ol|ek yag/.test(value)
}

const compositionCopy = {
  de: {
    highOil: (grams: number) => `Bestätigtes Öl erhöht die Energiedichte deutlich${grams ? ` (${grams} g)` : ""}.`,
    protein: (grams: number) => `Die Mahlzeit liefert eine klare Proteinquelle mit rund ${grams} g Protein.`,
    lowProtein: "Für die Energiemenge ist die Proteindichte niedrig.",
    lowPlants: "Eine zusätzliche Gemüse- oder Ballaststoffquelle würde die Mahlzeit abrunden.",
    balanced: "Protein und pflanzliche Komponenten sind ausgewogen kombiniert.",
  },
  en: {
    highOil: (grams: number) => `Confirmed added oil raises the energy density${grams ? ` (${grams} g)` : ""}.`,
    protein: (grams: number) => `This meal contains a clear protein source with about ${grams} g protein.`,
    lowProtein: "Protein density is low for the amount of energy.",
    lowPlants: "An additional vegetable or fiber source would round out the meal.",
    balanced: "Protein and plant components are balanced well.",
  },
  tr: {
    highOil: (grams: number) => `Onaylanan ek yağ enerji yoğunluğunu belirgin artırıyor${grams ? ` (${grams} g)` : ""}.`,
    protein: (grams: number) => `Bu öğün yaklaşık ${grams} g protein içeren belirgin bir protein kaynağı sunuyor.`,
    lowProtein: "Enerji miktarına göre protein yoğunluğu düşük.",
    lowPlants: "Ek bir sebze veya lif kaynağı öğünü tamamlar.",
    balanced: "Protein ve bitkisel bileşenler dengeli şekilde birleşiyor.",
  },
} as const
