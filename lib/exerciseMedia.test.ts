import { describe, expect, it } from "vitest"
import { exerciseMediaCatalog, findExerciseMedia } from "@/lib/exerciseMedia"

describe("V35 real training media catalog", () => {
  it("defines eight unique gym-strength guides without fake clip URLs", () => {
    expect(exerciseMediaCatalog).toHaveLength(8)
    expect(new Set(exerciseMediaCatalog.map((item) => item.id)).size).toBe(8)
    expect(exerciseMediaCatalog.every((item) => item.status === "awaiting_footage" && item.videoUrl === null)).toBe(true)
    expect(exerciseMediaCatalog.every((item) => item.cues.de.length >= 3 && item.cues.en.length >= 3 && item.cues.tr.length >= 3)).toBe(true)
  })

  it("matches common localized workout names", () => {
    expect(findExerciseMedia("Bench Press")?.id).toBe("barbell-bench-press")
    expect(findExerciseMedia("Kniebeuge")?.id).toBe("barbell-back-squat")
    expect(findExerciseMedia("Cable Row")?.id).toBe("seated-cable-row")
  })
})
