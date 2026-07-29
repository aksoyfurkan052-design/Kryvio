import type { NutritionSource, SupportedLocale } from "@kryvio/core"

export type FoodDisplayAliases = Readonly<Record<SupportedLocale, string>>

export type VerifiedFoodDisplayAlias = Readonly<{
  locale: SupportedLocale
  name: string
  source: "provider_structured"
}>

export type FoodDisplayInput = Readonly<{
  name: string
  source?: NutritionSource | null
  sourceFoodId?: string | null
  verifiedAlias?: VerifiedFoodDisplayAlias | null
}>

export type FoodDisplayResolution = Readonly<{
  displayName: string
  originalName: string
  origin: "system" | "provider" | "user"
  aliasApplied: boolean
}>

const systemFoodAliases = {
  "chicken-breast": { de: "Hähnchenbrust", en: "Chicken breast", tr: "Tavuk göğsü" },
  "turkey-breast": { de: "Putenbrust", en: "Turkey breast", tr: "Hindi göğsü" },
  "lean-beef": { de: "Mageres Rindfleisch", en: "Lean beef", tr: "Yağsız dana eti" },
  salmon: { de: "Lachs", en: "Salmon", tr: "Somon" },
  tuna: { de: "Thunfisch in Wasser", en: "Tuna in water", tr: "Suda ton balığı" },
  egg: { de: "Ei", en: "Egg", tr: "Yumurta" },
  "greek-yogurt": { de: "Griechischer Joghurt 2%", en: "Greek yogurt 2%", tr: "Süzme yoğurt %2" },
  skyr: { de: "Skyr natur", en: "Plain skyr", tr: "Sade skyr" },
  "cottage-cheese": { de: "Hüttenkäse", en: "Cottage cheese", tr: "Lor peyniri" },
  tofu: { de: "Tofu natur", en: "Plain tofu", tr: "Sade tofu" },
  lentils: { de: "Linsen, gekocht", en: "Lentils, cooked", tr: "Mercimek, pişmiş" },
  chickpeas: { de: "Kichererbsen, gekocht", en: "Chickpeas, cooked", tr: "Nohut, pişmiş" },
  "white-rice": { de: "Basmatireis, gekocht", en: "Basmati rice, cooked", tr: "Basmati pirinç, pişmiş" },
  "brown-rice": { de: "Vollkornreis, gekocht", en: "Brown rice, cooked", tr: "Esmer pirinç, pişmiş" },
  bulgur: { de: "Bulgur, gekocht", en: "Bulgur, cooked", tr: "Bulgur, pişmiş" },
  pasta: { de: "Pasta, gekocht", en: "Pasta, cooked", tr: "Makarna, pişmiş" },
  oats: { de: "Haferflocken", en: "Rolled oats", tr: "Yulaf ezmesi" },
  potato: { de: "Kartoffeln, gekocht", en: "Potatoes, boiled", tr: "Patates, haşlanmış" },
  "sweet-potato": { de: "Süßkartoffel", en: "Sweet potato", tr: "Tatlı patates" },
  "wholegrain-bread": { de: "Vollkornbrot", en: "Wholegrain bread", tr: "Tam tahıllı ekmek" },
  banana: { de: "Banane", en: "Banana", tr: "Muz" },
  apple: { de: "Apfel", en: "Apple", tr: "Elma" },
  avocado: { de: "Avocado", en: "Avocado", tr: "Avokado" },
  broccoli: { de: "Brokkoli", en: "Broccoli", tr: "Brokoli" },
  spinach: { de: "Spinat", en: "Spinach", tr: "Ispanak" },
  "olive-oil": { de: "Olivenöl", en: "Olive oil", tr: "Zeytinyağı" },
  "ground-beef": { de: "Rinderhackfleisch, gegart", en: "Ground beef, cooked", tr: "Pişmiş dana kıyma" },
  tomato: { de: "Tomate", en: "Tomato", tr: "Domates" },
  onion: { de: "Zwiebel", en: "Onion", tr: "Soğan" },
  cucumber: { de: "Gurke", en: "Cucumber", tr: "Salatalık" },
  "bell-pepper": { de: "Paprika", en: "Bell pepper", tr: "Dolmalık biber" },
  lettuce: { de: "Blattsalat", en: "Lettuce", tr: "Marul" },
  cheddar: { de: "Cheddar", en: "Cheddar cheese", tr: "Cheddar peyniri" },
  "deli-ham": { de: "Kochschinken", en: "Cooked ham", tr: "Pişmiş jambon" },
  butter: { de: "Butter", en: "Butter", tr: "Tereyağı" },
  almonds: { de: "Mandeln", en: "Almonds", tr: "Badem" },
  whey: { de: "Molkenprotein", en: "Whey protein", tr: "Peynir altı suyu proteini" },
} as const satisfies Record<string, FoodDisplayAliases>

export function systemFoodDisplayAliases(sourceFoodId: string | null | undefined): FoodDisplayAliases | null {
  const id = normalizeSystemFoodId(sourceFoodId)
  return id && id in systemFoodAliases
    ? systemFoodAliases[id as keyof typeof systemFoodAliases]
    : null
}

export function systemFoodDisplayName(
  sourceFoodId: string | null | undefined,
  locale: SupportedLocale,
): string | null {
  return systemFoodDisplayAliases(sourceFoodId)?.[locale] ?? null
}

export function resolveFoodDisplayName(
  input: FoodDisplayInput,
  locale: SupportedLocale,
): FoodDisplayResolution {
  const originalName = cleanName(input.name)
  const systemAlias = input.source === "local"
    ? systemFoodDisplayName(input.sourceFoodId, locale)
    : null
  if (systemAlias) {
    return {
      displayName: systemAlias,
      originalName,
      origin: "system",
      aliasApplied: systemAlias !== originalName,
    }
  }

  const provider = input.source === "open_food_facts" || input.source === "usda"
  const verifiedAlias = provider
    && input.verifiedAlias?.source === "provider_structured"
    && input.verifiedAlias.locale === locale
      ? cleanName(input.verifiedAlias.name)
      : ""
  if (provider) {
    return {
      displayName: verifiedAlias || originalName,
      originalName,
      origin: "provider",
      aliasApplied: Boolean(verifiedAlias && verifiedAlias !== originalName),
    }
  }

  return {
    displayName: originalName,
    originalName,
    origin: "user",
    aliasApplied: false,
  }
}

function normalizeSystemFoodId(value: string | null | undefined) {
  return cleanName(value ?? "").replace(/^local:/, "")
}

function cleanName(value: string) {
  return String(value ?? "").trim()
}
