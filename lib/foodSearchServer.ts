import { normalizeOpenFoodFacts, normalizeUsdaFoods, rankAndDedupeFoods, searchLocalFoods } from "@/lib/foodSearch"
import type { FoodSearchResult, Locale } from "@/lib/types"

export type FoodProviderStatus = { local: "ok"; openFoodFacts: "ok" | "unavailable"; usda: "ok" | "unavailable" | "not_configured" }

export async function searchAllFoodProviders(query: string, locale: Locale, country: string) {
  const local = searchLocalFoods(query, locale)
  const [off, usda] = await Promise.allSettled([
    searchOpenFoodFacts(query, locale, country),
    searchUsda(query, locale, country),
  ])
  const results = rankAndDedupeFoods([
    ...local,
    ...(off.status === "fulfilled" ? off.value : []),
    ...(usda.status === "fulfilled" ? usda.value : []),
  ], query, locale)
  const providers: FoodProviderStatus = {
    local: "ok",
    openFoodFacts: off.status === "fulfilled" ? "ok" : "unavailable",
    usda: !process.env.USDA_FDC_API_KEY ? "not_configured" : usda.status === "fulfilled" ? "ok" : "unavailable",
  }
  return { results, providers }
}

export async function findNutritionReference(query: string, locale: Locale, country = "global", alternateQueries: string[] = []): Promise<FoodSearchResult | null> {
  const queries = buildNutritionLookupQueries(query, alternateQueries)
  for (const candidate of queries) {
    const local = searchLocalFoods(candidate, locale)[0]
    if (local && matchConfidence(local, candidate) >= 0.8) return local
  }

  // Canonical English terms work reliably with USDA; the localized display name remains unchanged.
  const externalQueries = [...new Set([...alternateQueries, ...queries])].filter(Boolean).slice(0, 3)
  for (const candidate of externalQueries) {
    const providerLocale: Locale = candidate !== query ? "en" : locale
    const { results } = await searchAllFoodProviders(candidate, providerLocale, country)
    const match = results.find((result) => result.quality !== "limited") ?? results[0]
    if (match) return match
  }
  return null
}

export function buildNutritionLookupQueries(query: string, alternateQueries: string[] = []) {
  const translated = commonEnglishFoodName(query)
  const candidates = [query, ...alternateQueries, translated]
  const canonicalStaples = candidates.map(canonicalStapleFoodName)
  return [...new Set([...candidates, ...canonicalStaples].map((value) => value.trim()).filter(Boolean))]
}

/**
 * Normalizes only neutral preparation descriptions used by image analysis.
 * Foods whose preparation materially changes nutrition deliberately fall
 * through to the external providers instead of being treated as a plain staple.
 */
export function canonicalStapleFoodName(value: string) {
  const normalized = normalizeFoodTerm(value)
  if (!normalized || altersNutritionPattern.test(normalized)) return ""

  const withoutPreparation = normalized
    .split(" ")
    .filter((token) => !neutralPreparationTokens.has(token))
    .join(" ")
    .trim()

  const aliases: Record<string, string> = {
    "chicken": "chicken breast",
    "chicken breast": "chicken breast",
    "turkey breast": "turkey breast",
    "lean beef": "lean beef",
    "ground beef": "ground beef",
    "minced beef": "ground beef",
    "white rice": "rice",
    "basmati rice": "rice",
    "brown rice": "brown rice",
    "rice": "rice",
    "broccoli": "broccoli",
    "avocado": "avocado",
    "salmon": "salmon",
    "tuna": "tuna",
    "egg": "egg",
    "lentils": "lentils",
    "chickpeas": "chickpeas",
    "pasta": "pasta",
    "potato": "potato",
    "sweet potato": "sweet potato",
    "tomato": "tomato",
    "onion": "onion",
    "cucumber": "cucumber",
    "bell pepper": "bell pepper",
    "spinach": "spinach",
  }

  return aliases[withoutPreparation] ?? commonEnglishFoodName(withoutPreparation)
}

