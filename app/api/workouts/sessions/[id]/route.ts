import { authenticateRequest } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { sessionUpdateSchema, updateWorkoutSession } from "@/lib/workoutApi"
import { validateApiRequest } from "@/lib/apiSecurity"

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "PATCH", contentTypes: ["application/json"], maxBytes: 256_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const { id } = await context.params
  const parsed = sessionUpdateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_session_update" }, { status: 400 })
  const result = await updateWorkoutSession(auth, id, parsed.data, guard.context.requestId)
  if ("error" in result) return nativeJson(request, { error: result.error }, { status: result.status })
  return nativeJson(request, { workout: result.workout })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "PATCH, OPTIONS")
}
