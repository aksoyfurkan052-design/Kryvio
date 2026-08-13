import { NextResponse } from "next/server"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight, withNativeCors } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildPrivacyExport, privacyExportJsonStream, type PrivacyExportPerformance } from "@/lib/privacyData"
import { consumeRouteQuota } from "@/lib/rateLimit"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const quota = await consumeRouteQuota({ userId: auth.user.id, bucket: "privacy_export", requestId: guard.context.requestId, limit: 3, windowSeconds: 3_600 })
  if (!quota.allowed) return nativeJson(request, { error: quota.unavailable ? "rate_limit_unavailable" : "rate_limit_exceeded" }, { status: quota.unavailable ? 503 : 429, headers: { "Retry-After": String(Math.max(1, quota.retryAfter)) } })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  try {
    const performanceResult: PrivacyExportPerformance = { queryDurationMs: 0, manifestDurationMs: 0 }
    const payload = await buildPrivacyExport(admin, auth.user, performanceResult)
    const date = payload.exportedAt.slice(0, 10)
    const acceptsGzip = /(^|,)\s*gzip\s*(,|$)/i.test(request.headers.get("accept-encoding") ?? "")
    const source = privacyExportJsonStream(payload)
    const output = acceptsGzip
      ? source.pipeThrough(new CompressionStream("gzip"))
      : source
    const response = new NextResponse(output, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="kryvio-data-${date}.json"`,
        "Content-Type": "application/json; charset=utf-8",
        ...(acceptsGzip ? { "Content-Encoding": "gzip" } : {}),
        "Server-Timing": [
          `privacy_queries;dur=${performanceResult.queryDurationMs.toFixed(2)}`,
          `privacy_manifest;dur=${performanceResult.manifestDurationMs.toFixed(2)}`,
        ].join(", "),
        "X-Kryvio-Query-Count": String(payload.manifest.queryCount),
        "Access-Control-Expose-Headers": "Content-Disposition, Server-Timing, X-Kryvio-Query-Count",
      },
    })
    const result = withNativeCors(request, response, "GET, OPTIONS")
    result.headers.set("Vary", acceptsGzip ? "Origin, Accept-Encoding" : "Origin")
    return result
  } catch {
    return nativeJson(request, { error: "privacy_export_failed" }, { status: 500 })
  }
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, OPTIONS") }