async function searchOpenFoodFacts(query: string, locale: Locale, country: string) {
  const params = new URLSearchParams({
    search_terms: query,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: "12",
    fields: ["code", "product_name", `product_name_${locale}`, "product_name_en", "generic_name", "brands", "image_front_small_url", "nutriments", "completeness", "last_modified_t"].join(","),
  })
  if (country && country !== "global") {
    params.set("tagtype_0", "countries")
    params.set("tag_contains_0", "contains")
    params.set("tag_0", country)
  }
  const response = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?${params}`, {
    headers: { "User-Agent": "Kryvio/32.0 (nutrition reconciliation; contact via production domain)" },
    signal: AbortSignal.timeout(5000),
    next: { revalidate: 60 * 60 * 6 },
  })
  if (!response.ok) throw new Error(`off_${response.status}`)
  const payload = await response.json() as { products?: unknown[] }
  return normalizeOpenFoodFacts(Array.isArray(payload.products) ? payload.products : [], locale, country)
}

async function searchUsda(query: string, locale: Locale, country: string) {
  const apiKey = process.env.USDA_FDC_API_KEY
  if (!apiKey) return []
  const response = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, pageSize: 10, dataType: ["Foundation", "SR Legacy", "Survey (FNDDS)", "Branded"] }),
    signal: AbortSignal.timeout(5000),
    next: { revalidate: 60 * 60 * 12 },
  })
  if (!response.ok) throw new Error(`usda_${response.status}`)
  const payload = await response.json() as { foods?: unknown[] }
  return normalizeUsdaFoods(Array.isArray(payload.foods) ? payload.foods : [], locale, country)
}

function matchConfidence(result: FoodSearchResult, query: string) {
  const normalizedName = result.name.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  const normalizedQuery = query.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  return normalizedName === normalizedQuery ? 1 : normalizedName.includes(normalizedQuery) || normalizedQuery.includes(normalizedName) ? 0.82 : 0.5
}

const neutralPreparationTokens = new Set([
  "baked", "boiled", "boneless", "chopped", "cooked", "diced", "fresh", "grilled",
  "plain", "raw", "roasted", "skinless", "sliced", "steamed",
])

const altersNutritionPattern = /\b(battered|breaded|burger|candy|chips|creamy|crispy|curry|fried|pizza|protein bar|sandwich|sauce|stew|sweetened|wrap)\b/

function normalizeFoodTerm(value: string) {
  return value.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
}

function commonEnglishFoodName(value: string) {
  const normalized = normalizeFoodTerm(value)
  const exact: Record<string, string> = {
    "hahnchenbrust": "chicken breast", "tavuk gogsu": "chicken breast",
    "hackfleisch": "ground beef", "rinderhackfleisch": "ground beef", "kiyma": "ground beef",
    "tomate": "tomato", "domates": "tomato", "tomatensuppe": "tomato soup", "domates corbasi": "tomato soup",
    "zwiebelsuppe": "onion soup", "sogan corbasi": "onion soup",
    "reis": "rice", "pirinc": "rice", "kartoffel": "potato", "patates": "potato",
    "lachs": "salmon", "somon": "salmon", "ei": "egg", "yumurta": "egg",
    "kase": "cheese", "peynir": "cheese", "brot": "bread", "ekmek": "bread",
    "nudeln": "pasta", "makarna": "pasta", "joghurt": "yogurt", "yogurt": "yogurt",
    "zwiebel": "onion", "sogan": "onion", "gurke": "cucumber", "salatalik": "cucumber",
    "paprika": "bell pepper", "biber": "bell pepper", "salat": "lettuce", "marul": "lettuce",
    "schinken": "ham", "jambon": "ham", "butter": "butter", "tereyagi": "butter",
    "bohnen": "beans", "fasulye": "beans", "linsen": "lentils", "mercimek": "lentils",
  }
  return exact[normalized] ?? ""
}
