import { beforeAll, describe, expect, it, vi } from "vitest"
import type { AdaptiveTrainingPlanSnapshot } from "@kryvio/core"

vi.mock("server-only", () => ({}))

let productTruthRefreshEventV1: typeof import("./intelligenceCanonicalEventsServer").productTruthRefreshEventV1
let productTruthRefreshEventFromRowsV1: typeof import("./intelligenceCanonicalEventsServer").productTruthRefreshEventFromRowsV1
let materializeProductTruthRefreshV1: typeof import("./intelligenceCanonicalEventsServer").materializeProductTruthRefreshV1
let trainingAdaptationMaterializationEventV1: typeof import("./intelligenceCanonicalEventsServer").trainingAdaptationMaterializationEventV1
let adaptivePlanVersionFromWorkoutTemplate: typeof import("./intelligenceCanonicalEventsServer").adaptivePlanVersionFromWorkoutTemplate

beforeAll(async () => {
  const canonicalEvents = await import("./intelligenceCanonicalEventsServer")
  productTruthRefreshEventV1 = canonicalEvents.productTruthRefreshEventV1
  productTruthRefreshEventFromRowsV1 = canonicalEvents.productTruthRefreshEventFromRowsV1
  materializeProductTruthRefreshV1 = canonicalEvents.materializeProductTruthRefreshV1
  trainingAdaptationMaterializationEventV1 = canonicalEvents.trainingAdaptationMaterializationEventV1
  adaptivePlanVersionFromWorkoutTemplate = canonicalEvents.adaptivePlanVersionFromWorkoutTemplate
})

function trainingPlan(): AdaptiveTrainingPlanSnapshot {
  return {
    id: "plan-a",
    version: 3,
    policyVersion: "kryvio-adaptive-training-v1",
    nutritionPhase: "maintenance",
    generatedAt: "2026-08-05T06:00:00.000Z",
    automaticPermanentChanges: false,
    userConfirmationRequired: true,
    sessions: [{
      id: "upper-a",
      dayIndex: 0,
      preferredDay: 1,
      nameKey: "upper_a",
      focus: "hypertrophy",
      estimatedDurationMin: 45,
      cardio: null,
      exercises: [
        { id: "bench-a", exerciseKey: "bench_press", primaryMuscle: "chest", role: "primary_compound", equipment: "full_gym", movementPattern: "horizontal_push", repRange: { minimum: 8, maximum: 12 }, sets: 3, rirTarget: 2, effortCue: "challenging", optional: false, restSeconds: 120 },
        { id: "row-a", exerciseKey: "barbell_row", primaryMuscle: "back", role: "primary_compound", equipment: "full_gym", movementPattern: "horizontal_pull", repRange: { minimum: 8, maximum: 12 }, sets: 3, rirTarget: 2, effortCue: "challenging", optional: false, restSeconds: 120 },
      ],
    }],
  }
}

function query(data: unknown) {
  const chain: Record<string, unknown> = {}
  for (const method of ["select", "eq", "gte", "lt", "order", "limit"]) chain[method] = vi.fn(() => chain)
  chain.maybeSingle = vi.fn(async () => ({ data, error: null }))
  Object.assign(chain, { then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data, error: null }).then(resolve) })
  return chain
}

function adminForProductTruth(meals: unknown[], recommendationExpiry = "2026-08-06T07:10:00.000Z") {
  const rows: Record<string, unknown> = {
    profiles: { calories_target: 2_100, protein_target: 180, updated_at: "2026-08-05T06:00:00.000Z" },
    meals,
    recovery_daily_states: { id: "recovery-a", band: "ready", readiness: 82, readiness_low: 78, readiness_high: 86, confidence_level: "medium", computed_at: "2026-08-05T07:00:00.000Z" },
    daily_decisions: { id: "daily-a", action: "training", route: "/training", reasons: [], generated_at: "2026-08-05T07:05:00.000Z" },
    recommendations: { id: "recommendation-a", rule_version: "v1", model_version: null, confidence: "medium", generated_at: "2026-08-05T07:10:00.000Z", expires_at: recommendationExpiry },
    daily_checkins: { id: "check-in-a", safety_status: "clear", safety_reasons: [], created_at: "2026-08-05T07:15:00.000Z" },
  }
  return { from: vi.fn((table: string) => query(rows[table] ?? null)) } as never
}

