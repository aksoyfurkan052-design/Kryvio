export const supportedLocales = ["en", "de", "tr"] as const

export type SupportedLocale = (typeof supportedLocales)[number]

export const DEFAULT_LOCALE: SupportedLocale = "en"

export type LocalePreferenceSource = "selection" | "profile" | "storage" | "device" | "default"

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === "string" && supportedLocales.includes(value as SupportedLocale)
}

export function normalizeSupportedLocale(
  value: unknown,
  fallback: SupportedLocale = DEFAULT_LOCALE,
): SupportedLocale {
  return isSupportedLocale(value) ? value : fallback
}

export function supportedLocaleFromDeviceLanguage(value: unknown): SupportedLocale | null {
  if (typeof value !== "string") return null
  const primaryLanguage = value.trim().toLowerCase().split(/[-_]/, 1)[0]
  return isSupportedLocale(primaryLanguage) ? primaryLanguage : null
}

function firstSupportedDeviceLocale(value: unknown): SupportedLocale | null {
  const candidates = Array.isArray(value) ? value : [value]
  for (const candidate of candidates) {
    const locale = supportedLocaleFromDeviceLanguage(candidate)
    if (locale) return locale
  }
  return null
}

export function resolveLocalePreference(input: {
  selected?: unknown
  profile?: unknown
  stored?: unknown
  device?: unknown
}): { locale: SupportedLocale; source: LocalePreferenceSource } {
  if (isSupportedLocale(input.selected)) return { locale: input.selected, source: "selection" }
  if (isSupportedLocale(input.profile)) return { locale: input.profile, source: "profile" }
  if (isSupportedLocale(input.stored)) return { locale: input.stored, source: "storage" }
  const deviceLocale = firstSupportedDeviceLocale(input.device)
  if (deviceLocale) return { locale: deviceLocale, source: "device" }
  return { locale: DEFAULT_LOCALE, source: "default" }
}
