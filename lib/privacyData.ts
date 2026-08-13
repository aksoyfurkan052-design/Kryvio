import "server-only"

import { createHash } from "node:crypto"
import type { SupabaseClient, User } from "@supabase/supabase-js"

export const PRIVACY_USER_TABLES = [
  ["profiles", "id"], ["settings", "user_id"], ["onboarding_calibrations", "user_id"], ["onboarding_drafts", "user_id"], ["onboarding_draft_operations", "user_id"], ["personal_plans", "user_id"],
  ["meals", "user_id"], ["meal_entries", "user_id"], ["food_scan_sessions", "user_id"], ["food_scan_items", "user_id"], ["food_scan_corrections", "user_id"],
  ["workouts", "user_id"], ["workout_templates", "user_id"], ["workout_memory_notes", "user_id"], ["exercise_prs", "user_id"],
  ["health_daily_summaries", "user_id"], ["health_providers", "user_id"], ["device_connections", "user_id"], ["recovery_daily_states", "user_id"], ["daily_checkins", "user_id"], ["daily_decisions", "user_id"], ["body_weight_entries", "user_id"], ["energy_expenditure_states", "user_id"],
  ["body_composition_measurements", "user_id"], ["training_profiles", "user_id"], ["training_plan_versions", "user_id"], ["training_setup_receipts", "user_id"], ["training_adaptation_events", "user_id"],
  ["coach_action_proposals", "user_id"], ["coach_meal_reviews", "user_id"], ["ai_messages", "user_id"], ["ai_usage", "user_id"], ["ai_usage_events", "user_id"], ["api_rate_limit_events", "user_id"],
  ["supplement_routines", "user_id"], ["supplement_logs", "user_id"], ["subscriptions", "user_id"], ["reward_wallets", "user_id"],
  ["friends", "user_id"], ["community_profiles", "user_id"], ["challenges", "user_id"], ["user_challenges", "user_id"], ["user_events", "user_id"], ["social_connections", "user_id"],
  ["recipe_favorites", "user_id"], ["user_recipes", "user_id"], ["scan_events", "user_id"], ["scan_usage_logs", "user_id"], ["beta_feedback", "user_id"], ["beta_invites", "accepted_by"], ["legal_acceptances", "user_id"], ["legal_document_acceptances", "user_id"],
  ["personal_baselines", "user_id"], ["recommendations", "user_id"], ["plan_adjustments", "user_id"], ["weekly_reviews", "user_id"], ["billing_purchase_events", "user_id"],
  ["intelligence_memory_entries", "user_id"], ["exercise_response_profiles", "user_id"], ["intelligence_decisions", "user_id"], ["intelligence_outcomes", "user_id"], ["intelligence_snapshots", "user_id"], ["kryvio_knowledge_entries", "user_id"], ["intelligence_audit_events", "user_id"],
] as const

export const PRIVACY_RELATION_SCOPES = [
  ["community_friendships_sent", "community_friendships", "requester_id"],
  ["community_friendships_received", "community_friendships", "addressee_id"],
  ["community_blocks_created", "community_blocks", "blocker_id"],
  ["community_blocks_received", "community_blocks", "blocked_id"],
  ["community_relationship_operations_actor", "community_relationship_operations", "actor_id"],
  ["community_relationship_operations_target", "community_relationship_operations", "target_user_id"],
] as const

const OPTIONAL_ADDITIVE_PRIVACY_TABLES = new Set([
  "onboarding_drafts",
  "onboarding_draft_operations",
  "personal_plans",
  "community_profiles",
  "community_friendships",
  "community_blocks",
  "community_relationship_operations",
  "body_composition_measurements",
  "training_profiles",
  "training_plan_versions",
  "training_setup_receipts",
  "training_adaptation_events",
  "intelligence_memory_entries",
  "exercise_response_profiles",
  "intelligence_decisions",
  "intelligence_outcomes",
  "intelligence_snapshots",
  "kryvio_knowledge_entries",
  "intelligence_audit_events",
])