describe("canonical Intelligence V1 events", () => {
  it("parses the exact adaptive plan version without confusing the session suffix", () => {
    const userId = "11111111-1111-4111-8111-111111111111"
    const templateId = `adaptive-${userId}-2-session-1-full_body_a`
    expect(adaptivePlanVersionFromWorkoutTemplate(templateId, userId)).toBe(2)
    expect(adaptivePlanVersionFromWorkoutTemplate(templateId, "account-b")).toBeNull()
    expect(adaptivePlanVersionFromWorkoutTemplate(`adaptive-${userId}-0-session-1`, userId)).toBeNull()
    expect(adaptivePlanVersionFromWorkoutTemplate(`manual-${userId}-2-session-1`, userId)).toBeNull()
  })

  it("uses the newest canonical source time and stable content-derived event identity", async () => {
    const input = {
      userId: "account-a",
      environment: "preview" as const,
      dateKey: "2026-08-05",
      requestId: "00000000-0000-4000-8000-000000000051",
      timeZone: "Europe/Vienna",
      trigger: "meal" as const,
    }
    const meals = [{ id: "meal-a", calories: 600, protein: 45, created_at: "2026-08-05T12:30:00.000Z" }]
    const first = await productTruthRefreshEventV1({ admin: adminForProductTruth(meals), ...input })
    const replay = await productTruthRefreshEventV1({ admin: adminForProductTruth(meals), ...input })
    const changed = await productTruthRefreshEventV1({ admin: adminForProductTruth([{ ...meals[0], protein: 55 }]), ...input })
    expect(first?.occurredAt).toBe("2026-08-05T12:30:00.000Z")
    expect(first?.id).toBe(replay?.id)
    expect(first?.payloadHash).toBe(replay?.payloadHash)
    expect(changed?.id).not.toBe(first?.id)
    expect(changed?.sourceEventCursor).not.toBe(first?.sourceEventCursor)
  })

  it("keeps Recommendation expiry after a newer Product Truth source", async () => {
    const event = await productTruthRefreshEventV1({
      admin: adminForProductTruth(
        [{ id: "meal-a", calories: 600, protein: 45, created_at: "2026-08-05T12:30:00.000Z" }],
        "2026-08-05T08:00:00.000Z",
      ),
      userId: "account-a",
      environment: "preview",
      dateKey: "2026-08-05",
      requestId: "00000000-0000-4000-8000-000000000052",
      timeZone: "Europe/Vienna",
      trigger: "meal",
    })
    expect(Date.parse(event?.nutritionContext?.expiresAt ?? "")).toBeGreaterThan(Date.parse(event?.occurredAt ?? ""))
    expect(Date.parse(event?.recoveryContext?.expiresAt ?? "")).toBeGreaterThan(Date.parse(event?.occurredAt ?? ""))
  })

  it("builds the same canonical event from already-authorized Bootstrap rows", async () => {
    const input = {
      userId: "account-a",
      environment: "preview" as const,
      dateKey: "2026-08-05",
      requestId: "00000000-0000-4000-8000-000000000053",
      timeZone: "Europe/Vienna",
      trigger: "bootstrap" as const,
    }
    const rows = {
      profile: { calories_target: 2_100, protein_target: 180, updated_at: "2026-08-05T06:00:00.000Z" },
      meals: [{ id: "meal-a", calories: 600, protein: 45, created_at: "2026-08-05T12:30:00.000Z" }],
      recovery: { id: "recovery-a", band: "ready", readiness: 82, readiness_low: 78, readiness_high: 86, confidence_level: "medium", computed_at: "2026-08-05T07:00:00.000Z" },
      decision: { id: "daily-a", action: "training", route: "/training", reasons: [], generated_at: "2026-08-05T07:05:00.000Z" },
      recommendation: { id: "recommendation-a", rule_version: "v1", model_version: null, confidence: "medium", generated_at: "2026-08-05T07:10:00.000Z", expires_at: "2026-08-06T07:10:00.000Z" },
      checkIn: { id: "check-in-a", safety_status: "clear", safety_reasons: [], created_at: "2026-08-05T07:15:00.000Z" },
    }
    const queried = await productTruthRefreshEventV1({ admin: adminForProductTruth(rows.meals), ...input })
    const preloaded = productTruthRefreshEventFromRowsV1(input, rows)
    expect(preloaded).toEqual(queried)
  })

  it("uses an immutable snapshot cursor as the fast replay commit marker", async () => {
    const from = vi.fn(() => query({ result_version: 7 }))
    const result = await materializeProductTruthRefreshV1({
      admin: { from } as never,
      userId: "account-a",
      environment: "preview",
      dateKey: "2026-08-05",
      requestId: "00000000-0000-4000-8000-000000000054",
      timeZone: "Europe/Vienna",
      trigger: "bootstrap",
      sourceRows: {
        profile: { calories_target: 2_100, protein_target: 180, updated_at: "2026-08-05T06:00:00.000Z" },
        meals: [], recovery: null, decision: null, recommendation: null, checkIn: null,
      },
    })
    expect(result).toBeNull()
    expect(from).toHaveBeenCalledTimes(1)
    expect(from).toHaveBeenCalledWith("intelligence_snapshots")
  })

  it("materializes only the affected exercise and restores the canonical base range on revert", () => {
    const applied = trainingAdaptationMaterializationEventV1({
      userId: "account-a",
      environment: "preview",
      eventId: "adaptation-a",
      canonicalEventType: "load_progression_applied",
      canonicalStatus: "applied",
      snapshot: { sessionId: "upper-a", exerciseId: "bench-a", field: "load_kg", value: 57.5, totalSessionSets: 6 },
      occurredAt: "2026-08-06T08:00:00.000Z",
      plan: trainingPlan(),
    })
    expect(applied.eventType).toBe("training_adaptation_applied")
    expect(applied.prescriptions).toHaveLength(1)
    expect(applied.prescriptions[0]).toMatchObject({
      currentPrescription: { load: 57.5, repRange: { minimum: 8, maximum: 10 }, requiredSets: 3 },
      progressionResetAt: "2026-08-06T08:00:00.000Z",
    })
    expect(applied.prescriptions[0].exerciseIdentity.planExerciseInstanceId).toBe("bench-a")
    expect(applied.affectedExerciseIdentityKeys).toEqual([applied.prescriptions[0].exerciseIdentity.identityKey])

    const reverted = trainingAdaptationMaterializationEventV1({
      userId: "account-a",
      environment: "preview",
      eventId: "adaptation-revert-a",
      canonicalEventType: "adaptation_reverted",
      canonicalStatus: "reverted",
      snapshot: { sessionId: "upper-a", exerciseId: "bench-a", field: "load_kg", value: 55, totalSessionSets: 6 },
      occurredAt: "2026-08-07T08:00:00.000Z",
      plan: trainingPlan(),
    })
    expect(reverted.eventType).toBe("training_adaptation_reverted")
    expect(reverted.prescriptions).toHaveLength(1)
    expect(reverted.prescriptions[0].currentPrescription).toMatchObject({
      load: 55,
      repRange: { minimum: 8, maximum: 12 },
      requiredSets: 3,
    })
  })
})
