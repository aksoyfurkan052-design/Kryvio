import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8")
const migration = read("supabase/migrations/20260804212243_kryvio_intelligence_v1.sql")
const deleteRoute = read("app/api/privacy/account/route.ts")
const privacyExport = read("lib/privacyData.ts")

const accountBoundTables = [
  "intelligence_memory_entries",
  "exercise_response_profiles",
  "intelligence_decisions",
  "intelligence_outcomes",
  "intelligence_snapshots",
  "kryvio_knowledge_entries",
  "intelligence_audit_events",
] as const

describe("Intelligence V1 privacy and deletion contract", () => {
  it("exports every account-bound memory, feature, decision, outcome, snapshot, knowledge, and audit object", () => {
    for (const table of accountBoundTables) expect(privacyExport).toContain(`["${table}", "user_id"]`)
  })

  it("cascades every account-bound Intelligence V1 object from the auth account", () => {
    for (const table of accountBoundTables) {
      const start = migration.indexOf(`create table if not exists public.${table}`)
      const end = migration.indexOf("\n);", start)
      expect(start, `${table} exists`).toBeGreaterThanOrEqual(0)
      expect(migration.slice(start, end), `${table} account deletion`).toMatch(/user_id uuid(?: not null)? references auth\.users\(id\) on delete cascade/)
    }
    expect(deleteRoute).toContain("admin.auth.admin.deleteUser(auth.user.id)")
  })

  it("keeps direct table access service-only and does not expose registries as personal export data", () => {
    for (const table of [...accountBoundTables, "intelligence_policy_registry", "intelligence_model_registry"]) {
      expect(migration).toContain(`alter table public.${table} enable row level security`)
      expect(migration).toContain(`revoke all on table public.${table} from public, anon, authenticated, service_role`)
      expect(migration).not.toMatch(new RegExp(`grant [^;]+ on table public\\.${table} to (?:anon|authenticated)`))
    }
    expect(privacyExport).not.toContain('["intelligence_policy_registry", "user_id"]')
    expect(privacyExport).not.toContain('["intelligence_model_registry", "user_id"]')
  })

  it("uses secure definer functions with an empty search path and service-role execution only", () => {
    expect((migration.match(/security definer\s+set search_path = ''/g) ?? [])).toHaveLength(5)
    expect((migration.match(/grant execute on function public\.v55_[^(]+\([^;]+\) to service_role;/g) ?? [])).toHaveLength(5)
    expect(migration).not.toMatch(/grant execute on function public\.v55_[^(]+\([^;]+\) to (?:anon|authenticated);/)
  })
})
