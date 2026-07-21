import { foodScanOutputSchema, type FoodScanOutput } from "@/lib/ai/contracts"
import type { Locale } from "@/lib/types"

const roles = new Set(["protein", "plant", "carb", "fat", "sauce", "mixed"])
const qualities = new Set(["good", "dark", "blurry", "no_food", "unsupported"])

export function recoverFoodScanOutput(text: string, locale: Locale): FoodScanOutput | null {
  try {
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
    return normalizeFoodScanOutput(JSON.parse(cleaned), locale)
  } catch {
    return null
  }
}

export function normalizeFoodScanOutput(value: unknown, locale: Locale): FoodScanOutput | null {
  if (!isRecord(value)) return null
  const items = (Array.isArray(value.items) ? value.items : [])
    .slice(0, 8)
    .flatMap((item) => normalizeItem(item))
  const imageQuality = qualities.has(String(value.imageQuality))
    ? String(value.imageQuality)
    : "unsupported"
  const needsRetake = Boolean(value.needsRetake) || (imageQuality !== "good" && items.length === 0)
  const fallback = fallbackCopy[locale]
  const candidate = {
    dishName: boundedString(value.dishName, 120) || fallback.dish,
    items,
    assumption: normalizeAssumption(value.assumption),
    summary: boundedString(value.summary, 240) || fallback.summary,
    warnings: stringArray(value.warnings, 4, 240),
    confidence: boundedNumber(value.confidence, 0, 1, items.length ? 0.5 : 0),
    imageQuality,
    needsRetake,
  }
  const parsed = foodScanOutputSchema.safeParse(candidate)
  return parsed.success ? parsed.data : null
}

export function localizeFoodScanOutput(output: FoodScanOutput, locale: Locale): FoodScanOutput {
  const copy = localizedScanCopy[locale]
  const items = output.items.map((item) => ({
    ...item,
    name: locale === "en" && item.canonicalName ? titleCaseFoodName(item.canonicalName) : item.name,
    uncertaintyReasons: localizedUncertaintyReasons(item, copy),
  }))
  const qualityWarning = output.needsRetake || output.imageQuality !== "good"
    ? copy.quality[output.imageQuality]
    : null

  return {
    ...output,
    items,
    assumption: output.assumption ? {
      ...output.assumption,
      name: output.assumption.ingredientKey === "added_oil" ? copy.addedOil : copy.sauce,
      reason: output.assumption.ingredientKey === "added_oil" ? copy.addedOilReason : copy.sauceReason,
    } : null,
    summary: output.needsRetake
      ? copy.retakeSummary
      : copy.detectedSummary(items.length),
    warnings: qualityWarning ? [qualityWarning] : [],
  }
}

function normalizeItem(value: unknown) {
  if (!isRecord(value)) return []
  const name = boundedString(value.name, 120)
  const estimated = finiteNumber(value.estimatedGrams)
  if (!name || estimated === null) return []
  const estimatedGrams = boundedNumber(estimated, 0.1, 3000, 1)
  const minGrams = boundedNumber(value.minGrams, 0.1, 3000, estimatedGrams)
  const maxGrams = boundedNumber(value.maxGrams, 0.1, 3000, estimatedGrams)
  return [{
    name,
    canonicalName: boundedString(value.canonicalName, 120) || undefined,
    role: roles.has(String(value.role)) ? String(value.role) : "mixed",
    estimatedGrams,
    minGrams: Math.min(minGrams, estimatedGrams),
    maxGrams: Math.max(maxGrams, estimatedGrams),
    portionConfidence: boundedNumber(value.portionConfidence, 0, 1, 0.5),
    confidence: boundedNumber(value.confidence, 0, 1, 0.5),
    hiddenIngredientsLikely: Boolean(value.hiddenIngredientsLikely),
    uncertaintyReasons: stringArray(value.uncertaintyReasons, 3, 160),
  }]
}

function normalizeAssumption(value: unknown) {
  if (!isRecord(value)) return null
  const ingredientKey = value.ingredientKey === "added_oil" || value.ingredientKey === "sauce"
    ? value.ingredientKey
    : null
  const name = boundedString(value.name, 80)
  const reason = boundedString(value.reason, 180)
  return ingredientKey && name && reason ? { ingredientKey, name, reason } : null
}

function stringArray(value: unknown, maxItems: number, maxLength: number) {
  return (Array.isArray(value) ? value : [])
    .map((entry) => boundedString(entry, maxLength))
    .filter((entry): entry is string => Boolean(entry))
    .slice(0, maxItems)
}

function boundedString(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : ""
}

function finiteNumber(value: unknown) {
  const number = typeof value === "number" ? value : Number(value)
  return Number.isFinite(number) ? number : null
}

