import { authenticateRequest } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { sessionStartSchema, startSessionFromTemplate } from "@/lib/workoutApi"
import { validateApiRequest } from "@/lib/apiSecurity"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 64_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const parsed = sessionStartSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_session_start" }, { status: 400 })
  const result = await startSessionFromTemplate(context, parsed.data, guard.context.requestId)
  if ("error" in result) return nativeJson(request, { error: result.error, safety: "safety" in result ? result.safety : undefined }, { status: result.status })
  return nativeJson(request, { workout: result.workout, replayed: result.replayed ?? false }, { status: result.replayed ? 200 : 201 })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
