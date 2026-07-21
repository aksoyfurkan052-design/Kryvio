import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  resolveLocalePreference,
  type SupportedLocale,
} from "@kryvio/core"

export const LOCALE_STORAGE_KEY = "kryvio-locale"
export const LEGACY_LOCALE_STORAGE_KEY = "kryvio-public-locale"
export const LOCALE_COOKIE_KEY = "kryvio_locale"

export function localeFromCookie(cookie: string | null | undefined): SupportedLocale | null {
  const match = String(cookie ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE_KEY}=`))
  if (!match) return null
  const value = decodeURIComponent(match.slice(LOCALE_COOKIE_KEY.length + 1))
  return isSupportedLocale(value) ? value : null
}

export function resolveStoredLocale(input: {
  local?: unknown
  legacyLocal?: unknown
  cookie?: string | null
  device?: unknown
}): SupportedLocale {
  const local = isSupportedLocale(input.local)
    ? input.local
    : isSupportedLocale(input.legacyLocal)
      ? input.legacyLocal
      : localeFromCookie(input.cookie)
  return resolveLocalePreference({ stored: local, device: input.device }).locale
}

function storedLocaleCandidate(): SupportedLocale | null {
  if (typeof window === "undefined") return null
  const current = window.localStorage.getItem(LOCALE_STORAGE_KEY)
  if (isSupportedLocale(current)) return current
  const legacy = window.localStorage.getItem(LEGACY_LOCALE_STORAGE_KEY)
  if (isSupportedLocale(legacy)) return legacy
  return localeFromCookie(document.cookie)
}

function deviceLocaleCandidates(): readonly string[] {
  if (typeof navigator === "undefined") return []
  return navigator.languages?.length ? [...navigator.languages] : navigator.language ? [navigator.language] : []
}

export function readStoredLocale(): SupportedLocale {
  if (typeof window === "undefined") return DEFAULT_LOCALE
  return resolveLocalePreference({ stored: storedLocaleCandidate(), device: deviceLocaleCandidates() }).locale
}

export function resolveClientLocale(profile?: unknown, selected?: unknown): SupportedLocale {
  return resolveLocalePreference({ selected, profile, stored: storedLocaleCandidate(), device: deviceLocaleCandidates() }).locale
}

export function persistLocale(locale: SupportedLocale) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  window.localStorage.setItem(LEGACY_LOCALE_STORAGE_KEY, locale)
  document.cookie = `${LOCALE_COOKIE_KEY}=${encodeURIComponent(locale)}; Path=/; Max-Age=31536000; SameSite=Lax`
  document.documentElement.lang = locale
  document.documentElement.dir = "ltr"
}
