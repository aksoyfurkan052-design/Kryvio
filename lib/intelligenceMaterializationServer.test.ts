import { beforeAll, describe, expect, it, vi } from "vitest"
import { buildExerciseIdentity, type ExerciseSessionObservation } from "../packages/core/src/exercise-intelligence"
import {
  canonicalMaterializationProjection,
  rebuildIntelligenceFromEvents,
  type IntelligenceMaterializationEvent,
} from "../packages/core/src/intelligence-materialization"

vi.mock("server-only", () => ({}))

let materializeIntelligenceV1Event: typeof import("./intelligenceMaterializationServer").materializeIntelligenceV1Event
let rebuildIntelligenceV1: typeof import("./intelligenceMaterializationServer").rebuildIntelligenceV1

beforeAll(async () => {
  const server = await import("./intelligenceMaterializationServer")
  materializeIntelligenceV1Event = server.materializeIntelligenceV1Event
  rebuildIntelligenceV1 = server.rebuildIntelligenceV1
})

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

function session(): ExerciseSessionObservation {
  return {
    id: "session-a",
    accountId: "account-a",
    environment: "preview",
    exerciseIdentity: identity,
    occurredAt: "2026-08-05T08:00:00.000Z",
    planInstanceId: "plan-a",
    planVersion: 1,
    sessionSlotKey: "upper-a",
    repRange: { minimum: 8, maximum: 12 },
    requiredSetCount: 3,
    optionalSetCount: 0,
    availableIncrement: 2.5,
    incrementUnit: "kg",
    sets: [10, 10, 9].map((reps, index) => ({
      id: `set-${index + 1}`,
      classification: "working",
      completed: true,
      load: 55,
      reps,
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

function materializationEvent(): IntelligenceMaterializationEvent {
  return {
    schemaVersion: 1,
    id: "workout:session-a:finished",
    accountId: "account-a",
    environment: "preview",
    eventType: "workout_finished",
    occurredAt: "2026-08-05T08:00:00.000Z",
    sourceEventCursor: "2026-08-05T08:00:00.000Z|workout|session-a",
    payloadHash: "a".repeat(64),
    sessions: [session()],
    outcomes: [],
    prescriptions: [{
      exerciseIdentity: identity,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 0, restSeconds: 120 },
      nextSessionId: "upper-a-next",
      recommendationId: "recommendation-a",
      recommendationVersion: "v1",
    }],
    affectedExerciseIdentityKeys: [identity.identityKey],
    nutritionContext: null,
    recoveryContext: null,
    nutritionPhase: "maintenance",
  }
}

function adminHarness(
  snapshotRow: Record<string, unknown> | null = null,
  tableRows: Record<string, unknown[]> = {},
  options: {
    snapshotReadRows?: Array<Record<string, unknown> | null>
    snapshotInsertErrors?: Array<Record<string, unknown> | null>
    operationErrors?: Record<string, Array<Record<string, unknown> | null>>
  } = {},
) {
  const operations: string[] = []
  const successfulOperations: string[] = []
  const insertedRows: Record<string, unknown[]> = {}
  let currentSnapshotRow = snapshotRow
  let snapshotReadIndex = 0
  let snapshotInsertIndex = 0
  const operationErrorIndexes = new Map<string, number>()
  const nextOperationError = (operation: string) => {
    const errors = options.operationErrors?.[operation]
    if (!errors?.length) return null
    const index = operationErrorIndexes.get(operation) ?? 0
    operationErrorIndexes.set(operation, index + 1)
    return errors[Math.min(index, errors.length - 1)] ?? null
  }
  const nextSnapshotRow = () => {
    const rows = options.snapshotReadRows
    if (!rows?.length) return currentSnapshotRow
    const row = rows[Math.min(snapshotReadIndex, rows.length - 1)] ?? null
    snapshotReadIndex += 1
    return row
  }
  const from = vi.fn((table: string) => {
    const result = () => ({
      data: table === "intelligence_snapshots" ? (currentSnapshotRow ? [currentSnapshotRow] : []) : tableRows[table] ?? [],
      error: nextOperationError(`read:${table}`),
    })
    const query: Record<string, unknown> = {}
    for (const method of ["select", "eq", "order", "limit"]) query[method] = vi.fn(() => query)
    query.maybeSingle = vi.fn(async () => ({
      data: table === "intelligence_snapshots" ? nextSnapshotRow() : null,
      error: nextOperationError(`read-one:${table}`),
    }))
    query.update = vi.fn(() => {
      const operation = `update:${table}`
      operations.push(operation)
      const error = nextOperationError(operation)
      if (!error) successfulOperations.push(operation)
      Object.assign(query, { then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: null, error }).then(resolve) })
      return query
    })
    query.upsert = vi.fn(async (rows: unknown) => {
      const operation = `upsert:${table}`
      operations.push(operation)
      const error = nextOperationError(operation)
      if (!error) {
        successfulOperations.push(operation)
        insertedRows[table] = [...(insertedRows[table] ?? []), ...(Array.isArray(rows) ? rows : [rows])]
      }
      return { data: null, error }
    })
    query.insert = vi.fn(async (row: unknown) => {
      const operation = `insert:${table}`
      operations.push(operation)
      const error = table === "intelligence_snapshots"
        ? options.snapshotInsertErrors?.[snapshotInsertIndex++] ?? nextOperationError(operation)
        : nextOperationError(operation)
      if (!error) {
        successfulOperations.push(operation)
        insertedRows[table] = [...(insertedRows[table] ?? []), row]
        if (table === "intelligence_snapshots") {
          const value = row as Record<string, unknown>
          currentSnapshotRow = {
            snapshot: value.snapshot,
            source_event_cursor: value.source_event_cursor,
            payload_hash: value.payload_hash,
            result_version: value.result_version,
            generated_at: value.generated_at,
            expires_at: value.expires_at,
          }
        }
      }
      return { data: null, error }
    })
    Object.assign(query, { then: (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve) })
    return query
  })
  return { admin: { from } as never, from, operations, successfulOperations, insertedRows }
}

describe("Intelligence materialization persistence", () => {
  it("rejects invalid canonical events before storage is touched", async () => {
    const harness = adminHarness()
    await expect(materializeIntelligenceV1Event({
      admin: harness.admin,
      userId: "account-a",
      environment: "preview",
      event: { ...materializationEvent(), payloadHash: "invalid" },
    })).rejects.toThrow("invalid_materialization_event_field")
    expect(harness.from).not.toHaveBeenCalled()
  })

  it.each([
    ["after event cursor validation", "read:intelligence_memory_entries"],
    ["after memory projection", "read:exercise_response_profiles"],
    ["after outcome binding", "upsert:exercise_response_profiles"],
    ["after exercise profile update", "upsert:intelligence_decisions"],
    ["after decision upsert", "insert:intelligence_audit_events"],
    ["immediately before snapshot insert", "insert:intelligence_snapshots"],
  ])("converges after a bounded retry when failure occurs %s", async (_label, operation) => {
    const harness = adminHarness(null, {}, {
      operationErrors: { [operation]: [{ message: "injected_test_failure" }, null] },
    })
    const input = {
      admin: harness.admin,
      userId: "account-a",
      environment: "preview" as const,
      event: materializationEvent(),
      requestId: "00000000-0000-4000-8000-000000000051",
    }

    await expect(materializeIntelligenceV1Event(input)).rejects.toMatchObject({
      code: "intelligence_materialization_storage_failed",
      status: 503,
    })
    expect(harness.successfulOperations).not.toContain("insert:intelligence_snapshots")

    const recovered = await materializeIntelligenceV1Event(input)
    expect(recovered.status).toBe("materialized")
    expect(harness.successfulOperations.filter((item) => item === "insert:intelligence_snapshots")).toHaveLength(1)

    const replay = await materializeIntelligenceV1Event(input)
    expect(replay.status).toBe("replayed")
    expect(replay.resultVersion).toBe(recovered.resultVersion)
    expect(replay.snapshotHash).toBe(recovered.snapshotHash)
    expect(harness.successfulOperations.filter((item) => item === "insert:intelligence_snapshots")).toHaveLength(1)
  })

  it("converges after audit persistence and a process-style abort before the snapshot commit", async () => {
    const harness = adminHarness(null, {}, {
      operationErrors: {
        "insert:intelligence_audit_events": [null, { code: "23505" }],
        "insert:intelligence_snapshots": [{ message: "injected_process_abort" }, null],
      },
    })
    const input = {
      admin: harness.admin,
      userId: "account-a",
      environment: "preview" as const,
      event: materializationEvent(),
      requestId: "00000000-0000-4000-8000-000000000052",
    }

    await expect(materializeIntelligenceV1Event(input)).rejects.toMatchObject({ code: "intelligence_materialization_storage_failed" })
    const recovered = await materializeIntelligenceV1Event(input)
    expect(recovered.status).toBe("materialized")
    expect(harness.operations.filter((item) => item === "insert:intelligence_audit_events")).toHaveLength(2)
    expect(harness.successfulOperations.filter((item) => item === "insert:intelligence_snapshots")).toHaveLength(1)
  })

  it("treats a lost response after snapshot commit as an identical replay", async () => {
    const harness = adminHarness()
    const input = {
      admin: harness.admin,
      userId: "account-a",
      environment: "preview" as const,
      event: materializationEvent(),
      requestId: "00000000-0000-4000-8000-000000000053",
    }
    const committed = await materializeIntelligenceV1Event(input)
    const replay = await materializeIntelligenceV1Event(input)
    expect(committed.status).toBe("materialized")
    expect(replay.status).toBe("replayed")
    expect(replay.resultVersion).toBe(committed.resultVersion)
    expect(replay.snapshotHash).toBe(committed.snapshotHash)
    expect(harness.successfulOperations.filter((item) => item === "insert:intelligence_snapshots")).toHaveLength(1)
  })

  it("recovers from a transient database timeout through an external idempotent retry", async () => {
    const harness = adminHarness(null, {}, {
      operationErrors: {
        "read-one:intelligence_snapshots": [{ message: "statement timeout", code: "57014" }, null],
      },
    })
    const input = {
      admin: harness.admin,
      userId: "account-a",
      environment: "preview" as const,
      event: materializationEvent(),
      requestId: "00000000-0000-4000-8000-000000000054",
    }

    await expect(materializeIntelligenceV1Event(input)).rejects.toMatchObject({
      code: "intelligence_materialization_storage_failed",
      status: 503,
    })
    const recovered = await materializeIntelligenceV1Event(input)
    expect(recovered.status).toBe("materialized")
    expect(harness.successfulOperations.filter((item) => item === "insert:intelligence_snapshots")).toHaveLength(1)
  })

  it("bounds repeated snapshot conflicts to three write attempts", async () => {
    const harness = adminHarness(null, {}, {
      snapshotInsertErrors: [{ code: "23505" }, { code: "23505" }, { code: "23505" }],
    })
    await expect(materializeIntelligenceV1Event({
      admin: harness.admin,
      userId: "account-a",
      environment: "preview",
      event: materializationEvent(),
    })).rejects.toMatchObject({ code: "intelligence_materialization_version_race", status: 409 })
    expect(harness.operations.filter((operation) => operation === "insert:intelligence_snapshots")).toHaveLength(3)
    expect(harness.successfulOperations).not.toContain("insert:intelligence_snapshots")
  })

  it("writes the immutable snapshot last as the convergence commit marker", async () => {
    const harness = adminHarness()
    const result = await materializeIntelligenceV1Event({
      admin: harness.admin,
      userId: "account-a",
      environment: "preview",
      event: materializationEvent(),
      requestId: "00000000-0000-4000-8000-000000000041",
    })
    expect(result.status).toBe("materialized")
    expect(harness.operations.at(-2)).toBe("insert:intelligence_audit_events")
    expect(harness.operations.at(-1)).toBe("insert:intelligence_snapshots")
  })

  it("treats a domain-identical rebuild with a different storage revision as replay", async () => {
    const event = materializationEvent()
    const rebuilt = rebuildIntelligenceFromEvents({
      accountId: "account-a",
      environment: "preview",
      events: [event],
      generatedAt: event.occurredAt,
    })
    const storedState = { ...rebuilt, resultVersion: 9 }
    const harness = adminHarness({
      snapshot: { storageVersion: "kryvio-intelligence-materialization-storage-v1", materializationState: storedState, intelligence: {} },
      source_event_cursor: storedState.sourceEventCursor,
      payload_hash: "b".repeat(64),
      result_version: 9,
      generated_at: storedState.generatedAt,
      expires_at: "2026-08-06T08:00:00.000Z",
    })
    const result = await rebuildIntelligenceV1({
      admin: harness.admin,
      userId: "account-a",
      environment: "preview",
      events: [event],
      generatedAt: event.occurredAt,
      requestId: "00000000-0000-4000-8000-000000000042",
    })
    expect(result.status).toBe("replayed")
    expect(harness.operations).toEqual([])
    expect({ ...canonicalMaterializationProjection(storedState), resultVersion: 0 })
      .toEqual({ ...canonicalMaterializationProjection(rebuilt), resultVersion: 0 })
  })

  it("reloads and converges when another rebuild wins the snapshot version race", async () => {
    const event = materializationEvent()
    const winnerState = rebuildIntelligenceFromEvents({
      accountId: "account-a",
      environment: "preview",
      events: [event],
      generatedAt: event.occurredAt,
    })
    winnerState.resultVersion = 1
    const winnerRow = {
      snapshot: { storageVersion: "kryvio-intelligence-materialization-storage-v1", materializationState: winnerState, intelligence: {} },
      source_event_cursor: winnerState.sourceEventCursor,
      payload_hash: "d".repeat(64),
      result_version: 1,
      generated_at: winnerState.generatedAt,
      expires_at: "2026-08-06T08:00:00.000Z",
    }
    const harness = adminHarness(null, {}, {
      snapshotReadRows: [null, winnerRow],
      snapshotInsertErrors: [{ code: "23505" }],
    })

    const result = await rebuildIntelligenceV1({
      admin: harness.admin,
      userId: "account-a",
      environment: "preview",
      events: [event],
      generatedAt: event.occurredAt,
      requestId: "00000000-0000-4000-8000-000000000045",
    })

    expect(result.status).toBe("replayed")
    expect(harness.operations.filter((operation) => operation === "insert:intelligence_snapshots")).toHaveLength(1)
  })

  it("keeps an unresolved training Decision active until a canonical outcome exists", async () => {
    const unresolved = {
      id: "decision-old",
      decision_key: "progression:old",
      domain: "training",
      payload_hash: "c".repeat(64),
      result_version: 1,
      status: "active",
      expires_at: "2026-08-19T08:00:00.000Z",
    }
    const pending = adminHarness(null, { intelligence_decisions: [unresolved] })
    await materializeIntelligenceV1Event({
      admin: pending.admin,
      userId: "account-a",
      environment: "preview",
      event: materializationEvent(),
      requestId: "00000000-0000-4000-8000-000000000043",
    })
    expect(pending.operations).not.toContain("update:intelligence_decisions")

    const resolved = adminHarness(null, {
      intelligence_decisions: [unresolved],
      intelligence_outcomes: [{ decision_key: "progression:old" }],
    })
    await materializeIntelligenceV1Event({
      admin: resolved.admin,
      userId: "account-a",
      environment: "preview",
      event: materializationEvent(),
      requestId: "00000000-0000-4000-8000-000000000044",
    })
    expect(resolved.operations).toContain("update:intelligence_decisions")
  })

  it("supersedes unresolved training Decisions after an explicit personalization reset", async () => {
    const unresolved = {
      id: "decision-old",
      decision_key: "progression:old",
      domain: "training",
      payload_hash: "c".repeat(64),
      result_version: 1,
      status: "active",
      expires_at: "2026-08-19T08:00:00.000Z",
    }
    const harness = adminHarness(null, { intelligence_decisions: [unresolved] })
    const resetEvent: IntelligenceMaterializationEvent = {
      ...materializationEvent(),
      id: "personalization-reset-a",
      eventType: "personalization_reset",
      occurredAt: "2026-08-06T08:00:00.000Z",
      sourceEventCursor: "2026-08-06T08:00:00.000Z|memory|personalization-reset-a",
      payloadHash: "d".repeat(64),
      sessions: [],
      prescriptions: [],
      affectedExerciseIdentityKeys: [],
      nutritionPhase: null,
    }

    await materializeIntelligenceV1Event({
      admin: harness.admin,
      userId: "account-a",
      environment: "preview",
      event: resetEvent,
      requestId: "00000000-0000-4000-8000-000000000046",
    })

    expect(harness.operations).toContain("update:intelligence_decisions")
  })

  it("keeps Production materialization fail-closed", async () => {
    const harness = adminHarness()
    await expect(materializeIntelligenceV1Event({
      admin: harness.admin,
      userId: "account-a",
      environment: "production",
      event: { ...materializationEvent(), environment: "production" },
    })).rejects.toMatchObject({ code: "intelligence_materialization_production_disabled", status: 503 })
    expect(harness.from).not.toHaveBeenCalled()
  })
})
