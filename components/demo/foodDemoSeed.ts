import type { SupportedLocale } from "@kryvio/core"

export type SyntheticFoodDemoSeed = Readonly<{
  datasetId: "kryvio-public-food-demo-v1"
  synthetic: true
  persistence: "none"
  locale: SupportedLocale
  items: ReadonlyArray<Readonly<{
    id: `demo:${string}`
    name: string
    grams: number
    confidence: number
  }>>
  totals: Readonly<{
    calories: number
    protein: number
    carbs: number
    fat: number
  }>
}>

const names = {
  "grilled-chicken": {
    de: "Gegrilltes Hähnchen",
    en: "Grilled chicken",
    tr: "Izgara tavuk",
  },
  "basmati-rice": {
    de: "Basmatireis",
    en: "Basmati rice",
    tr: "Basmati pirinci",
  },
  "tomato-salad": {
    de: "Tomatensalat",
    en: "Tomato salad",
    tr: "Domates salatası",
  },
} as const

export function publicFoodDemoSeed(locale: SupportedLocale): SyntheticFoodDemoSeed {
  return {
    datasetId: "kryvio-public-food-demo-v1",
    synthetic: true,
    persistence: "none",
    locale,
    items: [
      { id: "demo:grilled-chicken", name: names["grilled-chicken"][locale], grams: 160, confidence: 0.96 },
      { id: "demo:basmati-rice", name: names["basmati-rice"][locale], grams: 185, confidence: 0.89 },
      { id: "demo:tomato-salad", name: names["tomato-salad"][locale], grams: 110, confidence: 0.91 },
    ],
    totals: {
      calories: 642,
      protein: 49,
      carbs: 68,
      fat: 19,
    },
  }
}
