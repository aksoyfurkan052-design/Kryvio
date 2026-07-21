import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"

const categories = [
  { key: "wearable_summaries", table: "health_daily_summaries", retention: "wearable_consent" },
  { key: "manual_checkins", table: "daily_checkins", retention: "account" },
  { key: "recovery_states", table: "recovery_daily_states", retention: "wearable_or_account" },
  { key: "daily_decisions", table: "daily_decisions", retention: "wearable_or_account" },
] as const

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })

  let results: Array<{ key: string; count: number; latestDate: string | null; retention: string }>
  try {
    results = await Promise.all(categories.map(async (category) => {
      const result = await auth.supabase
        .from(category.table)
        .select("date_key", { count: "exact" })
        .eq("user_id", auth.user.id)
        .order("date_key", { ascending: false })
        .limit(1)
      if (result.error) throw new Error(`recovery_privacy_summary_failed:${category.key}`)
      return {
        key: category.key,
        count: result.count ?? 0,
        latestDate: result.data?.[0]?.date_key ? String(result.data[0].date_key) : null,
        retention: category.retention,
      }
    }))
  } catch {
    return nativeJson(request, { error: "recovery_privacy_summary_failed" }, { status: 500 })
  }

  return nativeJson(request, {
    categories: results,
    rawWearableRecordsStored: false,
    photosStored: false,
    advertisingUse: false,
  }, { headers: { "Cache-Control": "private, no-store" } })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, OPTIONS") }
