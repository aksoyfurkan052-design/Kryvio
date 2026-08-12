import { DEFAULT_LOCALE, type SupportedLocale } from "./locale"

const localeTags: Record<SupportedLocale, string> = {
  en: "en-GB",
  de: "de-DE",
  tr: "tr-TR",
}

export type MetricUnit = "" | "%" | "bpm" | "cm" | "g" | "h" | "kcal" | "kg" | "km" | "mcg" | "mg" | "min" | "ml" | "ms" | "steps"

export function intlLocale(locale: SupportedLocale = DEFAULT_LOCALE) {
  return localeTags[locale]
}

export function formatNumber(value: number, locale: SupportedLocale = DEFAULT_LOCALE, options: Intl.NumberFormatOptions = {}) {
  if (!Number.isFinite(value)) return "—"
  return new Intl.NumberFormat(intlLocale(locale), {
    maximumFractionDigits: Number.isInteger(value) ? 0 : 1,
    ...options,
  }).format(value)
}

export function formatMetric(value: number | null | undefined, unit: MetricUnit, locale: SupportedLocale = DEFAULT_LOCALE, options: Intl.NumberFormatOptions = {}) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—"
  const number = formatNumber(value, locale, options)
  return unit ? `${number}\u00a0${unit}` : number
}

export function formatDate(value: string | number | Date, locale: SupportedLocale = DEFAULT_LOCALE, options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat(intlLocale(locale), options).format(date)
}

export function formatTime(value: string | number | Date, locale: SupportedLocale = DEFAULT_LOCALE) {
  return formatDate(value, locale, { hour: "2-digit", minute: "2-digit" })
}

export function formatRelativeAge(hours: number | null | undefined, locale: SupportedLocale = DEFAULT_LOCALE) {
  if (hours === null || hours === undefined || !Number.isFinite(hours) || hours < 0) return "—"
  if (hours < 1) return new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" }).format(0, "hour")
  const useDays = hours >= 48
  const amount = useDays ? Math.max(2, Math.round(hours / 24)) : Math.max(1, Math.round(hours))
  return new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "always" }).format(-amount, useDays ? "day" : "hour")
}
