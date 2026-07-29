import { describe, expect, it } from "vitest"
import { KRYVIO_FULL_BODY_STARTER_KEY, createCalibrationProgress, createSyncStatus, localizedExerciseName, localizedWorkoutName, parseKryvioDeepLink, systemWorkoutTemplateKey, workoutNameForPersistence } from "./product"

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

  it("localizes a system-owned starter workout in German, English and Turkish", () => {
    const starter = { id: "starter-user-1", name: "Kryvio Ganzkörper Einstieg", source: "onboarding" }
    expect(systemWorkoutTemplateKey(starter)).toBe(KRYVIO_FULL_BODY_STARTER_KEY)
    expect(localizedWorkoutName(starter, "de")).toBe("Kryvio Ganzkörper-Einstieg")
    expect(localizedWorkoutName(starter, "en")).toBe("Kryvio Full Body Starter")
    expect(localizedWorkoutName(starter, "tr")).toBe("Kryvio Tüm Vücut Başlangıç")
  })

  it("changes only the display name when the locale changes", () => {
    const starter = { id: "starter-user-1", name: "Kryvio Ganzkörper Einstieg", source: "onboarding" }
    const original = structuredClone(starter)
    expect(localizedWorkoutName(starter, "tr")).toBe("Kryvio Tüm Vücut Başlangıç")
    expect(localizedWorkoutName(starter, "en")).toBe("Kryvio Full Body Starter")
    expect(starter).toEqual(original)
  })

  it("keeps the stored system name unless the user actually renames it", () => {
    const starter = { id: "starter-user-1", name: "Kryvio Ganzkörper Einstieg", source: "onboarding" }
    expect(workoutNameForPersistence(starter, "Kryvio Tüm Vücut Başlangıç", "tr")).toBe(starter.name)
    expect(workoutNameForPersistence(starter, "Furkan Full Body", "tr")).toBe("Furkan Full Body")

    const personal = { id: "personal-1", name: "Mein Plan", source: "user" }
    expect(workoutNameForPersistence(personal, "Mein Plan", "tr")).toBe("Mein Plan")
  })

  it("never translates user-owned plan names, including Kryvio-like names", () => {
    const personal = { id: "custom-1", name: "Mein Plan", source: "user" }
    const brandedPersonal = { id: "starter-user-copy", name: "Kryvio Ganzkörper Einstieg für Furkan", source: "user" }
    for (const locale of ["de", "en", "tr"] as const) {
      expect(localizedWorkoutName(personal, locale)).toBe("Mein Plan")
      expect(localizedWorkoutName(brandedPersonal, locale)).toBe("Kryvio Ganzkörper Einstieg für Furkan")
    }
  })

  it("recognizes legacy plans only with a known title and sufficient system markers", () => {
    const legacyName = "Kryvio Ganzkörper Einstieg"
    expect(systemWorkoutTemplateKey({ id: "starter-user-1", name: legacyName, source: "onboarding" })).toBe(KRYVIO_FULL_BODY_STARTER_KEY)
    expect(systemWorkoutTemplateKey({ id: "custom-1", name: legacyName, source: "onboarding" })).toBeNull()
    expect(systemWorkoutTemplateKey({ id: "starter-user-1", name: legacyName, source: "user" })).toBeNull()
    expect(systemWorkoutTemplateKey({ templateId: "starter-user-1", name: legacyName, source: "template" })).toBe(KRYVIO_FULL_BODY_STARTER_KEY)
    expect(systemWorkoutTemplateKey({ templateId: "starter-user-1", name: "Mein eigener Plan", source: "template" })).toBeNull()
  })

  it("uses the English system fallback for an empty explicit key and preserves unknown keys", () => {
    expect(localizedWorkoutName({ systemTemplateKey: "", id: "starter-user-1", name: "Kryvio Ganzkörper Einstieg", source: "onboarding" }, "tr")).toBe("Kryvio Full Body Starter")
    expect(localizedWorkoutName({ systemTemplateKey: "kryvio.future_plan", id: "starter-user-1", name: "Future plan", source: "onboarding" }, "tr")).toBe("Future plan")
  })

  it("uses a localized neutral fallback only when a user plan name is empty", () => {
    expect(localizedWorkoutName({ id: "custom-1", name: "", source: "user" }, "de")).toBe("Unbenannter Trainingsplan")
    expect(localizedWorkoutName({ id: "custom-1", name: "", source: "user" }, "en")).toBe("Untitled workout plan")
    expect(localizedWorkoutName({ id: "custom-1", name: "", source: "user" }, "tr")).toBe("Adsız antrenman planı")
  })

  it("does not mutate stored workout history while resolving a display name", () => {
    const workout = { id: "workout-1", templateId: "starter-user-1", name: "Kryvio Ganzkörper Einstieg", source: "template", endedAt: "2026-07-21T18:00:00.000Z", progress: 100 }
    const original = structuredClone(workout)
    expect(localizedWorkoutName(workout, "tr")).toBe("Kryvio Tüm Vücut Başlangıç")
    expect(workout).toEqual(original)
  })

  it("keeps starter exercise and custom exercise display behavior unchanged", () => {
    expect(localizedExerciseName({ id: "starter-push", name: "Brustdrücken" }, "tr")).toBe("Göğüs press")
    expect(localizedExerciseName({ id: "custom-curl", name: "Cable curl" }, "de")).toBe("Cable curl")
  })
})
