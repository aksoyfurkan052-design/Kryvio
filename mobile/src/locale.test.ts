import { describe, expect, it } from "vitest"
import { resolveMobileLocale } from "./locale"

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
})
