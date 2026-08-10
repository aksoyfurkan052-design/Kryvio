import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const migrationPath = path.resolve(
  "supabase/migrations/20260808160000_kryvio_knowledge_user_scope_index.sql",
);
const expectedIndex = "kryvio_knowledge_user_scope_retrieval_idx";

function argument(name) {
  const position = process.argv.indexOf(name);
  return position >= 0 ? process.argv[position + 1] : undefined;
}

function auditSql(sql) {
  const violations = [];
  if (!/^\s*--[^\n]*\n\s*begin\s*;/i.test(sql) || !/commit\s*;\s*$/i.test(sql)) {
    violations.push("transaction_boundary_missing");
  }
  if (/\b(drop|delete|truncate|alter\s+table)\b/i.test(sql)) {
    violations.push("non_additive_statement_present");
  }
  if (/(?:supabase\.co|project[_ -]?ref|service[_ -]?role|eyJ[a-zA-Z0-9_-]{20,})/i.test(sql)) {
    violations.push("environment_or_secret_marker_present");
  }
  if (!new RegExp(
    `create\\s+index\\s+if\\s+not\\s+exists\\s+${expectedIndex}\\s+on\\s+public\\.kryvio_knowledge_entries\\s*\\(\\s*user_id\\s*,\\s*environment_key\\s*,\\s*domain\\s*,\\s*status\\s*,\\s*reviewer_state\\s*,\\s*visibility\\s*,\\s*reviewed_at\\s+desc\\s*\\)`,
    "i",
  ).test(sql)) {
    violations.push("expected_user_scope_index_missing");
  }
  return {
    migration: path.basename(migrationPath),
    bytes: Buffer.byteLength(sql),
    sha256: createHash("sha256").update(sql).digest("hex").toUpperCase(),
    violations,
  };
}

async function importPglite(root) {
  if (!root) throw new Error("dry-run requires --pglite-root");
  const modulePath = path.resolve(root, "node_modules/@electric-sql/pglite/dist/index.js");
  if (!existsSync(modulePath)) throw new Error("PGlite module not found under supplied root");
  return import(pathToFileURL(modulePath).href);
}

async function dryRun(sql, root) {
  const { PGlite } = await importPglite(root);
  const database = new PGlite("memory://");
  try {
    await database.waitReady;
    await database.exec(`
      create table public.kryvio_knowledge_entries (
        id uuid primary key,
        user_id uuid,
        environment_key text,
        domain text not null,
        status text not null,
        reviewer_state text not null,
        visibility text not null,
        reviewed_at timestamptz not null
      );
    `);
    await database.exec(sql);
    await database.exec(sql);
    const indexes = await database.query(
      `select indexname, indexdef from pg_indexes
       where schemaname = 'public' and tablename = 'kryvio_knowledge_entries'
       order by indexname`,
    );
    const target = indexes.rows.find((row) => row.indexname === expectedIndex);
    return {
      firstApply: true,
      secondApply: true,
      indexCount: indexes.rows.length,
      expectedIndexPresent: Boolean(target),
      userIdLeading: /\(user_id, environment_key, domain, status, reviewer_state, visibility, reviewed_at desc\)/i.test(
        String(target?.indexdef ?? ""),
      ),
    };
  } finally {
    await database.close();
  }
}

const sql = await readFile(migrationPath, "utf8");
const audit = auditSql(sql);
if (audit.violations.length) throw new Error(`Migration audit failed: ${audit.violations.join(", ")}`);
const command = process.argv[2] ?? "audit";
if (command === "audit") {
  process.stdout.write(`${JSON.stringify(audit, null, 2)}\n`);
} else if (command === "dry-run") {
  process.stdout.write(`${JSON.stringify({ ...audit, dryRun: await dryRun(sql, argument("--pglite-root")) }, null, 2)}\n`);
} else {
  throw new Error(`Unknown command: ${command}`);
}
