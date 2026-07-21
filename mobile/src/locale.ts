import {
  resolveLocalePreference,
  type SupportedLocale,
} from "@kryvio/core"

export type AccountLocaleSelection = {
  userId: string | null
  locale: SupportedLocale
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
