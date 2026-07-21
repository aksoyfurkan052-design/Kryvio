import { describe, expect, it } from "vitest"
import { localizeFoodScanOutput, normalizeFoodScanOutput, recoverFoodScanOutput } from "@/lib/ai/foodOutput"

describe("food vision output recovery", () => {
  it("recovers harmless provider deviations without inventing nutrition", () => {
    const result = normalizeFoodScanOutput({
      dishName: "Chicken bowl",
      items: [{ name: "Schwarzer Pfeffer", canonicalName: "black pepper", role: "other", estimatedGrams: 1, minGrams: 0, maxGrams: 2 }],
      assumption: null,
      summary: "Visible bowl.",
      warnings: [],
      confidence: 1.4,
      imageQuality: "good",
      needsRetake: false,
    }, "en")

    expect(result?.items[0]).toMatchObject({ canonicalName: "black pepper", role: "mixed", minGrams: 0.1, confidence: 0.5 })
    expect(result?.confidence).toBe(1)
  })

  it("parses fenced JSON and rejects non-JSON output", () => {
    expect(recoverFoodScanOutput("```json\n{\"dishName\":\"Soup\",\"items\":[],\"assumption\":null,\"summary\":\"No food.\",\"warnings\":[],\"confidence\":0,\"imageQuality\":\"no_food\",\"needsRetake\":true}\n```", "en")?.needsRetake).toBe(true)
    expect(recoverFoodScanOutput("not-json", "en")).toBeNull()
  })

  it("uses canonical English labels and deterministic localized guidance", () => {
    const raw = normalizeFoodScanOutput({
      dishName: "Chicken bowl",
      items: [{
        name: "Pollo a la plancha",
        canonicalName: "grilled chicken breast",
        role: "protein",
        estimatedGrams: 120,
        minGrams: 90,
        maxGrams: 150,
        portionConfidence: 0.5,
        confidence: 0.9,
        hiddenIngredientsLikely: false,
        uncertaintyReasons: ["Cantidad incierta"],
      }],
      assumption: { ingredientKey: "added_oil", name: "Aceite", reason: "Puede contener aceite" },
      summary: "Comida detectada.",
      warnings: ["Revisar."],
      confidence: 0.9,
      imageQuality: "good",
      needsRetake: false,
    }, "en")

    const result = localizeFoodScanOutput(raw!, "en")
    expect(result.items[0].name).toBe("Grilled Chicken Breast")
    expect(result.items[0].uncertaintyReasons).toEqual(["The portion size must be confirmed."])
    expect(result.assumption).toMatchObject({ name: "Possible added oil" })
    expect(result.summary).toBe("1 visible foods detected. Review amounts before saving.")
    expect(result.warnings).toEqual([])
  })

  it("localizes retake guidance without reusing provider text", () => {
    const raw = normalizeFoodScanOutput({
      dishName: "Unbekannt",
      items: [],
      assumption: null,
      summary: "Wrong language",
      warnings: ["Wrong language"],
      confidence: 0,
      imageQuality: "blurry",
      needsRetake: true,
    }, "de")

    const result = localizeFoodScanOutput(raw!, "de")
    expect(result.summary).toContain("neues Foto")
    expect(result.warnings).toEqual(["Das Bild ist zu unscharf für eine zuverlässige Analyse."])
  })
})