function boundedNumber(value: unknown, min: number, max: number, fallback: number) {
  const number = finiteNumber(value)
  return Math.min(max, Math.max(min, number ?? fallback))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function localizedUncertaintyReasons(
  item: FoodScanOutput["items"][number],
  copy: typeof localizedScanCopy[Locale],
) {
  const reasons: string[] = []
  if (item.confidence < 0.65) reasons.push(copy.foodUncertain)
  if (item.portionConfidence < 0.65) reasons.push(copy.portionUncertain)
  if (item.hiddenIngredientsLikely) reasons.push(copy.hiddenNotCounted)
  return reasons.slice(0, 3)
}

function titleCaseFoodName(value: string) {
  return value.trim().replace(/\s+/g, " ").split(" ").map((word) => {
    if (!word) return word
    return `${word[0].toLocaleUpperCase("en")}${word.slice(1).toLocaleLowerCase("en")}`
  }).join(" ")
}

const fallbackCopy = {
  de: { dish: "Unbekannte Mahlzeit", summary: "Prüfe die erkannten Lebensmittel vor dem Speichern." },
  en: { dish: "Unknown meal", summary: "Review the detected foods before saving." },
  tr: { dish: "Bilinmeyen öğün", summary: "Kaydetmeden önce algılanan yiyecekleri kontrol et." },
} as const

const localizedScanCopy = {
  de: {
    detectedSummary: (count: number) => `${count} sichtbare Lebensmittel erkannt. Mengen vor dem Speichern prüfen.`,
    retakeSummary: "Das Bild ist nicht zuverlässig analysierbar. Bitte nimm ein neues Foto auf.",
    foodUncertain: "Das erkannte Lebensmittel ist unsicher.",
    portionUncertain: "Die Portionsgröße muss bestätigt werden.",
    hiddenNotCounted: "Mögliche versteckte Zutaten sind noch nicht eingerechnet.",
    addedOil: "Mögliches zusätzliches Öl",
    sauce: "Mögliche Sauce",
    addedOilReason: "Zusätzliches Öl ist im Bild nicht zuverlässig messbar und wird erst nach Bestätigung berechnet.",
    sauceReason: "Sauce ist im Bild nicht zuverlässig messbar und wird erst nach Bestätigung berechnet.",
    quality: {
      good: "Bitte prüfe die erkannten Lebensmittel vor dem Speichern.",
      dark: "Das Bild ist zu dunkel für eine zuverlässige Analyse.",
      blurry: "Das Bild ist zu unscharf für eine zuverlässige Analyse.",
      no_food: "Auf dem Bild wurde kein Lebensmittel sicher erkannt.",
      unsupported: "Das Bild konnte nicht zuverlässig analysiert werden.",
    },
  },
  en: {
    detectedSummary: (count: number) => `${count} visible foods detected. Review amounts before saving.`,
    retakeSummary: "The image cannot be analyzed reliably. Take a new photo.",
    foodUncertain: "The detected food is uncertain.",
    portionUncertain: "The portion size must be confirmed.",
    hiddenNotCounted: "Possible hidden ingredients are not included yet.",
    addedOil: "Possible added oil",
    sauce: "Possible sauce",
    addedOilReason: "Added oil cannot be measured reliably from the image and is only calculated after confirmation.",
    sauceReason: "Sauce cannot be measured reliably from the image and is only calculated after confirmation.",
    quality: {
      good: "Review the detected foods before saving.",
      dark: "The image is too dark for a reliable analysis.",
      blurry: "The image is too blurry for a reliable analysis.",
      no_food: "No food was detected reliably in the image.",
      unsupported: "The image could not be analyzed reliably.",
    },
  },
  tr: {
    detectedSummary: (count: number) => `${count} görünür yiyecek algılandı. Kaydetmeden önce miktarları kontrol et.`,
    retakeSummary: "Görüntü güvenilir biçimde analiz edilemiyor. Yeni bir fotoğraf çek.",
    foodUncertain: "Algılanan yiyecek kesin değil.",
    portionUncertain: "Porsiyon miktarı doğrulanmalı.",
    hiddenNotCounted: "Olası gizli malzemeler henüz hesaba katılmadı.",
    addedOil: "Olası ek yağ",
    sauce: "Olası sos",
    addedOilReason: "Ek yağ görüntüden güvenilir biçimde ölçülemez ve yalnızca onaydan sonra hesaplanır.",
    sauceReason: "Sos görüntüden güvenilir biçimde ölçülemez ve yalnızca onaydan sonra hesaplanır.",
    quality: {
      good: "Kaydetmeden önce algılanan yiyecekleri kontrol et.",
      dark: "Görüntü güvenilir analiz için fazla karanlık.",
      blurry: "Görüntü güvenilir analiz için fazla bulanık.",
      no_food: "Görüntüde güvenilir biçimde yiyecek algılanmadı.",
      unsupported: "Görüntü güvenilir biçimde analiz edilemedi.",
    },
  },
} as const
