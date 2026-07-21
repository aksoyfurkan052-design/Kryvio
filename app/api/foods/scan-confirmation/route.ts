import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 128_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required" }, { status: 401 })
  return nativeJson(request, { error: "deprecated_endpoint", replacement: "/api/meals/confirm" }, { status: 410 })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
