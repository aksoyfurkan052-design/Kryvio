import type { FoodSearchResult, Locale } from "@/lib/types"
import { nutrientProfileFromServing, type NutrientKey } from "@kryvio/core"
import { nutrientAmounts } from "@/lib/nutritionProfile"
import { resolveFoodVisual } from "@/lib/foodVisuals"
import { normalizeOpenFoodFactsNutrition } from "@/lib/openFoodFactsNutrition"

type LocalFood = {
  id: string
  names: Record<Locale, string>
  aliases: string[]
  servingGrams: number
  servingLabel: Record<Locale, string>
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  sugar: number
  salt: number
}

const serving100 = { de: "100 g", en: "100 g", tr: "100 g" } as const
const servingPiece = { de: "1 Portion", en: "1 serving", tr: "1 porsiyon" } as const

export const globalStaples: LocalFood[] = [
  staple("chicken-breast", ["Hähnchenbrust", "Chicken breast", "Tavuk göğsü"], ["chicken", "hähnchen", "tavuk"], 165, 31, 0, 3.6, 0, 0, 0.18),
  staple("turkey-breast", ["Putenbrust", "Turkey breast", "Hindi göğsü"], ["turkey", "pute", "hindi"], 135, 29, 0, 1.6, 0, 0, 0.13),
  staple("lean-beef", ["Mageres Rindfleisch", "Lean beef", "Yağsız dana eti"], ["beef", "rind", "dana"], 187, 29, 0, 7, 0, 0, 0.18),
  staple("salmon", ["Lachs", "Salmon", "Somon"], ["lachs", "salmon", "somon"], 208, 20, 0, 13, 0, 0, 0.15),
  staple("tuna", ["Thunfisch in Wasser", "Tuna in water", "Suda ton balığı"], ["tuna", "thunfisch", "ton balığı"], 116, 26, 0, 1, 0, 0, 0.8),
  staple("egg", ["Ei", "Egg", "Yumurta"], ["egg", "ei", "yumurta"], 143, 13, 0.7, 9.5, 0, 0.4, 0.36, 60, servingPiece),
  staple("greek-yogurt", ["Griechischer Joghurt 2%", "Greek yogurt 2%", "Süzme yoğurt %2"], ["yogurt", "joghurt", "yoğurt"], 73, 10, 3.9, 2, 0, 3.9, 0.1),
  staple("skyr", ["Skyr natur", "Plain skyr", "Sade skyr"], ["skyr"], 63, 11, 4, 0.2, 0, 4, 0.1),
  staple("cottage-cheese", ["Hüttenkäse", "Cottage cheese", "Lor peyniri"], ["cottage", "hüttenkäse", "lor"], 98, 12, 3.4, 4.3, 0, 2.7, 0.75),
  staple("tofu", ["Tofu natur", "Plain tofu", "Sade tofu"], ["tofu"], 144, 17, 2.8, 8.7, 2.3, 0.6, 0.03),
  staple("lentils", ["Linsen, gekocht", "Lentils, cooked", "Mercimek, pişmiş"], ["lentil", "linsen", "mercimek"], 116, 9, 20, 0.4, 7.9, 1.8, 0.01),
  staple("chickpeas", ["Kichererbsen, gekocht", "Chickpeas, cooked", "Nohut, pişmiş"], ["chickpea", "kichererbse", "nohut"], 164, 8.9, 27.4, 2.6, 7.6, 4.8, 0.02),
  staple("white-rice", ["Basmatireis, gekocht", "Basmati rice, cooked", "Basmati pirinç, pişmiş"], ["rice", "reis", "pirinç"], 121, 3.5, 25.2, 0.4, 0.4, 0, 0.01),
  staple("brown-rice", ["Vollkornreis, gekocht", "Brown rice, cooked", "Esmer pirinç, pişmiş"], ["brown rice", "vollkornreis", "esmer pirinç"], 123, 2.7, 25.6, 1, 1.6, 0.2, 0.01),
  staple("bulgur", ["Bulgur, gekocht", "Bulgur, cooked", "Bulgur, pişmiş"], ["bulgur"], 83, 3.1, 18.6, 0.2, 4.5, 0.1, 0.01),
  staple("pasta", ["Pasta, gekocht", "Pasta, cooked", "Makarna, pişmiş"], ["pasta", "nudeln", "makarna"], 158, 5.8, 30.9, 0.9, 1.8, 0.6, 0.01),
  staple("oats", ["Haferflocken", "Rolled oats", "Yulaf ezmesi"], ["oats", "hafer", "yulaf"], 372, 13.5, 58.7, 7, 10, 1, 0.01),
  staple("potato", ["Kartoffeln, gekocht", "Potatoes, boiled", "Patates, haşlanmış"], ["potato", "kartoffel", "patates"], 87, 1.9, 20.1, 0.1, 1.8, 0.9, 0.01),
  staple("sweet-potato", ["Süßkartoffel", "Sweet potato", "Tatlı patates"], ["sweet potato", "süßkartoffel", "tatlı patates"], 90, 2, 20.7, 0.2, 3.3, 6.5, 0.09),
  staple("wholegrain-bread", ["Vollkornbrot", "Wholegrain bread", "Tam tahıllı ekmek"], ["bread", "brot", "ekmek"], 247, 13, 41, 3.4, 7, 5.7, 1.05),
  staple("banana", ["Banane", "Banana", "Muz"], ["banana", "banane", "muz"], 89, 1.1, 22.8, 0.3, 2.6, 12.2, 0.01, 120, servingPiece),
  staple("apple", ["Apfel", "Apple", "Elma"], ["apple", "apfel", "elma"], 52, 0.3, 13.8, 0.2, 2.4, 10.4, 0, 180, servingPiece),
  staple("avocado", ["Avocado", "Avocado", "Avokado"], ["avocado", "avokado"], 160, 2, 8.5, 14.7, 6.7, 0.7, 0.02),
  staple("broccoli", ["Brokkoli", "Broccoli", "Brokoli"], ["broccoli", "brokkoli", "brokoli"], 35, 2.4, 7.2, 0.4, 3.3, 1.4, 0.04),
  staple("spinach", ["Spinat", "Spinach", "Ispanak"], ["spinach", "spinat", "ıspanak"], 23, 2.9, 3.6, 0.4, 2.2, 0.4, 0.08),
  staple("olive-oil", ["Olivenöl", "Olive oil", "Zeytinyağı"], ["oil", "öl", "yağ"], 884, 0, 0, 100, 0, 0, 0),
  staple("ground-beef", ["Rinderhackfleisch, gegart", "Ground beef, cooked", "Pişmiş dana kıyma"], ["ground beef", "minced beef", "hackfleisch", "rinderhack", "kıyma", "kiyma"], 250, 26, 0, 17, 0, 0, 0.18),
  staple("tomato", ["Tomate", "Tomato", "Domates"], ["tomato", "tomate", "domates"], 18, 0.9, 3.9, 0.2, 1.2, 2.6, 0.01),
  staple("onion", ["Zwiebel", "Onion", "Soğan"], ["onion", "zwiebel", "soğan", "sogan"], 40, 1.1, 9.3, 0.1, 1.7, 4.2, 0.01),
  staple("cucumber", ["Gurke", "Cucumber", "Salatalık"], ["cucumber", "gurke", "salatalık", "salatalik"], 15, 0.7, 3.6, 0.1, 0.5, 1.7, 0.01),
  staple("bell-pepper", ["Paprika", "Bell pepper", "Dolmalık biber"], ["bell pepper", "paprika", "biber"], 31, 1, 6, 0.3, 2.1, 4.2, 0.01),
  staple("lettuce", ["Blattsalat", "Lettuce", "Marul"], ["lettuce", "salat", "blattsalat", "marul"], 15, 1.4, 2.9, 0.2, 1.3, 0.8, 0.02),
  staple("cheddar", ["Cheddar", "Cheddar cheese", "Cheddar peyniri"], ["cheese", "käse", "kase", "peynir", "cheddar"], 403, 24.9, 1.3, 33.1, 0, 0.5, 1.55),
  staple("deli-ham", ["Kochschinken", "Cooked ham", "Pişmiş jambon"], ["ham", "schinken", "kochschinken", "jambon"], 145, 21, 1.5, 5.5, 0, 1.2, 2),
  staple("butter", ["Butter", "Butter", "Tereyağı"], ["butter", "tereyağı", "tereyagi"], 717, 0.9, 0.1, 81.1, 0, 0.1, 0.03),
  staple("almonds", ["Mandeln", "Almonds", "Badem"], ["almonds", "mandeln", "badem"], 579, 21.2, 21.6, 49.9, 12.5, 4.4, 0.01),
  staple("whey", ["Molkenprotein", "Whey protein", "Peynir altı suyu proteini"], ["whey", "proteinpulver", "protein tozu"], 390, 78, 8, 7, 2, 5, 0.5),
]

