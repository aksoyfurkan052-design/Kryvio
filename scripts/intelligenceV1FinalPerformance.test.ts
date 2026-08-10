import { performance } from "node:perf_hooks"
import { describe, expect, it } from "vitest"
import {
  buildExerciseIdentity,
  type ExerciseSessionObservation,
} from "../packages/core/src/exercise-intelligence"
import {
  buildSnapshotFromMaterialization,
  createEmptyIntelligenceMaterializationState,
  materializeIntelligenceIncrementally,
  rebuildIntelligenceFromEvents,
  type IntelligenceMaterializationEvent,
} from "../packages/core/src/intelligence-materialization"
import {
  buildGroundedIntelligenceResponse,
  retrieveApprovedKnowledge,
  type KryvioKnowledgeEntry,
} from "../packages/core/src/knowledge-intelligence"
import { generateProgressionDecision } from "../packages/core/src/progression-engine"

const RUNS = 10
const accountId = "synthetic-performance-account"
const environment = "preview" as const
const generatedAt = "2026-08-01T08:00:00.000Z"

const identity = buildExerciseIdentity({
  canonicalExerciseId: "bench_press",
  userCreatedExerciseId: null,
  planExerciseInstanceId: "upper-a-primary-1",
  variantId: "flat",
  equipmentClass: "barbell",
  implementId: "olympic_bar",
  loadSemantics: "external_total",
  laterality: "bilateral",
  rangeOfMotion: "standard",
  movementPattern: "horizontal_push",
  substitutionGroup: "horizontal_press",
})

function observation(index: number): ExerciseSessionObservation {
  const day = String(index + 1).padStart(2, "0")
  const reps = index === 0 ? [10, 10, 9] : index === 1 ? [11, 10, 10] : [12, 12, 12]
  return {
    id: `session-${index}`,
    accountId,
    environment,
    exerciseIdentity: identity,
    occurredAt: `2026-08-${day}T08:00:00.000Z`,
    planInstanceId: "plan-a",
    planVersion: 1,
    sessionSlotKey: "upper-a",
    repRange: { minimum: 8, maximum: 12 },
    requiredSetCount: 3,
    optionalSetCount: 0,
    availableIncrement: 2.5,
    incrementUnit: "kg",
    sets: reps.map((value, setIndex) => ({
      id: `session-${index}-set-${setIndex}`,
      classification: "working",
      completed: true,
      load: 55,
      reps: value,
      rir: 2,
      technique: "controlled",
    })),
    recovery: { state: "normal", freshness: "current" },
    nutritionPhase: "maintenance",
    painConstraint: false,
    sorenessConstraint: false,
    durationSeconds: 1_800,
  }
}

const sessions = [observation(0), observation(1), observation(2)]
const events: IntelligenceMaterializationEvent[] = sessions.map((session, index) => ({
  schemaVersion: 1,
  id: `event-${index}`,
  accountId,
  environment,
  eventType: "workout_finished",
  occurredAt: session.occurredAt,
  sourceEventCursor: `${session.occurredAt}|workout|${session.id}`,
  payloadHash: String(index + 1).repeat(64),
  sessions: [session],
  outcomes: [],
  prescriptions: [{
    exerciseIdentity: identity,
    currentPrescription: {
      load: 55,
      repRange: { minimum: 8, maximum: 12 },
      requiredSets: 3,
      optionalSets: 0,
      restSeconds: 120,
    },
    nextSessionId: "upper-a-next",
    recommendationId: "recommendation-a",
    recommendationVersion: "v1",
  }],
  affectedExerciseIdentityKeys: [identity.identityKey],
  nutritionContext: null,
  recoveryContext: null,
  nutritionPhase: "maintenance",
}))

const knowledge: KryvioKnowledgeEntry[] = Array.from({ length: 20 }, (_, index) => ({
  id: `knowledge-${String(index).padStart(2, "0")}`,
  domain: "training_progression",
  title: "Double progression",
  claim: "Increase load only after comparable sessions support the change.",
  source: "Kryvio progression policy",
  sourceType: "product_contract",
  publicationDate: "2026-08-04",
  reviewedAt: "2026-08-04T08:00:00.000Z",
  reviewerState: "reviewed",
  canonicalLocale: "en",
  applicablePopulation: ["adult_general_fitness"],
  limitations: ["not_medical_advice"],
  confidence: "high",
  expiresAt: "2027-08-04T08:00:00.000Z",
  contentHash: String((index % 9) + 1).repeat(64),
  status: "approved",
  visibility: "public",
  accountId: null,
  environment: null,
  version: 1,
}))

