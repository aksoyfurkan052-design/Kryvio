import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const migration = readFileSync(new URL("../supabase/migrations/20260801234110_training_adaptation_event_runtime.sql", import.meta.url), "utf8")

function functionDefinition(name: string) {
  return migration.match(new RegExp(`create or replace function public\\.${name}\\([\\s\\S]*?\\n\\$\\$;`, "i"))?.[0] ?? ""
}

describe("training adaptation event runtime migration", () => {
  it("is additive and contains no destructive data mutation", () => {
    expect(migration).toContain("begin;")
    expect(migration).toContain("commit;")
    expect(migration).not.toMatch(/\b(drop\s+table|drop\s+column|truncate|delete\s+from)\b/i)
    expect(migration).toContain("add column if not exists")
  })

  it("adds every canonical contract field without replacing the legacy event type", () => {
    for (const field of [
      "plan_version", "workout_id", "day_key", "canonical_event_type", "trigger_key",
      "source_key", "input_snapshot", "proposed_after_snapshot", "applied_after_snapshot",
      "confidence_class", "canonical_status", "reason_code", "recommendation_id",
      "recommendation_version", "payload_hash", "parent_event_id", "applied_at",
      "superseded_at", "actor", "policy_version", "schema_version", "result_version",
    ]) expect(migration).toContain(`add column if not exists ${field}`)
    expect(migration).not.toMatch(/drop constraint[^\n]+training_adaptations_type_check/i)
  })

  it("serializes payload-bound writes per account and environment", () => {
    const fn = functionDefinition("v54_record_training_adaptation_event")
    expect(fn).toContain("p_user_id::text || ':' || p_environment_key || ':' || p_idempotency_key")
    expect(fn).toContain("event.user_id = p_user_id")
    expect(fn).toContain("event.environment_key = p_environment_key")
    expect(fn).toContain("event.idempotency_key = p_idempotency_key")
    expect(fn).toContain("v_existing.payload_hash is distinct from p_payload_hash")
    expect(fn).toContain("idempotency_key_reused_with_different_payload")
  })

  it("revalidates the plan, plan version, completed workout and session binding", () => {
    const fn = functionDefinition("v54_record_training_adaptation_event")
    expect(fn).toContain("plan.user_id = p_user_id")
    expect(fn).toContain("plan.environment_key = p_environment_key")
    expect(fn).toContain("plan.plan_version = v_plan_version")
    expect(fn).toContain("plan_session->>'id' = v_session_id")
    expect(fn).toContain("workout.user_id = p_user_id")
    expect(fn).toContain("v_workout.status <> 'completed'")
    expect(fn).toContain("workout_session_mismatch")
  })

  it("rejects unknown, oversized and executable payload content", () => {
    const fn = functionDefinition("v54_record_training_adaptation_event")
    expect(fn).toContain("unknown_training_adaptation_field")
    expect(fn).toContain("octet_length(p_event::text) > 32768")
    expect(fn).toContain("unsafe_training_adaptation_payload")
    expect(fn).toContain("invalid_training_adaptation_input_snapshot")
    expect(fn).toContain("invalid_training_adaptation_snapshot")
    expect(fn).toContain("'plannedSets', 'completedSets', 'completion', 'durationSeconds'")
    expect(fn).toContain("'sessionId', 'exerciseId', 'field', 'value', 'totalSessionSets'")
    expect(migration).toContain("octet_length(input_snapshot::text) <= 16384")
  })

  it("keeps history append-only and serializes one reversible child event", () => {
    const fn = functionDefinition("v54_record_training_adaptation_event")
    expect(fn).toContain("v54-training-adaptation-revert:")
    expect(fn).toContain("event.canonical_status = 'applied'")
    expect(fn).toContain("adaptation_already_reverted")
    expect(fn).toContain("adaptation_revert_snapshot_conflict")
    expect(fn).not.toMatch(/\bupdate\s+public\.training_adaptation_events\b/i)
    expect(migration).toContain("training_adaptation_events_single_revert_idx")
  })

  it("keeps direct mutation service-only and exposes only the writer RPC", () => {
    expect(migration).toContain("alter table public.training_adaptation_events enable row level security")
    expect(migration).toContain("revoke all on table public.training_adaptation_events from public, anon, authenticated, service_role")
    expect(migration).toContain("grant select, insert on table public.training_adaptation_events to service_role")
    expect(migration).toMatch(/revoke all on function public\.v54_record_training_adaptation_event[\s\S]+from public, anon, authenticated;/)
    expect(migration).toMatch(/grant execute on function public\.v54_record_training_adaptation_event[\s\S]+to service_role;/)
  })

  it("uses one security-definer function with an empty search path and qualified relations", () => {
    expect(migration.match(/security definer/g)).toHaveLength(1)
    expect(migration.match(/set search_path = ''/g)).toHaveLength(1)
    expect(migration).toContain("from public.training_plan_versions plan")
    expect(migration).toContain("from public.workouts workout")
  })

  it("contains no endpoint, secret, account, email or project-reference literal", () => {
    expect(migration).not.toMatch(/https?:\/\/|service[_ -]?role[_ -]?key|project[_ -]?ref|@[a-z0-9.-]+\.[a-z]{2,}/i)
  })
})