export const PRIVACY_EXPORT_PAGE_SIZE = 1_000
const PRIVACY_EXPORT_QUERY_CONCURRENCY = 8

export type PrivacyExport = {
  schemaVersion: 3
  exportedAt: string
  account: Record<string, unknown>
  manifest: {
    format: "kryvio-account-export"
    version: 1
    checksumAlgorithm: "sha256"
    queryCount: number
    totalRecords: number
    sections: Record<string, { records: number; bytes: number; sha256: string }>
  }
  data: Record<string, unknown[]>
}

export type PrivacyExportPerformance = {
  queryDurationMs: number
  manifestDurationMs: number
}

export async function buildPrivacyExport(
  admin: SupabaseClient,
  user: User,
  performanceResult?: PrivacyExportPerformance,
): Promise<PrivacyExport> {
  const queryStartedAt = performance.now()
  const scopes = [
    ...PRIVACY_USER_TABLES.map(([table, column]) => ({ outputKey: table, table, column })),
    ...PRIVACY_RELATION_SCOPES.map(([outputKey, table, column]) => ({ outputKey, table, column })),
  ]
  const entries = await mapWithConcurrency(scopes, PRIVACY_EXPORT_QUERY_CONCURRENCY, async ({ outputKey, table, column }) => {
    const loaded = await loadPrivacyRows(admin, table, column, user.id)
    return {
      outputKey,
      rows: loaded.rows.map((row) => redactSecrets(table, row)),
      queryCount: loaded.queryCount,
    }
  })
  const queryDurationMs = performance.now() - queryStartedAt
  const data = Object.fromEntries(entries.map(({ outputKey, rows }) => [outputKey, rows]))
  const queryCount = entries.reduce((sum, entry) => sum + entry.queryCount, 0)
  const manifestStartedAt = performance.now()
  const manifest = buildPrivacyExportManifest(data, queryCount)
  const manifestDurationMs = performance.now() - manifestStartedAt
  if (performanceResult) {
    performanceResult.queryDurationMs = queryDurationMs
    performanceResult.manifestDurationMs = manifestDurationMs
  }
  return {
    schemaVersion: 3,
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email ?? null,
      createdAt: user.created_at,
      lastSignInAt: user.last_sign_in_at ?? null,
      providers: Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : [],
      locale: typeof user.user_metadata?.locale === "string" ? user.user_metadata.locale : null,
      name: typeof user.user_metadata?.name === "string" ? user.user_metadata.name : null,
    },
    manifest,
    data,
  }
}

export function buildPrivacyExportManifest(
  data: Record<string, unknown[]>,
  queryCount = PRIVACY_USER_TABLES.length + PRIVACY_RELATION_SCOPES.length,
): PrivacyExport["manifest"] {
  const sections = Object.fromEntries(Object.entries(data).map(([key, rows]) => [key, privacySectionDigest(rows)]))
  return {
    format: "kryvio-account-export",
    version: 1,
    checksumAlgorithm: "sha256",
    queryCount,
    totalRecords: Object.values(data).reduce((sum, rows) => sum + rows.length, 0),
    sections,
  }
}

export async function loadPrivacyRows(
  admin: SupabaseClient,
  table: string,
  column: string,
  userId: string,
): Promise<{ rows: Record<string, unknown>[]; queryCount: number }> {
  const rows: Record<string, unknown>[] = []
  let queryCount = 0
  for (let offset = 0; ; offset += PRIVACY_EXPORT_PAGE_SIZE) {
    queryCount += 1
    const result = await admin.from(table).select("*").eq(column, userId)
      .range(offset, offset + PRIVACY_EXPORT_PAGE_SIZE - 1)
    if (result.error?.code === "42P01" && OPTIONAL_ADDITIVE_PRIVACY_TABLES.has(table)) return { rows: [], queryCount }
    if (result.error) throw new Error(`privacy_export_failed:${table}`)
    const page = (result.data ?? []) as Record<string, unknown>[]
    rows.push(...page)
    if (page.length < PRIVACY_EXPORT_PAGE_SIZE) return { rows, queryCount }
  }
}

