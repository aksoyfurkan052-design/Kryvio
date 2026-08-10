import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

const migrationPath = "supabase/migrations/20260804212243_kryvio_intelligence_v1.sql";

describe("Kryvio Intelligence V1 migration", () => {
  it("is additive, transactional, RLS-enabled, and service-only", async () => {
    const sql = await readFile(migrationPath, "utf8");
    const tables = [
      "intelligence_memory_entries", "exercise_response_profiles", "intelligence_decisions",
      "intelligence_outcomes", "intelligence_snapshots", "kryvio_knowledge_entries",
      "intelligence_policy_registry", "intelligence_model_registry", "intelligence_audit_events",
    ];
    expect(sql).toMatch(/\bbegin;/i);
    expect(sql).toMatch(/commit;\s*$/i);
    expect(sql).not.toMatch(/\b(drop\s+(table|schema|column)|truncate|delete\s+from)\b/i);
    expect(sql).not.toMatch(/grant\s+[^;]*(insert|update|delete)[^;]*\s+to\s+(anon|authenticated)/i);
    for (const table of tables) {
      expect(sql).toContain(`create table if not exists public.${table}`);
      expect(sql).toContain(`alter table public.${table} enable row level security`);
      expect(sql).toContain(`revoke all on table public.${table} from public, anon, authenticated, service_role`);
    }
  });

  it("uses fail-closed SECURITY DEFINER functions", async () => {
    const sql = await readFile(migrationPath, "utf8");
    for (const fn of ["v55_record_intelligence_outcome", "v55_forget_personal_memory", "v55_reset_personalization", "v55_correct_personal_memory", "v55_set_personalization_enabled"]) {
      const start = sql.indexOf(`create or replace function public.${fn}`);
      const end = sql.indexOf("$$;", start);
      const body = sql.slice(start, end);
      expect(start).toBeGreaterThan(-1);
      expect(body).toContain("security definer");
      expect(body).toContain("set search_path = ''");
      expect(sql).toContain(`grant execute on function public.${fn}`);
    }
  });

  it("does not contain environment identifiers or secret-shaped values", async () => {
    const sql = await readFile(migrationPath, "utf8");
    expect(sql).not.toMatch(/[a-z]{20}\.supabase\.co/i);
    expect(sql).not.toMatch(/eyJ[a-zA-Z0-9_-]{40,}/);
    expect(sql).not.toMatch(/service[_ -]?role[_ -]?key/i);
  });
});
