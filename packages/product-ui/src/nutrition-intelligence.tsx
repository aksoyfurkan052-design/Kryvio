"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { formatNumber, type MicroNutrientKey, type NutrientKey, type NutritionTodayV4, type ProductLocale } from "@kryvio/core"
import { KryvioGlyph, type KryvioGlyphName } from "./icons"

const nutrientGlyphs: Record<NutrientKey, KryvioGlyphName> = {
  calories: "calories",
  protein: "protein",
  carbs: "carbs",
  fat: "fat",
  fiber: "fiber",
  sugar: "sugar",
  salt: "salt",
  vitaminD: "vitaminD",
  vitaminB12: "vitaminB12",
  iron: "iron",
  magnesium: "magnesium",
  calcium: "calcium",
  potassium: "potassium",
  zinc: "zinc",
  omega3: "omega3",
}

const copy = {
  de: {
    title: "Mikronährstoffe",
    show: "Alle anzeigen",
    hide: "Weniger anzeigen",
    noCoverage: "Noch keine Mikrodaten",
    partialCoverage: "Nährstoffe verfügbar",
    completeCoverage: "Vollständige Abdeckung",
    unavailable: "Für dieses Lebensmittel nicht gemessen",
    unavailableValue: "Nicht erfasst",
    target: "Orientierungswert",
    limited: "Begrenzte Quelldaten",
    remaining: "offen",
    reference: "EU-/EFSA-Referenzwerte zur Orientierung, keine medizinische Empfehlung.",
    names: { vitaminD: "Vitamin D", vitaminB12: "Vitamin B12", iron: "Eisen", magnesium: "Magnesium", calcium: "Calcium", potassium: "Kalium", zinc: "Zink", omega3: "Omega-3" },
  },
  en: {
    title: "Micronutrients",
    show: "Show all",
    hide: "Show less",
    noCoverage: "No micronutrient data yet",
    partialCoverage: "nutrients available",
    completeCoverage: "Complete coverage",
    unavailable: "Not measured for this food",
    unavailableValue: "Not tracked",
    target: "Reference value",
    limited: "Limited source data",
    remaining: "remaining",
    reference: "EU/EFSA reference values for orientation, not medical advice.",
    names: { vitaminD: "Vitamin D", vitaminB12: "Vitamin B12", iron: "Iron", magnesium: "Magnesium", calcium: "Calcium", potassium: "Potassium", zinc: "Zinc", omega3: "Omega-3" },
  },
  tr: {
    title: "Mikro besinler",
    show: "Tümünü göster",
    hide: "Daha az göster",
    noCoverage: "Henüz mikro besin verisi yok",
    partialCoverage: "besin mevcut",
    completeCoverage: "Tam veri kapsamı",
    unavailable: "Bu yiyecek için ölçülmedi",
    unavailableValue: "Takip edilmiyor",
    target: "Referans değer",
    limited: "Sınırlı kaynak verisi",
    remaining: "kaldı",
    reference: "Yalnızca yönlendirme amaçlı EU/EFSA referanslarıdır; tıbbi öneri değildir.",
    names: { vitaminD: "D Vitamini", vitaminB12: "B12 Vitamini", iron: "Demir", magnesium: "Magnezyum", calcium: "Kalsiyum", potassium: "Potasyum", zinc: "Çinko", omega3: "Omega-3" },
  },
} as const

const primary: MicroNutrientKey[] = ["vitaminD", "iron"]

export function NutrientIcon({ nutrient, className, size = 24 }: { nutrient: NutrientKey; className?: string; size?: number }) {
  return <KryvioGlyph name={nutrientGlyphs[nutrient]} className={className} size={size} />
}

export function NutritionIntelligence({ locale, today }: { locale: ProductLocale; today: NutritionTodayV4 }) {
  const [expanded, setExpanded] = useState(false)
  const c = copy[locale]
  const rows = expanded ? today.micronutrients : primary.map((key) => today.micronutrients.find((item) => item.key === key)).filter(Boolean) as NutritionTodayV4["micronutrients"]
  const status = today.microCoverageStatus ?? (today.availableMicronutrients === 0 ? "none" : today.availableMicronutrients === today.totalMicronutrients ? "complete" : "partial")
  const coverageLabel = status === "none"
    ? c.noCoverage
    : status === "complete"
      ? c.completeCoverage
      : `${today.availableMicronutrients}/${today.totalMicronutrients} ${c.partialCoverage}`

  return <section className="kui-micro-intelligence" aria-labelledby="micro-title">
    <header>
      <span><KryvioGlyph name="nutrition" size={22} /><strong id="micro-title">{c.title}</strong></span>
      <small className={`kui-coverage-${status}`}>{coverageLabel}</small>
    </header>
    <div className="kui-micro-list">{rows.map((item) => {
      const unavailable = item.status === "unavailable"
      return <div className={`kui-micro-row kui-micro-${item.status}`} key={item.key}>
        <span className="kui-micro-icon"><NutrientIcon nutrient={item.key} size={22} /></span>
        <span className="kui-micro-copy"><strong>{c.names[item.key]}</strong><small>{unavailable ? c.unavailable : item.status === "limited" ? c.limited : `${formatNutrient(item.remaining, locale)} ${unit(item.unit)} ${c.remaining}`}</small></span>
        <span className="kui-micro-value"><strong>{unavailable ? c.unavailableValue : formatNutrient(item.consumed, locale)}</strong><small>{c.target}: {formatNutrient(item.target, locale)} {unit(item.unit)}</small></span>
        <i aria-hidden="true"><b style={{ width: `${Math.round((item.progress ?? 0) * 100)}%` }} /></i>
      </div>
    })}</div>
    <button className="kui-detail-toggle" type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}><ChevronDown />{expanded ? c.hide : c.show}</button>
    <p className="kui-micro-reference">{c.reference}</p>
  </section>
}

function formatNutrient(value: number | null, locale: ProductLocale) { return value === null ? "" : formatNumber(value, locale, { maximumFractionDigits: 1 }) }
function unit(value: "mg" | "ug" | "g") { return value === "ug" ? "µg" : value }