function percentile(values: number[], fraction: number) {
  const ordered = [...values].sort((a, b) => a - b)
  return ordered[Math.min(ordered.length - 1, Math.ceil(ordered.length * fraction) - 1)] ?? 0
}

function summarize(values: number[]) {
  return {
    runs: values.length,
    medianMs: Number(percentile(values, 0.5).toFixed(3)),
    p95Ms: Number(percentile(values, 0.95).toFixed(3)),
    maxMs: Number(Math.max(...values).toFixed(3)),
  }
}

function measure<T>(operation: () => T) {
  const startedAt = performance.now()
  const value = operation()
  return { value, elapsedMs: performance.now() - startedAt }
}

describe("Intelligence V1 final performance harness", () => {
  it("measures bounded deterministic domain operations without remote mutation", () => {
    const metrics: Record<string, number[]> = {
      workoutMaterialization: [],
      incrementalMaterialization: [],
      fullRebuild: [],
      decisionGeneration: [],
      knowledgeRetrieval: [],
      coachGroundingPayload: [],
      snapshotBuild: [],
    }

    for (let run = 0; run < RUNS; run += 1) {
      const workout = measure(() => materializeIntelligenceIncrementally(
        createEmptyIntelligenceMaterializationState({ accountId, environment, generatedAt }),
        events[0],
      ))
      metrics.workoutMaterialization.push(workout.elapsedMs)
      expect(workout.value.status).toBe("materialized")

      const incremental = measure(() => {
        let state = createEmptyIntelligenceMaterializationState({ accountId, environment, generatedAt })
        for (const event of events) {
          const result = materializeIntelligenceIncrementally(state, event)
          if (result.status !== "materialized") throw new Error(`unexpected_${result.status}`)
          state = result.state
        }
        return state
      })
      metrics.incrementalMaterialization.push(incremental.elapsedMs)

      const rebuilt = measure(() => rebuildIntelligenceFromEvents({ accountId, environment, events, generatedAt }))
      metrics.fullRebuild.push(rebuilt.elapsedMs)

      const decision = measure(() => generateProgressionDecision({
        accountId,
        environment,
        exerciseIdentity: identity,
        sessions,
        currentPrescription: {
          load: 55,
          repRange: { minimum: 8, maximum: 12 },
          requiredSets: 3,
          optionalSets: 0,
          restSeconds: 120,
        },
        nextSessionId: "upper-a-next",
        now: "2026-08-05T08:00:00.000Z",
      }))
      metrics.decisionGeneration.push(decision.elapsedMs)

      const retrieval = measure(() => retrieveApprovedKnowledge(knowledge, {
        domain: "training_progression",
        accountId,
        environment,
        now: "2026-08-05T08:00:00.000Z",
      }))
      metrics.knowledgeRetrieval.push(retrieval.elapsedMs)

      const grounding = measure(() => buildGroundedIntelligenceResponse({
        domain: "training_progression",
        summary: "Comparable sessions support a bounded load increase.",
        decision: decision.value,
        knowledge: retrieval.value.entries,
        proposedAction: null,
      }))
      metrics.coachGroundingPayload.push(grounding.elapsedMs)

      const snapshot = measure(() => buildSnapshotFromMaterialization(rebuilt.value, []))
      metrics.snapshotBuild.push(snapshot.elapsedMs)
      expect(snapshot.value.accountId).toBe(accountId)
      expect(grounding.value.decisionId).toBe(decision.value.id)
    }

    const summary = Object.fromEntries(Object.entries(metrics).map(([key, values]) => [key, summarize(values)]))
    expect(Object.values(summary).every((item) => item.runs === RUNS && Number.isFinite(item.maxMs))).toBe(true)
    console.info(`KRYVIO_INTELLIGENCE_LOCAL_PERF=${JSON.stringify(summary)}`)
  })
})
