import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { verifyGooglePlayPurchase } from "@/lib/billing/googlePlay"
import { paymentsEnabledForCurrentEnvironment } from "@/lib/beta"

const schema = z.object({
  productId: z.enum(["kryvio_pro", "kryvio_ultra"]),
  purchaseToken: z.string().min(16).max(4096),
}).strict()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 8192, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  if (!googleBillingTestEnabled()) return nativeJson(request, { error: "beta_payments_locked", traceId: guard.context.traceId }, { status: 423 })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_purchase", traceId: guard.context.traceId }, { status: 400 })
  const result = await verifyGooglePlayPurchase({ ...parsed.data, userId: context.user.id, providerEventId: `verify:${guard.context.requestId}` })
  const status = result.errorCode === "account_conflict" ? 409 : result.errorCode ? 422 : 200
  const { purchaseTokenHash: _private, ...publicResult } = result
  return nativeJson(request, { ...publicResult, traceId: guard.context.traceId }, { status })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}

function googleBillingTestEnabled() {
  return paymentsEnabledForCurrentEnvironment("google_play")
}
