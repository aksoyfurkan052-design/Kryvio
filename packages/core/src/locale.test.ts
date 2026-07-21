import { describe, expect, it } from "vitest"
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  normalizeSupportedLocale,
  resolveLocalePreference,
  supportedLocaleFromDeviceLanguage,
} from "./locale"

describe("locale preference", () => {
  it("defaults new users to English and keeps stored/profile values on the strict allowlist", () => {
    expect(DEFAULT_LOCALE).toBe("en")
    expect(normalizeSupportedLocale(undefined)).toBe("en")
    expect(normalizeSupportedLocale("de-AT")).toBe("en")
    expect(normalizeSupportedLocale("fr")).toBe("en")
  })

  it("uses the exact selection, profile, storage, English priority", () => {
    expect(resolveLocalePreference({ selected: "tr", profile: "de", stored: "en" })).toEqual({ locale: "tr", source: "selection" })
    expect(resolveLocalePreference({ profile: "de", stored: "tr" })).toEqual({ locale: "de", source: "profile" })
    expect(resolveLocalePreference({ profile: "fr", stored: "tr" })).toEqual({ locale: "tr", source: "storage" })
    expect(resolveLocalePreference({})).toEqual({ locale: "en", source: "default" })
  })

  it("uses the first supported device language only after profile and storage", () => {
    expect(resolveLocalePreference({ profile: "de", stored: "tr", device: ["en-US"] })).toEqual({ locale: "de", source: "profile" })
    expect(resolveLocalePreference({ stored: "tr", device: ["de-AT"] })).toEqual({ locale: "tr", source: "storage" })
    expect(resolveLocalePreference({ device: ["fr-FR", "de-AT", "en-US"] })).toEqual({ locale: "de", source: "device" })
    expect(resolveLocalePreference({ device: ["fr-FR", "it-IT"] })).toEqual({ locale: "en", source: "default" })
    expect(supportedLocaleFromDeviceLanguage("TR_tr")).toBe("tr")
  })

  it("only accepts the supported allowlist", () => {
    expect(isSupportedLocale("en")).toBe(true)
    expect(isSupportedLocale("de")).toBe(true)
    expect(isSupportedLocale("tr")).toBe(true)
    expect(isSupportedLocale("DE")).toBe(false)
    expect(isSupportedLocale("de-DE")).toBe(false)
  })
})
