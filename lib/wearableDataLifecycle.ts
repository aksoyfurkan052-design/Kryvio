import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"

const wearableSources = ["health_connect", "healthkit"]

/**
 * Stops wearable processing and removes stored summaries plus states derived
 * from them. Manual check-ins and manually entered body weights remain intact.
 */
export async function revokeWearableDataProcessing(
  admin: SupabaseClient,
  userId: string,
  reason: string,
  now = new Date().toISOString(),
) {
  const results = await Promise.all([
    admin.from("health_daily_summaries").delete().eq("user_id", userId).in("source", wearableSources),
    admin.from("body_weight_entries").delete().eq("user_id", userId).in("source", wearableSources),
    admin.from("recovery_daily_states").delete().eq("user_id", userId),
    admin.from("daily_decisions").delete().eq("user_id", userId),
    admin.from("energy_expenditure_states").delete().eq("user_id", userId),
    admin.from("device_connections").delete().eq("user_id", userId).in("provider", wearableSources),
  ])
  if (results.some((result) => result.error)) throw new Error("wearable_data_revoke_failed")

  return { revokedAt: now, reason }
}
