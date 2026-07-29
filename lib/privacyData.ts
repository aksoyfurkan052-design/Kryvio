import "server-only"

import type { SupabaseClient, User } from "@supabase/supabase-js"

export const PRIVACY_USER_TABLES = [
  ["profiles", "id"], ["settings", "user_id"], ["onboarding_calibrations", "user_id"],
  ["meals", "user_id"], ["meal_entries", "user_id"], ["food_scan_sessions", "user_id"], ["food_scan_items", "user_id"], ["food_scan_corrections", "user_id"],
  ["workouts", "user_id"], ["workout_templates", "user_id"], ["workout_memory_notes", "user_id"], ["exercise_prs", "user_id"],
  ["health_daily_summaries", "user_id"], ["health_providers", "user_id"], ["device_connections", "user_id"], ["recovery_daily_states", "user_id"], ["daily_checkins", "user_id"], ["daily_decisions", "user_id"], ["body_weight_entries", "user_id"], ["energy_expenditure_states", "user_id"],
  ["coach_action_proposals", "user_id"], ["coach_meal_reviews", "user_id"], ["ai_messages", "user_id"], ["ai_usage", "user_id"], ["ai_usage_events", "user_id"], ["api_rate_limit_events", "user_id"],
  ["supplement_routines", "user_id"], ["supplement_logs", "user_id"], ["subscriptions", "user_id"], ["reward_wallets", "user_id"],
  ["friends", "user_id"], ["challenges", "user_id"], ["user_challenges", "user_id"], ["user_events", "user_id"], ["social_connections", "user_id"],
  ["recipe_favorites", "user_id"], ["user_recipes", "user_id"], ["scan_events", "user_id"], ["scan_usage_logs", "user_id"], ["beta_feedback", "user_id"], ["beta_invites", "accepted_by"], ["legal_acceptances", "user_id"], ["legal_document_acceptances", "user_id"],
  ["personal_baselines", "user_id"], ["recommendations", "user_id"], ["plan_adjustments", "user_id"], ["weekly_reviews", "user_id"], ["billing_purchase_events", "user_id"],
] as const

export type PrivacyExport = {
  schemaVersion: 2
  exportedAt: string
  account: Record<string, unknown>
  data: Record<string, unknown[]>
}

export async function buildPrivacyExport(admin: SupabaseClient, user: User): Promise<PrivacyExport> {
  const entries = await Promise.all(PRIVACY_USER_TABLES.map(async ([table, column]) => {
    const result = await admin.from(table).select("*").eq(column, user.id).limit(10_000)
    if (result.error) throw new Error(`privacy_export_failed:${table}`)
    return [table, (result.data ?? []).map((row) => redactSecrets(table, row as Record<string, unknown>))] as const
  }))
  return {
    schemaVersion: 2,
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
    data: Object.fromEntries(entries),
  }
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
