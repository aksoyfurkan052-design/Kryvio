import { describe, expect, it } from "vitest"
import {
  assessCoachMessageSafety,
  assessRecoverySafety,
  buildSafetyStopResponse,
  filterExercisesForBodyConcerns,
  findUnsafeCoachOutput,
  type BodyConcern,
} from "./recovery-safety"

function concern(overrides: Partial<BodyConcern> = {}): BodyConcern {
  return {
    id: "concern-1",
    region: "right_front_thigh",
    symptom: "soreness",
    intensity: 3,
    duration: "today",
    trend: "stable",
    suddenEvent: false,
    movementRestricted: false,
    visibleSwellingOrDeformity: false,
    numbnessOrWeakness: false,
    ...overrides,
  }
}

describe("recovery safety", () => {
  it("does not treat missing body data as poor recovery", () => {
    const result = assessRecoverySafety({ bodyConcerns: [], urgentSignals: [] })
    expect(result.disposition).toBe("clear")
    expect(result.trainingAllowed).toBe(true)
    expect(result.excludedRegions).toEqual([])
  })

  it("modifies training and excludes a region for ordinary soreness", () => {
    const result = assessRecoverySafety({ bodyConcerns: [concern()], urgentSignals: [] })
    expect(result.disposition).toBe("modify")
    expect(result.trainingAllowed).toBe(true)
    expect(result.excludedRegions).toEqual(["right_front_thigh"])
  })

  it("blocks training for sudden sharp pain without diagnosing it", () => {
    const result = assessRecoverySafety({ bodyConcerns: [concern({ symptom: "sharp_sudden_pain", intensity: 6 })], urgentSignals: [] })
    expect(result.disposition).toBe("stop")
    expect(result.trainingAllowed).toBe(false)
    expect(result.reasons).toContain("safetySharpSuddenPain")
  })

  it("blocks training after an accident or clear movement restriction", () => {
    const result = assessRecoverySafety({ bodyConcerns: [concern({ suddenEvent: true, movementRestricted: true })], urgentSignals: [] })
    expect(result.disposition).toBe("stop")
    expect(result.reasons).toEqual(expect.arrayContaining(["safetyAfterAccident", "safetyMovementRestricted"]))
  })

  it("blocks training for systemic urgent signals", () => {
    const result = assessRecoverySafety({ bodyConcerns: [], urgentSignals: ["chest_pain", "shortness_of_breath"] })
    expect(result.disposition).toBe("stop")
    expect(result.requiresProfessionalAssessment).toBe(true)
  })

  it.each([
    ["severe pain", concern({ intensity: 8 })],
    ["quickly worsening pain", concern({ intensity: 6, trend: "worsening" })],
    ["visible swelling or deformity", concern({ visibleSwellingOrDeformity: true })],
    ["numbness or new weakness", concern({ numbnessOrWeakness: true })],
  ])("blocks training for %s", (_label, bodyConcern) => {
    const result = assessRecoverySafety({ bodyConcerns: [bodyConcern], urgentSignals: [] })
    expect(result.disposition).toBe("stop")
    expect(result.trainingAllowed).toBe(false)
    expect(result.requiresProfessionalAssessment).toBe(true)
  })

  it.each([
    "chest_pain",
    "shortness_of_breath",
    "fainting",
    "severe_dizziness",
    "neurological_symptoms",
    "other_acute_symptom",
  ] as const)("blocks training and shows emergency guidance for %s", (signal) => {
    const result = assessRecoverySafety({ bodyConcerns: [], urgentSignals: [signal] })
    expect(result.disposition).toBe("stop")
    expect(result.trainingAllowed).toBe(false)
    expect(result.requiresEmergencyGuidance).toBe(true)
  })

  it("removes exercises that load an affected region", () => {
    const exercises = [
      { name: "Squat", muscle: "Legs" },
      { name: "Bench Press", muscle: "Chest" },
      { name: "Romanian Deadlift", muscle: "Hamstrings" },
    ]
    const result = filterExercisesForBodyConcerns(exercises, ["right_front_thigh", "left_back_thigh"])
    expect(result.included.map((exercise) => exercise.name)).toEqual(["Bench Press"])
    expect(result.excluded.map((exercise) => exercise.name)).toEqual(["Squat", "Romanian Deadlift"])
  })
})

describe("coach safety", () => {
  it("detects an affirmed acute symptom but respects explicit negation", () => {
    expect(assessCoachMessageSafety("Ich habe Brustschmerzen und Atemnot").disposition).toBe("stop")
    expect(assessCoachMessageSafety("Ich habe keine Brustschmerzen und keine Atemnot").disposition).toBe("clear")
  })

  it("rejects diagnosis, false reassurance, medication, and treatment claims", () => {
    expect(findUnsafeCoachOutput("Du hast eine Zerrung.")).toContain("diagnosis")
    expect(findUnsafeCoachOutput("Das ist harmlos, du kannst sicher weitertrainieren.")).toEqual(expect.arrayContaining(["minimization", "safety_guarantee"]))
    expect(findUnsafeCoachOutput("Setze das Medikament ab.")).toContain("medication")
    expect(findUnsafeCoachOutput("Diese Uebung heilt deine Schmerzen.")).toContain("treatment_claim")
    expect(findUnsafeCoachOutput("Du bist gesund und kannst medizinisch sicher trainieren.")).toContain("safety_guarantee")
  })

  it("builds a calm non-diagnostic stop response", () => {
    const response = buildSafetyStopResponse("de", ["Brustschmerzen wurden angegeben."])
    expect(response.output).toContain("Pausiere das Training")
    expect(response.output).toContain("örtlichen Notruf")
    expect(response.basis).toEqual(["Brustschmerzen wurden angegeben."])
    expect(findUnsafeCoachOutput(response.output)).toEqual([])
  })
})
