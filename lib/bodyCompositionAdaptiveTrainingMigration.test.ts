import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const migration = readFileSync(new URL("../supabase/migrations/20260731120000_body_composition_adaptive_training.sql", import.meta.url), "utf8")

function functionDefinition(name: string) {
  return migration.match(new RegExp(`create or replace function public\\.${name}\\([\\s\\S]*?\\n\\$\\$;`, "i"))?.[0] ?? ""
}

describe("body composition and adaptive training migration", () => {
  it("is additive and contains no destructive data operation", () => {
    expect(migration).not.toMatch(/\b(drop table|drop column|truncate|delete from)\b/i)
    expect(migration).toContain("begin;")
    expect(migration).toContain("commit;")
  })

  it("creates private versioned domain tables", () => {
    for (const table of ["body_composition_measurements", "training_profiles", "training_plan_versions", "training_setup_receipts", "training_adaptation_events"]) {
      expect(migration).toContain(`create table if not exists public.${table}`)
      expect(migration).toContain(`alter table public.${table} enable row level security`)
    }
  })

  it("keeps every sensitive table service-only", () => {
    expect(migration).toContain("from public, anon, authenticated")
    expect(migration).toContain("to service_role")
    expect(migration).not.toMatch(/create policy (?:body_composition|training_)/i)
    expect(migration).not.toMatch(/grant\s+(?:select|insert|update|delete)[\s\S]{0,240}\bto authenticated\b/i)
  })

  it("binds body measurement replay to account, environment, and payload", () => {
    const fn = functionDefinition("v53_save_body_composition")
    expect(fn).toContain("measurement.user_id = p_user_id")
    expect(fn).toContain("measurement.environment_key = p_environment_key")
    expect(fn).toContain("measurement.idempotency_key = p_idempotency_key")
    expect(fn).toContain("v_existing.request_payload <> v_payload")
    expect(fn).toContain("idempotency_key_reused_with_different_payload")
  })

  it("serializes plan versioning per account and environment", () => {
    const fn = functionDefinition("v53_complete_training_setup")
    expect(fn).toContain("'v53-training:' || p_user_id::text || ':' || p_environment_key")
    expect(fn).toContain("profile.environment_key = p_environment_key")
    expect(fn).toContain("plan.environment_key = p_environment_key")
    expect(fn).not.toContain("training_environment_conflict")
    expect(migration).toContain("training_profiles_one_active_per_environment_idx")
    expect(migration).toContain("training_plan_versions_one_active_per_environment_idx")
  })

  it("binds every plan relation to the same account and environment", () => {
    expect(migration).toContain("training_plans_profile_scope_fk foreign key (training_profile_id, user_id, environment_key)")
    expect(migration).toContain("training_receipts_plan_scope_fk foreign key (user_id, environment_key, plan_version)")
    expect(migration).toContain("training_adaptations_plan_scope_fk foreign key (training_plan_id, user_id, environment_key)")
  })

  it("preserves superseded profile and plan history", () => {
    expect(migration).toMatch(/update public\.training_profiles[\s\S]+status = 'superseded'/)
    expect(migration).toMatch(/update public\.training_plan_versions[\s\S]+status = 'superseded'/)
    expect(migration).not.toMatch(/delete from public\.training_(profiles|plan_versions)/i)
  })

  it("uses fixed empty search paths and qualified relations", () => {
    expect(migration.match(/security definer/g)).toHaveLength(4)
    expect(migration.match(/set search_path = ''/g)).toHaveLength(4)
    expect(migration).toContain("from public.training_profiles profile")
    expect(migration).toContain("from public.body_composition_measurements measurement")
  })

  it("persists resumable setup drafts with account and environment scope", () => {
    const fn = functionDefinition("v53_save_training_setup_draft")
    expect(fn).toContain("receipt.user_id = p_user_id")
    expect(fn).toContain("receipt.environment_key = p_environment_key")
    expect(fn).toContain("v_receipt.draft_idempotency_key = p_idempotency_key")
    expect(fn).toContain("idempotency_key_reused_with_different_payload")
    expect(migration).toContain("draft_snapshot jsonb")
    expect(migration).toContain("draft_step smallint")
  })

  it("allows setup skip only when a usable plan exists", () => {
    const fn = functionDefinition("v53_skip_training_setup")
    expect(fn).toContain("from public.training_plan_versions plan")
    expect(fn).toContain("from public.workout_templates template")
    expect(fn).toContain("training_setup_skip_requires_plan")
    expect(fn).toContain("v_receipt.current_phase = 'skipped'")
    expect(fn).toContain("'replayed', true")
    expect(fn).toContain("draft_snapshot = null")
  })

  it("indexes foreign keys and account history", () => {
    expect(migration).toContain("training_plan_versions_profile_idx")
    expect(migration).toContain("training_adaptation_events_plan_idx")
    expect(migration).toContain("body_composition_user_measured_idx")
    expect(migration).toContain("training_plan_versions_user_history_idx")
  })

  it("contains no endpoint, secret, account, or project-ref literal", () => {
    expect(migration).not.toMatch(/https?:\/\/|service[_ -]?role[_ -]?key|project[_ -]?ref|@[a-z0-9.-]+\.[a-z]{2,}/i)
  })
})
