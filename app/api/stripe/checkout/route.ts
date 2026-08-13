import { validateApiRequest } from "@/lib/apiSecurity"
import { authenticateRequest, getEntitlement } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { getStripe, getSupabaseAdmin, publicSiteUrl, stripePriceId } from "@/lib/stripeServer"
import type { PlanTier } from "@/lib/types"
import { paymentsEnabledForCurrentEnvironment } from "@/lib/beta"
import { consumeRouteQuota } from "@/lib/rateLimit"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 4_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  if (!paymentsEnabledForCurrentEnvironment()) return nativeJson(request, { error: "beta_payments_locked" }, { status: 423 })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const quota = await consumeRouteQuota({ userId: context.user.id, bucket: "stripe_checkout", requestId: guard.context.requestId, limit: 10, windowSeconds: 600 })
  if (!quota.allowed) return nativeJson(request, { error: quota.unavailable ? "rate_limit_unavailable" : "rate_limit_exceeded" }, { status: quota.unavailable ? 503 : 429, headers: { "Retry-After": String(Math.max(1, quota.retryAfter)) } })

  const stripe = getStripe()
  const admin = getSupabaseAdmin()
  if (!stripe || !admin) return nativeJson(request, { error: "payments_not_configured" }, { status: 503 })

  const body = await request.json().catch(() => ({}))
  const plan: PlanTier = body.plan === "ultra" ? "ultra" : body.plan === "pro" ? "pro" : "free"
  const billing = body.billing === "yearly" ? "yearly" : "monthly"
  const returnTarget = body.returnTarget === "native" ? "native" : "web"
  const price = stripePriceId(plan, billing)
  if (plan === "free" || !price) return nativeJson(request, { error: "price_not_configured" }, { status: 503 })

  const entitlement = await getEntitlement(context)
  if (entitlement.plan !== "free" && (entitlement.status === "active" || entitlement.status === "trialing" || entitlement.status === "grace_period")) {
    return nativeJson(request, { error: "already_subscribed" }, { status: 409 })
  }

  const subscriptionQuery = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", context.user.id).maybeSingle()
  if (subscriptionQuery.error) return nativeJson(request, { error: "payments_unavailable" }, { status: 503 })
  const subscription = subscriptionQuery.data
  let customerId = typeof subscription?.stripe_customer_id === "string" ? subscription.stripe_customer_id : ""
  if (!customerId) {
    const customer = await stripe.customers.create({ email: context.user.email, metadata: { kryvio_user_id: context.user.id } }, { idempotencyKey: `customer-${context.user.id}` })
    customerId = customer.id
    const customerWrite = await admin.from("subscriptions").upsert({ user_id: context.user.id, plan: "free", status: "inactive", stripe_customer_id: customerId, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
    if (customerWrite.error) return nativeJson(request, { error: "payments_unavailable" }, { status: 503 })
  }

  const siteUrl = publicSiteUrl(request)
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    allow_promotion_codes: true,
    client_reference_id: context.user.id,
    metadata: { kryvio_user_id: context.user.id, plan, billing },
    subscription_data: { metadata: { kryvio_user_id: context.user.id, plan, billing } },
    success_url: returnTarget === "native" ? `${siteUrl}/mobile-return?checkout=success` : `${siteUrl}/premium?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: returnTarget === "native" ? `${siteUrl}/mobile-return?checkout=canceled` : `${siteUrl}/premium?checkout=canceled`,
  }, { idempotencyKey: `checkout-${context.user.id}-${guard.context.requestId}` })
  return nativeJson(request, { url: session.url })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
