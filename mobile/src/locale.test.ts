import { describe, expect, it } from "vitest"
import { commitLocalePresentation, createLocalePresentationSnapshot, resolveMobileLocale } from "./locale"

describe("mobile locale resolution", () => {
  it("prefers the current account selection and profile over local or device values", () => {
    expect(resolveMobileLocale({ userId: "a", selected: { userId: "a", locale: "tr" }, profile: "de", stored: "en", device: ["en-US"] })).toBe("tr")
    expect(resolveMobileLocale({ userId: "a", profile: "de", stored: "en", device: ["tr-TR"] })).toBe("de")
  })

  it("does not carry a selection into another account", () => {
    expect(resolveMobileLocale({ userId: "b", selected: { userId: "a", locale: "de" }, profile: "tr", stored: "de", device: ["en-US"] })).toBe("tr")
  })

  it("uses local preference, supported device language, then English", () => {
    expect(resolveMobileLocale({ userId: null, stored: "tr", device: ["de-AT"] })).toBe("tr")
    expect(resolveMobileLocale({ userId: null, device: ["de-AT"] })).toBe("de")
    expect(resolveMobileLocale({ userId: null, device: ["fr-FR"] })).toBe("en")
  })

  it("keeps a just-selected locale while an older profile snapshot is still loading", () => {
    expect(resolveMobileLocale({
      userId: "account-a",
      selected: { userId: "account-a", locale: "de" },
      profile: "en",
      stored: "de",
      device: ["en-US"],
    })).toBe("de")
  })

  it("restores the persisted locale after restart and OAuth callback", () => {
    expect(resolveMobileLocale({ userId: null, stored: "tr", device: ["en-US"] })).toBe("tr")
    expect(resolveMobileLocale({ userId: "oauth-user", profile: "tr", stored: "en", device: ["de-AT"] })).toBe("tr")
  })

  it("does not leak the previous account selection across logout and login", () => {
    const previousSelection = { userId: "account-a", locale: "de" as const }
    expect(resolveMobileLocale({ userId: null, selected: previousSelection, stored: "de", device: ["en-US"] })).toBe("de")
    expect(resolveMobileLocale({ userId: "account-b", selected: previousSelection, profile: "tr", stored: "de", device: ["en-US"] })).toBe("tr")
  })

  it("commits one immutable presentation snapshot per actual locale change", () => {
    const english = createLocalePresentationSnapshot("en")
    const german = commitLocalePresentation(english, "de")
    const unchanged = commitLocalePresentation(german, "de")
    const turkish = commitLocalePresentation(german, "tr")

    expect(english).toEqual({ locale: "en", revision: 0 })
    expect(german).toEqual({ locale: "de", revision: 1 })
    expect(unchanged).toBe(german)
    expect(turkish).toEqual({ locale: "tr", revision: 2 })
  })
})
