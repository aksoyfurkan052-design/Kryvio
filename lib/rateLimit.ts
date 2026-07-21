import "server-only"

import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

export async function consumeRouteQuota(input: {
  userId: string
  bucket: string
  requestId: string
  limit: number
  windowSeconds: number
}) {
  const admin = getSupabaseAdmin()
  if (!admin) return { allowed: false, duplicate: false, used: 0, retryAfter: 60, unavailable: true }
  const { data, error } = await admin.rpc("v37_consume_route_quota", {
    p_user_id: input.userId,
    p_bucket: input.bucket,
    p_request_id: input.requestId,
    p_limit: input.limit,
    p_window_seconds: input.windowSeconds,
  })
  if (error) return { allowed: false, duplicate: false, used: 0, retryAfter: 60, unavailable: true }
  const row = Array.isArray(data) ? data[0] : data
  return {
    allowed: Boolean(row?.allowed),
    duplicate: Boolean(row?.duplicate),
    used: Number(row?.used ?? 0),
    retryAfter: Number(row?.retry_after_seconds ?? 0),
    unavailable: false,
  }
}
