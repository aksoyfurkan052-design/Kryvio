import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const mocks = vi.hoisted(() => ({
  order: [] as string[],
  persist: vi.fn(),
  load: vi.fn(),
  loadIdentity: vi.fn(),
  materialize: vi.fn(),
  sessionsFromWorkout: vi.fn(),
  planFromSnapshot: vi.fn(),
}))

vi.mock("./adaptiveTrainingPlanSnapshot", () => ({
  adaptiveTrainingPlanSnapshotFromValue: mocks.planFromSnapshot,
}))

vi.mock("./intelligenceCanonicalEventsServer", () => ({
  materializeTrainingAdaptationV1: mocks.materialize,
  sessionsFromWorkout: mocks.sessionsFromWorkout,
}))

vi.mock("./trainingAdaptationPersistence", () => ({
  persistServerTrainingAdaptationEvent: mocks.persist,
  loadServerTrainingAdaptationByIdempotency: mocks.load,
  loadTrainingAdaptationRecordIdentity: mocks.loadIdentity,
  TrainingAdaptationServerError: class TrainingAdaptationServerError extends Error {
    constructor(public readonly code: string, public readonly status: number) { super(code) }
  },
}))

let confirmIntelligenceDecision: typeof import("./intelligenceConfirmationServer").confirmIntelligenceDecision
let intelligenceConfirmationRequestSchema: typeof import("./intelligenceConfirmationServer").intelligenceConfirmationRequestSchema
let intelligenceConfirmationIdempotencyKey: typeof import("./intelligenceConfirmationServer").intelligenceConfirmationIdempotencyKey

const decisionId = "22222222-2222-4222-8222-222222222222"
const recommendationId = "33333333-3333-4333-8333-333333333333"
const requestId = "11111111-1111-4111-8111-111111111111"
const otherRequestId = "44444444-4444-4444-8444-444444444444"
const occurredAt = "2026-08-07T08:00:00.000Z"
const generatedAt = "2026-08-08T08:00:00.000Z"

beforeAll(async () => {
  const server = await import("./intelligenceConfirmationServer")
  confirmIntelligenceDecision = server.confirmIntelligenceDecision
  intelligenceConfirmationRequestSchema = server.intelligenceConfirmationRequestSchema
  intelligenceConfirmationIdempotencyKey = server.intelligenceConfirmationIdempotencyKey
})

beforeEach(() => {
  mocks.order.length = 0
  vi.clearAllMocks()
  mocks.planFromSnapshot.mockReturnValue({
    id: "plan-a",
    version: 1,
    nutritionPhase: "maintenance",
    sessions: [{ id: "session-next", exercises: [{ id: "exercise-a", exerciseKey: "bench", sets: 3, repRange: { minimum: 8, maximum: 12 } }] }],
  })
  mocks.sessionsFromWorkout.mockImplementation((workout: { id: string }) => ({ sessions: [canonicalSession(String(workout.id))] }))
  mocks.materialize.mockResolvedValue({ status: "materialized", snapshotVersion: 6 })
  mocks.persist.mockImplementation(async () => { mocks.order.push("event_persisted"); return canonicalEvent(false) })
  mocks.load.mockResolvedValue(canonicalEvent(true))
  mocks.loadIdentity.mockResolvedValue({ requestId, payloadHash: "a".repeat(64) })
})

