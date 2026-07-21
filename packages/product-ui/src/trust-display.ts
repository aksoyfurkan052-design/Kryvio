import { confidenceView, type ConfidenceContext, type ProductLocale } from "@kryvio/core"
import { productCopy } from "./copy"

export function confidenceLabel(locale: ProductLocale, value: number, options: {
  context?: ConfidenceContext
  coverage?: number
  freshness?: "current" | "aging" | "stale" | "missing"
  insufficientData?: boolean
} = {}) {
  const level = confidenceView(value, options).level
  return productCopy(locale).confidenceLevels[level]
}