function staple(
  id: string,
  names: [string, string, string],
  aliases: string[],
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  fiber: number,
  sugar: number,
  salt: number,
  servingGrams = 100,
  servingLabel: Record<Locale, string> = serving100,
): LocalFood {
  return { id, names: { de: names[0], en: names[1], tr: names[2] }, aliases, servingGrams, servingLabel, calories, protein, carbs, fat, fiber, sugar, salt }
}

export function searchLocalFoods(query: string, locale: Locale): FoodSearchResult[] {
  const normalized = normalizeQuery(query)
  return globalStaples
    .map((food) => ({ food, score: foodScore(normalized, [food.names[locale], ...Object.values(food.names), ...food.aliases]) }))
    .filter((entry) => !normalized || entry.score > 0)
    .sort((a, b) => b.score - a.score || a.food.names[locale].localeCompare(b.food.names[locale]))
    .slice(0, normalized ? 8 : 6)
    .map(({ food }) => withProfile({
      id: `local:${food.id}`,
      name: food.names[locale],
      servingGrams: food.servingGrams,
      servingLabel: food.servingLabel[locale],
      calories: scale(food.calories, food.servingGrams),
      protein: scale(food.protein, food.servingGrams),
      carbs: scale(food.carbs, food.servingGrams),
      fat: scale(food.fat, food.servingGrams),
      fiber: scale(food.fiber, food.servingGrams),
      sugar: scale(food.sugar, food.servingGrams),
      salt: scale(food.salt, food.servingGrams),
      source: "local",
      group: "staples",
      sourceLabel: "Kryvio verified staple",
      quality: "verified",
    }))
}

