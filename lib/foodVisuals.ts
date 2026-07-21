import type { FoodVisual, FoodVisualCategory } from "@kryvio/core"

type FoodVisualInput = {
  id?: string
  sourceFoodId?: string
  name: string
  brand?: string
  imageUrl?: string
}

export const canonicalFoodVisualKeys = [
  "almond", "apple", "avocado", "banana", "beans", "beef", "berries", "broccoli", "bulgur", "chicken",
  "chickpeas", "cocoa", "cottage", "couscous", "dates", "edamame", "egg", "falafel", "feta", "greek-yogurt",
  "hummus", "lentils", "mango", "milk", "oats", "olive-oil", "pasta", "pesto", "potato", "quinoa", "rice",
  "rye", "salmon", "shrimp", "skyr", "soba", "spinach", "sweet-potato", "tofu", "tomato", "tuna", "turkey",
  "vegetables", "whey", "wholegrain-bread", "wrap", "yogurt",
] as const

export const foodVisualCategories = ["meat", "poultry", "fish", "dairy", "egg", "grain", "vegetable", "fruit", "oil", "legume", "drink", "snack", "supplement", "prepared_meal"] as const

type CanonicalFoodVisualKey = typeof canonicalFoodVisualKeys[number]

const canonicalSet = new Set<string>(canonicalFoodVisualKeys)
const idAliases: Record<string, CanonicalFoodVisualKey> = {
  "chicken-breast": "chicken", "turkey-breast": "turkey", "lean-beef": "beef", salmon: "salmon", tuna: "tuna",
  egg: "egg", "greek-yogurt": "greek-yogurt", skyr: "skyr", "cottage-cheese": "cottage", tofu: "tofu",
  lentils: "lentils", chickpeas: "chickpeas", "white-rice": "rice", "brown-rice": "rice", bulgur: "bulgur",
  pasta: "pasta", oats: "oats", potato: "potato", "sweet-potato": "sweet-potato", "wholegrain-bread": "wholegrain-bread",
  banana: "banana", apple: "apple", avocado: "avocado", broccoli: "broccoli", spinach: "spinach", "olive-oil": "olive-oil",
  almonds: "almond", whey: "whey",
}

const nameAliases: Array<[RegExp, CanonicalFoodVisualKey]> = [
  [/\b(chicken|hahnchen|tavuk)\b/, "chicken"], [/\b(turkey|pute|hindi)\b/, "turkey"], [/\b(beef|rind|dana|hackfleisch|ground meat)\b/, "beef"],
  [/\b(salmon|lachs|somon)\b/, "salmon"], [/\b(tuna|thunfisch|ton balik)\b/, "tuna"], [/\b(shrimp|garnele|karides)\b/, "shrimp"],
  [/\b(egg|eier?|yumurta)\b/, "egg"], [/\b(skyr)\b/, "skyr"], [/\b(greek yogurt|griechischer joghurt|suzme yogurt)\b/, "greek-yogurt"],
  [/\b(cottage|huttenkase|lor peyniri)\b/, "cottage"], [/\b(yogurt|joghurt|yogurt)\b/, "yogurt"], [/\b(milk|milch|sut)\b/, "milk"],
  [/\b(tofu)\b/, "tofu"], [/\b(lentil|linse|mercimek)\b/, "lentils"], [/\b(chickpea|kichererbse|nohut)\b/, "chickpeas"],
  [/\b(edamame)\b/, "edamame"], [/\b(bean|bohne|fasulye)\b/, "beans"], [/\b(rice|reis|pirinc)\b/, "rice"],
  [/\b(quinoa|kinoa)\b/, "quinoa"], [/\b(bulgur)\b/, "bulgur"], [/\b(couscous|kuskus)\b/, "couscous"],
  [/\b(soba)\b/, "soba"], [/\b(pasta|nudel|makarna)\b/, "pasta"], [/\b(oats?|hafer|yulaf)\b/, "oats"],
  [/\b(sweet potato|susskartoffel|tatli patates)\b/, "sweet-potato"], [/\b(potato|kartoffel|patates)\b/, "potato"],
  [/\b(rye|roggen|cavdar)\b/, "rye"], [/\b(wrap|lavas)\b/, "wrap"], [/\b(wholegrain bread|vollkornbrot|tam tahilli ekmek)\b/, "wholegrain-bread"],
  [/\b(tomato|tomate|domates)\b/, "tomato"], [/\b(broccoli|brokkoli|brokoli)\b/, "broccoli"], [/\b(spinach|spinat|ispanak)\b/, "spinach"],
  [/\b(vegetable|gemuse|sebze)\b/, "vegetables"], [/\b(berries|beeren|orman meyve)\b/, "berries"], [/\b(banana|banane|muz)\b/, "banana"],
  [/\b(apple|apfel|elma)\b/, "apple"], [/\b(mango)\b/, "mango"], [/\b(avocado|avokado)\b/, "avocado"],
  [/\b(olive oil|olivenol|zeytinyagi|added oil|zusatzliches ol|ek yag)\b/, "olive-oil"], [/\b(almond|mandel|badem)\b/, "almond"],
  [/\b(whey|protein powder|proteinpulver|protein tozu)\b/, "whey"], [/\b(cocoa|kakao)\b/, "cocoa"], [/\b(date|dattel|hurma)\b/, "dates"],
  [/\b(feta|beyaz peynir)\b/, "feta"], [/\b(hummus|humus)\b/, "hummus"], [/\b(falafel)\b/, "falafel"], [/\b(pesto)\b/, "pesto"],
]

