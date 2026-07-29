import { describe, expect, it } from "vitest"
import { KRYVIO_FULL_BODY_STARTER_KEY } from "@kryvio/core"
import { buildStarterTemplateRow, starterPlanMetadata } from "./starterPlan"

describe("system starter plan metadata", () => {
  it("uses a stable semantic identity and locale-neutral stored title", () => {
    expect(starterPlanMetadata).toEqual({
      systemTemplateKey: KRYVIO_FULL_BODY_STARTER_KEY,
      storedName: "Kryvio Full Body Starter",
      idPrefix: "starter-",
      source: "onboarding",
    })

    const german = buildStarterTemplateRow("user-1", { locale: "de", equipment_access: "Gym" })
    const turkish = buildStarterTemplateRow("user-1", { locale: "tr", equipment_access: "Gym" })
    expect(german).toMatchObject({ id: "starter-user-1", name: "Kryvio Full Body Starter", source: "onboarding" })
    expect(turkish).toMatchObject({ id: "starter-user-1", name: "Kryvio Full Body Starter", source: "onboarding" })
  })

  it("does not change starter exercise localization in storage", () => {
    const german = buildStarterTemplateRow("user-1", { locale: "de" })
    const turkish = buildStarterTemplateRow("user-1", { locale: "tr" })
    expect(german.exercises.map((exercise) => exercise.name)).toEqual(["Kniebeuge", "Brustdrücken", "Rudern"])
    expect(turkish.exercises.map((exercise) => exercise.name)).toEqual(["Squat", "Göğüs press", "Kürek çekiş"])
  })
})