export function normalizeOpenFoodFacts(products: unknown[], locale: Locale, country: string): FoodSearchResult[] {
  return products.flatMap((raw, index) => {
    const product = asRecord(raw)
    const name = localizedProductName(product, locale)
    if (!name) return []
    const nutrition = normalizeOpenFoodFactsNutrition(product)
    if (nutrition.amounts.calories <= 0 && nutrition.availableNutrients.length === 0) return []
    const barcode = text(product.code)
    const completeness = number(product.completeness)
    const result: FoodSearchResult = {
      id: `off:${barcode || index}`,
      name,
      brand: text(product.brands) || undefined,
      imageUrl: secureImage(product.image_front_small_url ?? product.image_front_url),
      barcode: barcode || undefined,
      servingGrams: 100,
      servingLabel: "100 g",
      ...nutrition.amounts,
      source: "open_food_facts" as const,
      group: "brands" as const,
      sourceLabel: "Open Food Facts",
      dataAge: dateLabel(product.last_modified_t ?? product.last_modified_datetime),
      quality: completeness >= 0.75 ? "good" as const : "limited" as const,
      country,
      availableNutrients: nutrition.availableNutrients,
    }
    return [withProfile(result)]
  })
}

export function normalizeUsdaFoods(foods: unknown[], locale: Locale, country: string): FoodSearchResult[] {
  return foods.flatMap((raw, index) => {
    const food = asRecord(raw)
    const nutrients = Array.isArray(food.foodNutrients) ? food.foodNutrients.map(asRecord) : []
    const nutrient = (names: string[], numbers: string[] = []) => {
      const match = nutrients.find((item) => names.includes(text(item.nutrientName).toLowerCase()) || numbers.includes(text(item.nutrientNumber)))
      return number(match?.value)
    }
    const optionalNutrient = (names: string[], numbers: string[] = []) => {
      const match = nutrients.find((item) => names.includes(text(item.nutrientName).toLowerCase()) || numbers.includes(text(item.nutrientNumber)))
      return match ? number(match.value) : undefined
    }
    const name = titleCase(text(food.description))
    if (!name) return []
    const calories = nutrient(["energy"], ["208"])
    if (calories <= 0) return []
    const sodiumMg = nutrient(["sodium, na"], ["307"])
    const fdcId = text(food.fdcId) || String(index)
    const brand = text(food.brandOwner || food.brandName)
    const micros = compactMicros({
      calcium: optionalNutrient(["calcium, ca"], ["301"]),
      iron: optionalNutrient(["iron, fe"], ["303"]),
      magnesium: optionalNutrient(["magnesium, mg"], ["304"]),
      potassium: optionalNutrient(["potassium, k"], ["306"]),
      zinc: optionalNutrient(["zinc, zn"], ["309"]),
      vitaminD: optionalNutrient(["vitamin d (d2 + d3)"], ["328"]),
      vitaminB12: optionalNutrient(["vitamin b-12"], ["418"]),
      omega3: optionalNutrient(["fatty acids, total n-3", "fatty acids, total omega 3"], ["851"]),
    })
    const result: FoodSearchResult = {
      id: `usda:${fdcId}`,
      name,
      brand: brand || undefined,
      servingGrams: 100,
      servingLabel: "100 g",
      calories: round(calories),
      protein: round(nutrient(["protein"], ["203"])),
      carbs: round(nutrient(["carbohydrate, by difference"], ["205"])),
      fat: round(nutrient(["total lipid (fat)"], ["204"])),
      fiber: round(nutrient(["fiber, total dietary"], ["291"])),
      sugar: round(nutrient(["sugars, total including nlea", "sugars, total"])),
      salt: round((sodiumMg * 2.5) / 1000),
      source: "usda" as const,
      group: brand ? "brands" as const : "staples" as const,
      sourceLabel: "USDA FoodData Central",
      dataAge: dateLabel(food.publishedDate),
      quality: nutrients.length >= 6 ? "good" as const : "limited" as const,
      country,
      micros,
      availableNutrients: [...primaryKeys(), ...Object.keys(micros)] as string[],
    }
    return [withProfile(result)]
  })
}