export function privacyExportJsonStream(payload: PrivacyExport) {
  const chunks = privacyExportJsonChunks(payload)
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = chunks.next()
      if (next.done) controller.close()
      else controller.enqueue(encoder.encode(next.value))
    },
  })
}

export function* privacyExportJsonChunks(payload: PrivacyExport): Generator<string> {
  const head = JSON.stringify({
    schemaVersion: payload.schemaVersion,
    exportedAt: payload.exportedAt,
    account: payload.account,
    manifest: payload.manifest,
  })
  yield `${head.slice(0, -1)},"data":{`
  let sectionIndex = 0
  for (const [key, rows] of Object.entries(payload.data)) {
    if (sectionIndex > 0) yield ","
    yield `${JSON.stringify(key)}:[`
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      if (rowIndex > 0) yield ","
      yield JSON.stringify(rows[rowIndex])
    }
    yield "]"
    sectionIndex += 1
  }
  yield "}}"
}

function privacySectionDigest(rows: unknown[]) {
  const hash = createHash("sha256")
  let bytes = 2
  hash.update("[")
  rows.forEach((row, index) => {
    const serialized = JSON.stringify(row)
    if (index > 0) {
      hash.update(",")
      bytes += 1
    }
    hash.update(serialized)
    bytes += Buffer.byteLength(serialized)
  })
  hash.update("]")
  return { records: rows.length, bytes, sha256: hash.digest("hex") }
}

export async function removePrivateFeedbackFiles(admin: SupabaseClient, userId: string) {
  const result = await admin.from("beta_feedback").select("screenshot_path").eq("user_id", userId).not("screenshot_path", "is", null)
  if (result.error) throw new Error("feedback_files_lookup_failed")
  const paths = (result.data ?? []).map((row) => String(row.screenshot_path || "")).filter((path) => path.startsWith(`${userId}/`))
  for (let offset = 0; offset < paths.length; offset += 100) {
    const removal = await admin.storage.from("beta-feedback").remove(paths.slice(offset, offset + 100))
    if (removal.error) throw new Error("feedback_files_remove_failed")
  }
}

export function redactPrivacyRow(table: string, row: Record<string, unknown>) {
  const redacted = redactValue(row) as Record<string, unknown>
  if (table === "device_connections") {
    const hadCredentials = Boolean(row.access_token_encrypted || row.refresh_token_encrypted)
    return { ...redacted, credentials: hadCredentials ? "redacted_security_credential" : null }
  }
  if (table === "billing_purchase_events") {
    const { provider_event_id: _providerEvent, ...safe } = redacted
    return safe
  }
  return redacted
}

function redactSecrets(table: string, row: Record<string, unknown>) {
  return redactPrivacyRow(table, row)
}

function redactValue(value: unknown, key = ""): unknown {
  if (sensitiveKey(key)) return "redacted_security_credential"
  if (Array.isArray(value)) return value.map((item) => redactValue(item))
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([nestedKey, nestedValue]) => [nestedKey, redactValue(nestedValue, nestedKey)]))
  }
  return value
}

function sensitiveKey(key: string) {
  return /(^|_)(access_token|refresh_token|purchase_token|reference_token|signed_reference|secret|password|credential|authorization|api_key|token_hash)($|_)/i.test(key)
}

async function mapWithConcurrency<T, R>(values: readonly T[], concurrency: number, worker: (value: T) => Promise<R>) {
  const output = new Array<R>(values.length)
  let cursor = 0
  await Promise.all(Array.from({ length: Math.min(concurrency, values.length) }, async () => {
    while (cursor < values.length) {
      const index = cursor
      cursor += 1
      output[index] = await worker(values[index]!)
    }
  }))
  return output
}
