import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const migration = readFileSync(
  new URL("../supabase/migrations/20260813152724_production_web_launch_forward.sql", import.meta.url),
  "utf8",
).replace(/\r\n/g, "\n")

const requiredTables = [
  "body_composition_measurements",
  "community_blocks",
  "community_friendships",
  "community_profiles",
  "community_relationship_operations",
  "exercise_response_profiles",
  "intelligence_audit_events",
  "intelligence_decisions",
  "intelligence_memory_entries",
  "intelligence_model_registry",
  "intelligence_outcomes",
  "intelligence_policy_registry",
  "intelligence_snapshots",
  "kryvio_knowledge_entries",
  "legal_document_acceptances",
  "onboarding_draft_operations",
  "onboarding_drafts",
  "personal_plans",
  "training_adaptation_events",
  "training_plan_versions",
  "training_profiles",
  "training_setup_receipts",
] as const

const stripeFunctions = [
  "v56_claim_stripe_event",
  "v56_finish_stripe_event",
  "v56_apply_stripe_subscription_event",
] as const

describe("Production Web launch forward migration", () => {
  it("is one bounded transaction without destructive schema or bulk-data operations", () => {
    expect(migration.match(/^begin;$/gim)).toHaveLength(1)
    expect(migration.match(/^commit;$/gim)).toHaveLength(1)
    expect(migration).toContain("set local lock_timeout = '5s'")
    expect(migration).toContain("set local statement_timeout = '120s'")
    expect(migration).not.toMatch(/\b(drop\s+table|drop\s+column|truncate)\b/i)

    const deletes = migration.match(/\bdelete\s+from\b/gi) ?? []
    expect(deletes).toHaveLength(1)
    expect(migration).toMatch(/delete from public\.onboarding_drafts draft\s+where draft\.user_id = p_user_id\s+and draft\.environment_key = p_environment_key/i)
  })

  it("creates every required missing table and enables RLS", () => {
    for (const table of requiredTables) {
      expect(migration).toContain(`create table if not exists public.${table}`)
      expect(migration).toContain(`alter table public.${table} enable row level security`)
    }
  })

  it("hardens all SECURITY DEFINER functions with an empty search path", () => {
    const definers = migration.match(/\nsecurity definer\n/gi) ?? []
    const emptySearchPaths = migration.match(/\nsecurity definer\nset search_path = ''/gi) ?? []
    expect(definers.length).toBeGreaterThan(0)
    expect(emptySearchPaths).toHaveLength(definers.length)
    expect(migration).not.toMatch(/\nset search_path\s*=\s*(?:public|pg_catalog)/i)
  })

  it("keeps Stripe ordering functions service-only and environment scoped", () => {
    for (const functionName of stripeFunctions) {
      expect(migration).toContain(`create or replace function public.${functionName}`)
      expect(migration).toMatch(new RegExp(`revoke all on function public\\.${functionName}\\([\\s\\S]*?from public, anon, authenticated`, "i"))
      expect(migration).toMatch(new RegExp(`grant execute on function public\\.${functionName}\\([\\s\\S]*?to service_role`, "i"))
    }
    expect(migration).toContain("environment_key")
    expect(migration).toContain("provider_created_at")
    expect(migration).toContain("provider_event_created_at")
  })

  it("contains no endpoint, project reference, secret, account, or email literal", () => {
    expect(migration).not.toMatch(/https?:\/\/|project[_ -]?ref|service[_ -]?role[_ -]?key|sb_(?:secret|publishable)_|@[a-z0-9.-]+\.[a-z]{2,}/i)
  })
})
