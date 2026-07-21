import type { SupplementDoseUnit } from "./contracts"

export interface SupplementDose {
  amount: number
  unit: SupplementDoseUnit
}

export function normalizeSupplementDose(amount: unknown, unit: unknown): SupplementDose | null {
  const parsed = typeof amount === "string" ? Number(amount.replace(",", ".")) : Number(amount)
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 100_000) return null
  if (unit !== "mg" && unit !== "g" && unit !== "mcg") return null
  return { amount: Math.round(parsed * 1_000) / 1_000, unit }
}

export function formatSupplementDose(amount: unknown, unit: unknown) {
  const dose = normalizeSupplementDose(amount, unit)
  if (!dose) return ""
  return `${dose.amount.toLocaleString("en-US", { maximumFractionDigits: 3, useGrouping: false })} ${dose.unit}`
}
