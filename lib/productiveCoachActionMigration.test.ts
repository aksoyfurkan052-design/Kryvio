import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const migration = readFileSync(new URL("../supabase/migrations/20260729120000_productive_reversible_coach_action.sql", import.meta.url), "utf8")

describe("productive reversible Coach action migration", () => {
  it("is additive and preserves user data", () => {
    expect(migration).not.toMatch(/\bdrop\s+table\b/i)
    expect(migration).not.toMatch(/\btruncate\b/i)
    expect(migration).not.toMatch(/\bdelete\s+from\b/i)
    expect(migration).toContain("add column if not exists")
  })

  it("stores the complete proposal contract and one idempotency key per account and environment", () => {
    for (const field of [
      "recommendation_id",
      "recommendation_version",
      "rule_version",
      "model_version",
      "environment_key",
      "before_snapshot",
      "proposed_after_snapshot",
      "expires_at",
      "confirmation_required",
      "idempotency_key",
      "request_id",
      "applied_at",
      "undone_at",
      "result_version",
    ]) expect(migration).toContain(field)
    expect(migration).toContain("on public.coach_action_proposals (user_id, environment_key, idempotency_key)")
  })

  it("serializes apply and undo with the same account-bound advisory lock", () => {
    expect(migration.match(/pg_advisory_xact_lock/g)).toHaveLength(2)
    expect(migration.match(/p_user_id::text \|\| ':' \|\| p_environment_key \|\| ':' \|\| p_proposal_id/g)).toHaveLength(2)
    expect(migration.match(/where id = p_proposal_id[\s\S]{0,180}and user_id = p_user_id[\s\S]{0,180}and environment_key = p_environment_key/g)).toHaveLength(2)
  })

  it("revalidates recommendation, expiration, product truth, safety bounds, and current target before apply", () => {
    expect(migration).toContain("v_proposal.expires_at <= v_now")
    expect(migration).toContain("v_recommendation.expires_at <= v_now")
    expect(migration).toContain("v_expenditure.status <> 'adapting'")
    expect(migration).toContain("v_expenditure.confidence not in ('medium', 'high')")
    expect(migration).toContain("v_expenditure.previous_tdee is distinct from v_proposal.source_previous_value")
    expect(migration).toContain("v_expenditure.calculated_at < v_now - interval '36 hours'")
    expect(migration).toContain("abs(v_after - v_before) > 75")
    expect(migration).toContain("v_current <> v_before")
  })

  it("applies once, records a reversible plan adjustment, and guards undo from overwriting a later edit", () => {
    expect(migration).toMatch(/insert into public\.plan_adjustments[\s\S]+?'accepted'/)
    expect(migration).toMatch(/update public\.profiles[\s\S]+calories_target = v_after/)
    expect(migration).toContain("if v_proposal.status = 'undone' then")
    expect(migration).toContain("if not found or v_current <> v_after then")
    expect(migration).toMatch(/update public\.plan_adjustments[\s\S]+status = 'reverted'/)
    expect(migration).toMatch(/update public\.profiles[\s\S]+calories_target = v_before/)
  })

  it("keeps mutations service-only while retaining own-account reads", () => {
    expect(migration).toContain("revoke all on table public.coach_action_proposals from public, anon, authenticated")
    expect(migration).toContain("grant select on table public.coach_action_proposals to authenticated")
    expect(migration).toMatch(/revoke all on function public\.v50_resolve_productive_coach_action[\s\S]+from public, anon, authenticated;/)
    expect(migration).toMatch(/grant execute on function public\.v50_resolve_productive_coach_action[\s\S]+to service_role;/)
    expect(migration).toMatch(/revoke all on function public\.v50_undo_productive_coach_action[\s\S]+from public, anon, authenticated;/)
    expect(migration).toMatch(/grant execute on function public\.v50_undo_productive_coach_action[\s\S]+to service_role;/)
  })

  it("uses security-definer functions with a fixed search path", () => {
    expect(migration.match(/security definer/g)).toHaveLength(2)
    expect(migration.match(/set search_path = pg_catalog, public/g)).toHaveLength(2)
  })
})
