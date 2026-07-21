import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

const schema = z.object({ resolution: z.enum(["completed", "dismissed"]) }).strict()

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 1024, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  const id = z.string().uuid().safeParse((await params).id)
  if (!parsed.success || !id.success) return nativeJson(request, { error: "invalid_resolution", traceId: guard.context.traceId }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })

  const update = await admin.from("recommendations").update({
    state: parsed.data.resolution,
    resolution: parsed.data.resolution,
    resolved_at: new Date().toISOString(),
  }).eq("id", id.data).eq("user_id", context.user.id).eq("state", "active").select("id,state,resolved_at").maybeSingle()
  if (update.error || !update.data) return nativeJson(request, { error: "recommendation_not_found", traceId: guard.context.traceId }, { status: 404 })
  return nativeJson(request, { recommendation: update.data, traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