export function rankAndDedupeFoods(results: FoodSearchResult[], query: string, locale: Locale): FoodSearchResult[] {
  const normalized = normalizeQuery(query)
  const seen = new Set<string>()
  return results
    .map((result) => ({ result, score: foodScore(normalized, [result.name, result.brand || ""]) + sourceBoost(result.source) + qualityBoost(result.quality) }))
    .sort((a, b) => b.score - a.score || a.result.name.localeCompare(b.result.name, locale))
    .flatMap(({ result }) => {
      const key = result.barcode || normalizeQuery(`${result.name}:${result.brand || ""}`)
      if (!key || seen.has(key)) return []
      seen.add(key)
      return [result]
    })
    .slice(0, 24)
}

export function scaleFoodResult(result: FoodSearchResult, grams: number): FoodSearchResult {
  const factor = Math.max(0, grams) / Math.max(1, result.servingGrams)
  return {
    ...result,
    servingGrams: Math.max(0, grams),
    servingLabel: `${Math.max(0, grams)} g`,
    calories: round(result.calories * factor),
    protein: round(result.protein * factor),
    carbs: round(result.carbs * factor),
    fat: round(result.fat * factor),
    fiber: round(result.fiber * factor),
    sugar: round(result.sugar * factor),
    salt: round(result.salt * factor),
    micros: Object.fromEntries(Object.entries(result.micros ?? {}).map(([key, value]) => [key, round(Number(value) * factor)])),
  }
}

function withProfile(result: FoodSearchResult): FoodSearchResult {
  const visual = result.visual ?? resolveFoodVisual({
    id: result.id,
    name: result.name,
    brand: result.brand,
    imageUrl: result.imageUrl,
  })
  const nutrientProfile = nutrientProfileFromServing({
    servingGrams: result.servingGrams,
    amounts: nutrientAmounts(result),
    availableNutrients: (result.availableNutrients ?? primaryKeys()) as NutrientKey[],
    source: result.source,
    sourceFoodId: result.id,
    sourceLabel: result.sourceLabel,
    quality: result.quality,
    dataAge: result.dataAge,
    visual,
  })
  return { ...result, visual, nutrientProfile }
}

function compactMicros(input: Record<string, number | undefined>) {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined && Number.isFinite(value)).map(([key, value]) => [key, round(Number(value))]))
}

function primaryKeys() {
  return ["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt"] as const
}

function foodScore(query: string, values: string[]) {
  if (!query) return 1
  const haystacks = values.map(normalizeQuery).filter(Boolean)
  let best = 0
  for (const value of haystacks) {
    if (value === query) best = Math.max(best, 100)
    else if (value.startsWith(query)) best = Math.max(best, 72)
    else if (value.split(" ").some((token) => token.startsWith(query))) best = Math.max(best, 48)
    else if (value.includes(query)) best = Math.max(best, 30)
    const tokens = query.split(" ").filter(Boolean)
    if (tokens.length > 1 && tokens.every((token) => value.includes(token))) best = Math.max(best, 56)
  }
  return best
}

function sourceBoost(source: FoodSearchResult["source"]) {
  return source === "recent" ? 18 : source === "local" ? 12 : source === "open_food_facts" ? 6 : 4
}

function qualityBoost(quality: FoodSearchResult["quality"]) {
  return quality === "verified" ? 10 : quality === "good" ? 5 : 0
}

function localizedProductName(product: Record<string, unknown>, locale: Locale) {
  return text(product[`product_name_${locale}`]) || text(product.product_name_en) || text(product.product_name) || text(product.generic_name)
}

function normalizeQuery(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ğüşöçıß]+/gi, " ").trim()
}

function dateLabel(value: unknown) {
  if (!value) return undefined
  const numeric = Number(value)
  const date = Number.isFinite(numeric) && numeric > 1_000_000_000 ? new Date(numeric * 1000) : new Date(String(value))
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10)
}

function secureImage(value: unknown) {
  const url = text(value)
  return url.startsWith("https://") ? url : undefined
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? value as Record<string, any> : {}
}

function text(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : ""
}

function number(value: unknown) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function round(value: number) {
  return Math.round(value * 10) / 10
}

function scale(value: number, grams: number) {
  return round(value * grams / 100)
}

function titleCase(value: string) {
  if (!value) return ""
  return value.toLocaleLowerCase().replace(/(^|[\s/()-])\p{L}/gu, (match) => match.toLocaleUpperCase())
}
