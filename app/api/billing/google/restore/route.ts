import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { verifyGooglePlayPurchase } from "@/lib/billing/googlePlay"
import { paymentsEnabledForCurrentEnvironment } from "@/lib/beta"

const purchaseSchema = z.object({ productId: z.enum(["kryvio_pro", "kryvio_ultra"]), purchaseToken: z.string().min(16).max(4096) }).strict()
const schema = z.object({ purchases: z.array(purchaseSchema).max(10) }).strict()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 32_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  if (!paymentsEnabledForCurrentEnvironment("google_play")) return nativeJson(request, { error: "beta_payments_locked", traceId: guard.context.traceId }, { status: 423 })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_restore", traceId: guard.context.traceId }, { status: 400 })

  const results = []
  for (const [index, purchase] of parsed.data.purchases.entries()) {
    results.push(await verifyGooglePlayPurchase({ ...purchase, userId: context.user.id, providerEventId: `restore:${guard.context.requestId}:${index}` }))
  }
  const restored = results.filter((result) => result.entitlementUpdated && result.plan !== "free").sort((left, right) => (right.plan === "ultra" ? 2 : 1) - (left.plan === "ultra" ? 2 : 1))[0] ?? null
  return nativeJson(request, { restored, results: results.map(({ purchaseTokenHash: _private, ...result }) => result), traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