export function resolveFoodVisual(input: FoodVisualInput): FoodVisual {
  const trustedImage = trustedOpenFoodFactsImage(input.imageUrl)
  if (trustedImage) {
    return { kind: "product_photo", key: input.id || input.sourceFoodId || normalize(input.name), category: classifyFood(input.name), src: trustedImage, attribution: "Open Food Facts", licenseLabel: "CC BY-SA 3.0", licenseUrl: "https://world.openfoodfacts.org/terms-of-use", illustrative: false }
  }

  const id = String(input.sourceFoodId || input.id || "").replace(/^(local|recent):/, "")
  const canonical = idAliases[id] || exactFoodKey(input.name)
  if (canonical && canonicalSet.has(canonical)) {
    return { kind: "ingredient_photo", key: canonical, category: categoryForCanonical(canonical), src: `/foods/ingredients/${canonical}.webp`, attribution: "Kryvio", illustrative: true }
  }

  const category = classifyFood(`${input.name} ${input.brand || ""}`)
  return { kind: "category_fallback", key: category, category, src: `/foods/categories/${category}.webp`, attribution: "Kryvio", illustrative: true }
}

function trustedOpenFoodFactsImage(value?: string) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === "https:" && ["images.openfoodfacts.org", "static.openfoodfacts.org"].includes(url.hostname) ? url.toString() : undefined
  } catch { return undefined }
}

function exactFoodKey(value: string) {
  const normalized = normalize(value)
  if (/soup|stew|curry|bowl|sandwich|pizza|burger|meal|dish|suppe|eintopf|corba|yemek/.test(normalized)) return undefined
  return nameAliases.find(([pattern]) => pattern.test(normalized))?.[1]
}

function classifyFood(value: string): FoodVisualCategory {
  const key = normalize(value)
  if (/soup|stew|curry|bowl|sandwich|pizza|burger|meal|dish|suppe|eintopf|corba|yemek/.test(key)) return "prepared_meal"
  if (/chicken|turkey|poultry|hahnchen|pute|tavuk|hindi/.test(key)) return "poultry"
  if (/beef|meat|rind|fleisch|dana|et\b/.test(key)) return "meat"
  if (/fish|salmon|tuna|shrimp|fisch|lachs|thunfisch|somon|karides|balik/.test(key)) return "fish"
  if (/milk|yogurt|cheese|skyr|milch|joghurt|kase|sut|peynir/.test(key)) return "dairy"
  if (/egg|eier?|yumurta/.test(key)) return "egg"
  if (/oil|butter|ol|yag/.test(key)) return "oil"
  if (/bean|lentil|chickpea|tofu|legume|bohne|linse|nohut|mercimek|fasulye/.test(key)) return "legume"
  if (/fruit|apple|banana|berry|mango|obst|apfel|banane|meyve|elma|muz/.test(key)) return "fruit"
  if (/vegetable|tomato|broccoli|spinach|gemuse|tomate|spinat|sebze|domates|ispanak/.test(key)) return "vegetable"
  if (/rice|pasta|bread|oat|grain|reis|brot|hafer|pirinc|makarna|ekmek|yulaf/.test(key)) return "grain"
  if (/whey|protein powder|supplement|proteinpulver|protein tozu/.test(key)) return "supplement"
  if (/drink|juice|shake|smoothie|getrank|saft|icecek/.test(key)) return "drink"
  if (/snack|bar|chips|cookie|cracker/.test(key)) return "snack"
  return "prepared_meal"
}

function categoryForCanonical(key: CanonicalFoodVisualKey): FoodVisualCategory {
  if (["chicken", "turkey"].includes(key)) return "poultry"
  if (key === "beef") return "meat"
  if (["salmon", "shrimp", "tuna"].includes(key)) return "fish"
  if (["cottage", "feta", "greek-yogurt", "milk", "skyr", "yogurt"].includes(key)) return "dairy"
  if (key === "egg") return "egg"
  if (["beans", "chickpeas", "edamame", "falafel", "hummus", "lentils", "tofu"].includes(key)) return "legume"
  if (["apple", "banana", "berries", "dates", "mango", "avocado"].includes(key)) return "fruit"
  if (["broccoli", "spinach", "tomato", "vegetables"].includes(key)) return "vegetable"
  if (["olive-oil", "pesto", "almond"].includes(key)) return "oil"
  if (["whey"].includes(key)) return "supplement"
  return "grain"
}

function normalize(value: string) {
  return value.toLocaleLowerCase("en").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
}
