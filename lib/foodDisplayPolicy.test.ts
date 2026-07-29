import { describe, expect, it } from "vitest"
import { resolveFoodDisplayName, systemFoodDisplayName } from "./foodDisplayPolicy"

describe("locale-safe food display", () => {
  it("resolves stable Kryvio reference foods in DE, EN, and TR", () => {
    expect(systemFoodDisplayName("local:cucumber", "de")).toBe("Gurke")
    expect(systemFoodDisplayName("local:cucumber", "en")).toBe("Cucumber")
    expect(systemFoodDisplayName("local:cucumber", "tr")).toBe("Salatalık")
    expect(systemFoodDisplayName("local:tomato", "de")).toBe("Tomate")
    expect(systemFoodDisplayName("local:lettuce", "tr")).toBe("Marul")
  })

  it("never translates user-entered or user-corrected names", () => {
    expect(resolveFoodDisplayName({
      name: "Salatalık",
      source: "user_entered",
      sourceFoodId: "local:cucumber",
    }, "de")).toEqual({
      displayName: "Salatalık",
      originalName: "Salatalık",
      origin: "user",
      aliasApplied: false,
    })
    expect(resolveFoodDisplayName({
      name: "Meine Domates-Mischung",
      source: "user_corrected",
      sourceFoodId: "local:tomato",
    }, "en").displayName).toBe("Meine Domates-Mischung")
  })

  it("keeps an external provider original unless a structured alias is verified", () => {
    const external = {
      name: "Salatalık Yoğurt",
      source: "open_food_facts" as const,
      sourceFoodId: "off:123",
    }
    expect(resolveFoodDisplayName(external, "de").displayName).toBe("Salatalık Yoğurt")
    expect(resolveFoodDisplayName({
      ...external,
      verifiedAlias: {
        locale: "de",
        name: "Gurkenjoghurt",
        source: "provider_structured",
      },
    }, "de")).toEqual({
      displayName: "Gurkenjoghurt",
      originalName: "Salatalık Yoğurt",
      origin: "provider",
      aliasApplied: true,
    })
  })

  it("does not apply a verified provider alias to another locale", () => {
    expect(resolveFoodDisplayName({
      name: "Salatalık Yoğurt",
      source: "open_food_facts",
      sourceFoodId: "off:123",
      verifiedAlias: {
        locale: "de",
        name: "Gurkenjoghurt",
        source: "provider_structured",
      },
    }, "en").displayName).toBe("Salatalık Yoğurt")
  })

  it("changes only presentation when locale changes", () => {
    const storedMeal = {
      name: "Salatalık",
      source: "local" as const,
      sourceFoodId: "local:cucumber",
    }
    const before = JSON.stringify(storedMeal)
    expect(resolveFoodDisplayName(storedMeal, "de").displayName).toBe("Gurke")
    expect(resolveFoodDisplayName(storedMeal, "en").displayName).toBe("Cucumber")
    expect(resolveFoodDisplayName(storedMeal, "tr").displayName).toBe("Salatalık")
    expect(JSON.stringify(storedMeal)).toBe(before)
  })
})
