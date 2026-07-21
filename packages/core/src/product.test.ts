import { describe, expect, it } from "vitest"
import { createCalibrationProgress, createSyncStatus, localizedExerciseName, localizedWorkoutName, parseKryvioDeepLink } from "./product"

describe("shared product contracts", () => {
  it("reports 7-day personalization and 28-day baseline progress", () => {
    const result = createCalibrationProgress({ baselineDays: 7, confidence: 0.4, signalScores: { sleep: 80, hrv: 60 } })
    expect(result.personalized).toBe(true)
    expect(result.percent).toBe(25)
    expect(result.availableSignals).toEqual(["sleep", "hrv"])
  })

  it("normalizes invalid sync fields", () => {
    expect(createSyncStatus({ pendingOperations: -2, freshnessHours: -4 })).toMatchObject({ pendingOperations: 0, freshnessHours: 0 })
  })

  it("accepts only approved Kryvio deep links", () => {
    expect(parseKryvioDeepLink("kryvio://auth/callback?code=abcdefgh&nonce=transaction123")).toEqual({ route: "auth/callback", code: "abcdefgh", checkout: undefined, nonce: "transaction123" })
    expect(parseKryvioDeepLink("https://kryvio-v24-adaptive-i18n.vercel.app/mobile-auth/callback?flow=recovery&code=abcdefgh&nonce=transaction123")).toEqual({ route: "auth/update-password", code: "abcdefgh", checkout: undefined, nonce: "transaction123" })
    expect(parseKryvioDeepLink("https://evil.example/auth/callback?code=abcdefgh")).toBeNull()
    expect(parseKryvioDeepLink("kryvio://developer")).toBeNull()
    expect(parseKryvioDeepLink("kryvio://premium?checkout=javascript%3Aalert(1)")?.checkout).toBeUndefined()
    expect(parseKryvioDeepLink("kryvio://premium?checkout=success")?.checkout).toBe("success")
    expect(parseKryvioDeepLink("kryvio://devices")?.route).toBe("devices")
    expect(parseKryvioDeepLink("com.kryvio.app://devices")).toBeNull()
  })

  it("localizes only system-owned starter workouts", () => {
    const starter = { id: "starter-user-1", name: "Kryvio Ganzkörper Einstieg", source: "onboarding" }
    expect(localizedWorkoutName(starter, "en")).toBe("Kryvio Full-Body Starter")
    expect(localizedWorkoutName({ id: "custom-1", name: "Mein Plan", source: "user" }, "en")).toBe("Mein Plan")
    expect(localizedExerciseName({ id: "starter-push", name: "Brustdrücken" }, "tr")).toBe("Göğüs press")
    expect(localizedExerciseName({ id: "custom-curl", name: "Cable curl" }, "de")).toBe("Cable curl")
  })
})
