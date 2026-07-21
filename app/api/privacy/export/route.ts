import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildPrivacyExport } from "@/lib/privacyData"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  try {
    const payload = await buildPrivacyExport(admin, auth.user)
    const date = payload.exportedAt.slice(0, 10)
    return nativeJson(request, payload, { headers: { "Cache-Control": "private, no-store", "Content-Disposition": `attachment; filename="kryvio-data-${date}.json"` } }, "GET, OPTIONS")
  } catch {
    return nativeJson(request, { error: "privacy_export_failed" }, { status: 500 })
  }
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, OPTIONS") }
