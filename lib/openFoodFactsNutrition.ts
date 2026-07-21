import type { MicroNutrientKey, NutrientAmounts, NutrientKey } from "@kryvio/core"

export type OpenFoodFactsNutrition = {
  amounts: NutrientAmounts
  availableNutrients: NutrientKey[]
}

export function normalizeOpenFoodFactsNutrition(product: unknown): OpenFoodFactsNutrition {
  const source = record(product)
  const legacy = record(source.nutriments)
  const structured = record(record(record(source.nutrition).aggregated_set).nutrients)

  const calories = firstValue([
    legacy["energy-kcal_100g"],
    legacy["energy-kcal"],
    structuredNutrient(structured, "energy-kcal"),
  ]) ?? fromKilojoules(firstValue([
    legacy["energy-kj_100g"],
    legacy["energy-kj"],
    structuredNutrient(structured, "energy-kj"),
  ]))

  const primary = {
    calories,
    protein: nutrient(legacy, structured, ["proteins", "protein"]),
    carbs: nutrient(legacy, structured, ["carbohydrates", "carbohydrate"]),
    fat: nutrient(legacy, structured, ["fat", "total-fat"]),
    fiber: nutrient(legacy, structured, ["fiber", "fibre"]),
    sugar: nutrient(legacy, structured, ["sugars", "sugar"]),
    salt: nutrient(legacy, structured, ["salt"]),
  }

  const micros = compactMicros({
    calcium: micro(legacy, structured, ["calcium"], "mg", 1000),
    iron: micro(legacy, structured, ["iron"], "mg", 1000),
    magnesium: micro(legacy, structured, ["magnesium"], "mg", 1000),
    potassium: micro(legacy, structured, ["potassium"], "mg", 1000),
    zinc: micro(legacy, structured, ["zinc"], "mg", 1000),
    vitaminD: micro(legacy, structured, ["vitamin-d", "vitamin-d-(d2-+-d3)"], "ug", 1_000_000),
    vitaminB12: micro(legacy, structured, ["vitamin-b12", "vitamin-b-12"], "ug", 1_000_000),
    omega3: micro(legacy, structured, ["omega-3-fat", "fatty-acids-total-n-3"], "g", 1),
  })

  const amounts: NutrientAmounts = {
    calories: safe(primary.calories),
    protein: safe(primary.protein),
    carbs: safe(primary.carbs),
    fat: safe(primary.fat),
    fiber: safe(primary.fiber),
    sugar: safe(primary.sugar),
    salt: safe(primary.salt),
    micros,
  }
  const availableNutrients = [
    ...Object.entries(primary).filter(([, value]) => value !== undefined).map(([key]) => key as NutrientKey),
    ...Object.keys(micros) as MicroNutrientKey[],
  ]
  return { amounts, availableNutrients }
}

function nutrient(legacy: Record<string, unknown>, structured: Record<string, unknown>, names: string[]) {
  return firstValue(names.flatMap((name) => [legacy[`${name}_100g`], legacy[name], structuredNutrient(structured, name)]))
}

function micro(
  legacy: Record<string, unknown>,
  structured: Record<string, unknown>,
  names: string[],
  targetUnit: "mg" | "ug" | "g",
  legacyFactor: number,
) {
  for (const name of names) {
    const legacyValue = finite(legacy[`${name}_100g`] ?? legacy[name])
    if (legacyValue !== undefined) return legacyValue * legacyFactor
    const entry = record(structured[name])
    const value = finite(entry.value_computed ?? entry.value)
    if (value !== undefined) return convertUnit(value, String(entry.unit || "g"), targetUnit)
  }
  return undefined
}

function structuredNutrient(structured: Record<string, unknown>, name: string) {
  const entry = record(structured[name])
  return entry.value_computed ?? entry.value
}

function compactMicros(input: Partial<Record<MicroNutrientKey, number | undefined>>) {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined && Number.isFinite(value)).map(([key, value]) => [key, round(Number(value))])) as NutrientAmounts["micros"]
}

function convertUnit(value: number, from: string, to: "mg" | "ug" | "g") {
  const normalized = from.toLowerCase().replace("µ", "u").replace("μ", "u")
  const grams = normalized === "mg" ? value / 1000 : normalized === "ug" || normalized === "mcg" ? value / 1_000_000 : value
  return to === "mg" ? grams * 1000 : to === "ug" ? grams * 1_000_000 : grams
}

function fromKilojoules(value: number | undefined) {
  return value === undefined ? undefined : value / 4.184
}

function firstValue(values: unknown[]) {
  for (const value of values) {
    const parsed = finite(value)
    if (parsed !== undefined) return parsed
  }
  return undefined
}

function finite(value: unknown) {
  if (value === null || value === undefined || value === "") return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

function safe(value: number | undefined) {
  return round(value ?? 0)
}

function round(value: number) {
  return Math.round(Math.max(0, value) * 10) / 10
}

function record(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? value as Record<string, any> : {}
}
