import {
  resolveLocalePreference,
  type SupportedLocale,
} from "@kryvio/core"

export type AccountLocaleSelection = {
  userId: string | null
  locale: SupportedLocale
}

export type LocalePresentationSnapshot = {
  locale: SupportedLocale
  revision: number
}

export function createLocalePresentationSnapshot(locale: SupportedLocale): LocalePresentationSnapshot {
  return { locale, revision: 0 }
}

export function commitLocalePresentation(
  current: LocalePresentationSnapshot,
  locale: SupportedLocale,
): LocalePresentationSnapshot {
  return current.locale === locale ? current : { locale, revision: current.revision + 1 }
}

export function browserDeviceLanguages(): readonly string[] {
  if (typeof navigator === "undefined") return []
  return navigator.languages?.length ? [...navigator.languages] : navigator.language ? [navigator.language] : []
}

export function resolveMobileLocale(input: {
  userId: string | null
  selected?: AccountLocaleSelection | null
  profile?: unknown
  stored?: unknown
  device?: unknown
}): SupportedLocale {
  const selected = input.selected?.userId === input.userId ? input.selected.locale : undefined
  return resolveLocalePreference({
    selected,
    profile: input.profile,
    stored: input.stored,
    device: input.device,
  }).locale
}
