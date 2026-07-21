import { describe, expect, it } from "vitest"
import { localeFromCookie, resolveStoredLocale } from "./localePreference"

describe("stored locale", () => {
  it("uses current local storage before legacy storage and cookie", () => {
    expect(resolveStoredLocale({ local: "tr", legacyLocal: "de", cookie: "kryvio_locale=en" })).toBe("tr")
  })

  it("supports the compatibility key and cookie before device language", () => {
    expect(resolveStoredLocale({ local: null, legacyLocal: "de", cookie: "kryvio_locale=tr" })).toBe("de")
    expect(resolveStoredLocale({ local: null, legacyLocal: null, cookie: "a=1; kryvio_locale=tr" })).toBe("tr")
    expect(resolveStoredLocale({ local: null, legacyLocal: null, cookie: "" })).toBe("en")
  })

  it("uses a supported device language only when no stored preference exists", () => {
    expect(resolveStoredLocale({ local: null, legacyLocal: null, cookie: "", device: ["de-AT"] })).toBe("de")
    expect(resolveStoredLocale({ local: "tr", device: ["de-AT"] })).toBe("tr")
    expect(resolveStoredLocale({ device: ["fr-FR", "en-GB"] })).toBe("en")
  })

  it("ignores invalid cookie values", () => {
    expect(localeFromCookie("kryvio_locale=de-AT")).toBeNull()
    expect(resolveStoredLocale({ cookie: "kryvio_locale=de-AT" })).toBe("en")
  })
})
