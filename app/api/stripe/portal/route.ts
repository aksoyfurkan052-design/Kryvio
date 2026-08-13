import { authenticateRequest } from "@/lib/serverAuth"
import { getStripe, getSupabaseAdmin, publicSiteUrl } from "@/lib/stripeServer"
import { paymentsEnabledForCurrentEnvironment } from "@/lib/beta"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { validateApiRequest } from "@/lib/apiSecurity"
import { consumeRouteQuota } from "@/lib/rateLimit"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  if (!paymentsEnabledForCurrentEnvironment()) return nativeJson(request, { error: "beta_payments_locked" }, { status: 423 })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const quota = await consumeRouteQuota({ userId: context.user.id, bucket: "stripe_portal", requestId: guard.context.requestId, limit: 10, windowSeconds: 600 })
  if (!quota.allowed) return nativeJson(request, { error: quota.unavailable ? "rate_limit_unavailable" : "rate_limit_exceeded" }, { status: quota.unavailable ? 503 : 429, headers: { "Retry-After": String(Math.max(1, quota.retryAfter)) } })
  const stripe = getStripe()
  const admin = getSupabaseAdmin()
  if (!stripe || !admin) return nativeJson(request, { error: "payments_not_configured" }, { status: 503 })

  const customer = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", context.user.id).maybeSingle()
  if (customer.error) return nativeJson(request, { error: "payments_unavailable" }, { status: 503 })
  const data = customer.data
  if (!data?.stripe_customer_id) return nativeJson(request, { error: "customer_not_found" }, { status: 404 })
  const portal = await stripe.billingPortal.sessions.create({ customer: data.stripe_customer_id, return_url: `${publicSiteUrl(request)}/premium` }, { idempotencyKey: `portal-${context.user.id}-${guard.context.requestId}` })
  return nativeJson(request, { url: portal.url })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
