import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const migrationPath = "supabase/migrations/20260808160000_kryvio_knowledge_user_scope_index.sql";

describe("Kryvio knowledge user-scope index migration draft", () => {
  it("is additive, transactional, environment-neutral, and user-led", async () => {
    const sql = await readFile(migrationPath, "utf8");

    expect(sql).toMatch(/\bbegin\s*;/i);
    expect(sql).toMatch(/commit\s*;\s*$/i);
    expect(sql).toMatch(
      /create\s+index\s+if\s+not\s+exists\s+kryvio_knowledge_user_scope_retrieval_idx\s+on\s+public\.kryvio_knowledge_entries\s*\(\s*user_id\s*,\s*environment_key\s*,\s*domain\s*,\s*status\s*,\s*reviewer_state\s*,\s*visibility\s*,\s*reviewed_at\s+desc\s*\)/i,
    );
    expect(sql).not.toMatch(/\b(drop|delete|truncate|alter\s+table)\b/i);
    expect(sql).not.toMatch(/(?:supabase\.co|project[_ -]?ref|service[_ -]?role|eyJ[a-zA-Z0-9_-]{20,})/i);
    expect(createHash("sha256").update(sql).digest("hex")).toHaveLength(64);
  });
});