describe("Intelligence confirmation server", () => {
  it("accepts only the non-authoritative confirmation contract", () => {
    expect(intelligenceConfirmationRequestSchema.safeParse(request()).success).toBe(true)
    for (const field of ["userId", "accountId", "environment", "planId", "sessionId", "load", "reps", "calories", "macros", "providerText"]) {
      expect(intelligenceConfirmationRequestSchema.safeParse({ ...request(), [field]: "forged" }).success).toBe(false)
    }
  })

  it("persists a durable canonical event before the decision CAS and applies exactly once", async () => {
    const { admin, queries } = confirmationAdmin()
    const result = await confirmIntelligenceDecision({
      admin: admin as never,
      userId: "account-a",
      environment: "preview",
      decisionId,
      requestId,
      request: request(),
      timeZone: "Europe/Vienna",
      now: generatedAt,
    })

    expect(result).toMatchObject({ status: "applied", decisionId, resultVersion: 5, replayed: false })
    expect(mocks.order).toEqual(["event_persisted", "decision_reserved"])
    expect(mocks.persist).toHaveBeenCalledWith(expect.objectContaining({ userId: "account-a", environment: "preview", requestId }))
    expect(mocks.materialize).toHaveBeenCalledOnce()
    expect(queries.decisionRead.eq).toHaveBeenCalledWith("user_id", "account-a")
    expect(queries.decisionRead.eq).toHaveBeenCalledWith("environment_key", "preview")
    expect(queries.decisionWrite.eq).toHaveBeenCalledWith("status", "active")
    expect(queries.decisionWrite.eq).toHaveBeenCalledWith("result_version", 4)
    expect(queries.workouts.eq).toHaveBeenCalledWith("template_id", "adaptive-account-a-1-session-next")
    expect(queries.workouts.contains).toHaveBeenCalledWith("metrics", { _kryvioEnvironment: "preview" })
    const event = mocks.persist.mock.calls[0]?.[0]?.event as Record<string, unknown>
    expect(event).toMatchObject({ eventType: "load_progression_applied", trigger: "user_confirmation", actor: "user" })
    expect(event).not.toHaveProperty("userId")
    expect(JSON.stringify(event)).not.toContain("calories")
  })

  it("returns the canonical replay only to the original request", async () => {
    const replay = replayAdmin(requestId)
    await expect(confirmIntelligenceDecision({
      admin: replay.admin as never, userId: "account-a", environment: "preview", decisionId,
      requestId, request: request(), timeZone: "Europe/Vienna", now: generatedAt,
    })).resolves.toMatchObject({ status: "applied", resultVersion: 5, replayed: true })
    expect(mocks.persist).not.toHaveBeenCalled()
    expect(mocks.load).toHaveBeenCalledOnce()

    const conflict = replayAdmin(requestId)
    await expect(confirmIntelligenceDecision({
      admin: conflict.admin as never, userId: "account-a", environment: "preview", decisionId,
      requestId: otherRequestId, request: request(otherRequestId), timeZone: "Europe/Vienna", now: generatedAt,
    })).rejects.toMatchObject({ code: "already_applied", status: 409 })
  })

  it.each([
    ["shadow decision", decisionRow({ shadow: true }), "forbidden"],
    ["expired decision", decisionRow({ expires_at: generatedAt }), "expired"],
    ["blocking safety signal", decisionRow({ safety_constraints: [{ code: "pain", severity: "blocking" }] }), "safety_blocked"],
    ["superseded decision", decisionRow({ status: "superseded" }), "stale"],
  ])("rejects a %s before persistence", async (_label, row, code) => {
    const read = queryResult(row)
    const from = vi.fn(() => read)
    await expect(confirmIntelligenceDecision({
      admin: { from } as never, userId: "account-a", environment: "preview", decisionId,
      requestId, request: request(), timeZone: "Europe/Vienna", now: generatedAt,
    })).rejects.toMatchObject({ code })
    expect(mocks.persist).not.toHaveBeenCalled()
    expect(read.eq).toHaveBeenCalledWith("user_id", "account-a")
    expect(read.eq).toHaveBeenCalledWith("environment_key", "preview")
  })

  it("uses one stable decision-derived idempotency key", () => {
    const first = intelligenceConfirmationIdempotencyKey("training:bench:next")
    expect(first).toBe(intelligenceConfirmationIdempotencyKey("training:bench:next"))
    expect(first).not.toBe(intelligenceConfirmationIdempotencyKey("training:squat:next"))
    expect(first).toMatch(/^intelligence-confirm:[a-f0-9]{48}$/)
  })
})

function request(id = requestId) {
  return { requestId: id, expectedDecisionVersion: 4, expectedRecommendationVersion: "recommendation-v1", mode: "confirm" as const, choiceId: "apply_progression" as const }
}

function decisionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: decisionId,
    decision_key: "training:bench:next",
    domain: "training",
    candidate_type: "increase_load",
    decision_payload: {
      exerciseIdentity: { identityKey: "exercise-v1:bench", planExerciseInstanceId: "exercise-a", canonicalExerciseId: "bench" },
      nextSessionId: "session-next",
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 0, restSeconds: 90 },
      proposedPrescription: { load: 57.5, repRange: { minimum: 8, maximum: 10 }, requiredSets: 3, optionalSets: 0, restSeconds: 90 },
      usedSessions: ["source-1", "source-2", "source-3"],
    },
    evidence: [{ code: "comparable_exercise_sessions", sourceIds: ["source-1", "source-2", "source-3"] }],
    missing_evidence: [],
    safety_constraints: [],
    confidence: "high",
    status: "active",
    shadow: false,
    user_confirmation_required: true,
    reversible: true,
    recommendation_id: recommendationId,
    recommendation_version: "recommendation-v1",
    policy_version: "kryvio-progression-v1",
    result_version: 4,
    generated_at: generatedAt,
    expires_at: "2026-08-20T08:00:00.000Z",
    ...overrides,
  }
}

function canonicalSession(id: string) {
  return {
    id,
    exerciseIdentity: { identityKey: "exercise-v1:bench" },
    occurredAt,
    sessionSlotKey: "session-next",
    sets: [{ completed: true, technique: "controlled" }, { completed: true, technique: "controlled" }, { completed: true, technique: "controlled" }],
    recovery: { freshness: "current" },
    painConstraint: false,
  }
}

function canonicalEvent(replayed: boolean) {
  return {
    id: "55555555-5555-4555-8555-555555555555",
    eventType: "load_progression_applied",
    status: "applied",
    idempotencyKey: "canonical-confirmation",
    payloadHash: "a".repeat(64),
    resultVersion: 1,
    replayed,
  }
}

function queryResult(data: unknown, options: { onUpdate?: () => void } = {}) {
  const result = { data, error: null }
  const query: Record<string, ReturnType<typeof vi.fn> | ((resolve: (value: unknown) => unknown) => Promise<unknown>)> = {}
  for (const name of ["select", "eq", "in", "contains", "order", "limit"]) query[name] = vi.fn(() => query)
  query.update = vi.fn(() => { options.onUpdate?.(); return query })
  query.insert = vi.fn(() => query)
  query.maybeSingle = vi.fn(async () => result)
  query.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve)
  return query as Record<string, ReturnType<typeof vi.fn>> & PromiseLike<typeof result>
}

function confirmationAdmin() {
  const confirmed = decisionRow({ status: "confirmed", result_version: 5 })
  const queries = {
    decisionRead: queryResult(decisionRow()),
    plan: queryResult({ id: "plan-row-a", plan_version: 1, status: "active", output_snapshot: {} }),
    workouts: queryResult([
      { id: "source-1", status: "completed", completed: true, template_id: "adaptive-account-a-1-session-next", elapsed_seconds: 2_400, metrics: { _kryvioEnvironment: "preview" } },
      { id: "source-2", status: "completed", completed: true, template_id: "adaptive-account-a-1-session-next", elapsed_seconds: 2_400, metrics: { _kryvioEnvironment: "preview" } },
      { id: "source-3", status: "completed", completed: true, template_id: "adaptive-account-a-1-session-next", elapsed_seconds: 2_400, metrics: { _kryvioEnvironment: "preview" } },
    ]),
    eventRecord: queryResult({ request_id: requestId, payload_hash: "a".repeat(64) }),
    decisionWrite: queryResult(confirmed, { onUpdate: () => mocks.order.push("decision_reserved") }),
    auditRead: queryResult(null),
    auditWrite: queryResult(null),
  }
  const tableQueues: Record<string, Array<ReturnType<typeof queryResult>>> = {
    intelligence_decisions: [queries.decisionRead, queries.decisionWrite],
    training_plan_versions: [queries.plan],
    workouts: [queries.workouts],
    training_adaptation_events: [queries.eventRecord],
    intelligence_audit_events: [queries.auditRead, queries.auditWrite],
  }
  return { admin: { from: vi.fn((table: string) => tableQueues[table]?.shift() ?? queryResult(null)) }, queries }
}

function replayAdmin(eventRequestId: string) {
  const tables: Record<string, Array<ReturnType<typeof queryResult>>> = {
    intelligence_decisions: [queryResult(decisionRow({ status: "confirmed", result_version: 5 }))],
    training_adaptation_events: [queryResult({ request_id: eventRequestId, payload_hash: "a".repeat(64) })],
    intelligence_audit_events: [queryResult({ id: "audit-a" })],
  }
  return { admin: { from: vi.fn((table: string) => tables[table]?.shift() ?? queryResult(null)) } }
}
