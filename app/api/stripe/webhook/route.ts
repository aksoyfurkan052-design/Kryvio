import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { getStripe, getSupabaseAdmin, planForPrice } from "@/lib/stripeServer"
import { stripeEnvironmentKey, stripeWebhookEventAllowed } from "@/lib/billing/stripeCore"

export const runtime = "nodejs"

export async function POST(request: Request) {
  const stripe = getStripe()
  const admin = getSupabaseAdmin()
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  const signature = request.headers.get("stripe-signature")
  if (!stripe || !admin || !webhookSecret || !signature) return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 })

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, webhookSecret)
  } catch {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 })
  }

  if (!stripeWebhookEventAllowed({
    livemode: event.livemode,
    releaseMode: process.env.KRYVIO_RELEASE_MODE,
    vercelEnv: process.env.VERCEL_ENV,
    nodeEnv: process.env.NODE_ENV,
    testMode: process.env.KRYVIO_STRIPE_TEST_MODE,
    productionMode: process.env.KRYVIO_STRIPE_PRODUCTION_ENABLED,
  })) return NextResponse.json({ error: "billing_environment_locked" }, { status: 423 })

  const environmentKey = stripeEnvironmentKey({
    livemode: event.livemode,
    vercelEnv: process.env.VERCEL_ENV,
    nodeEnv: process.env.NODE_ENV,
  })
  const eventCreatedAt = new Date(event.created * 1000).toISOString()
  const claim = await admin.rpc("v56_claim_stripe_event", {
    p_event_id: event.id,
    p_event_type: event.type,
    p_livemode: event.livemode,
    p_payload_version: event.api_version,
    p_provider_created_at: eventCreatedAt,
    p_environment_key: environmentKey,
  })
  if (claim.error) return NextResponse.json({ error: "event_store_failed" }, { status: 500 })
  if (claim.data?.claimed === false) {
    if (claim.data.reason === "processed") return NextResponse.json({ received: true, duplicate: true })
    return NextResponse.json({ error: "event_processing_busy" }, { status: 409 })
  }

  try {
    if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      await syncSubscription(admin, event.data.object, {
        eventId: event.id,
        eventCreatedAt,
        environmentKey,
      })
    }
    const processed = await admin.rpc("v56_finish_stripe_event", {
      p_event_id: event.id,
      p_succeeded: true,
      p_error_code: null,
    })
    if (processed.error) throw processed.error
    return NextResponse.json({ received: true })
  } catch {
    await admin.rpc("v56_finish_stripe_event", {
      p_event_id: event.id,
      p_succeeded: false,
      p_error_code: "processing_failed",
    })
    return NextResponse.json({ error: "processing_failed" }, { status: 500 })
  }
}

async function syncSubscription(
  admin: ReturnType<typeof getSupabaseAdmin> & {},
  subscription: Stripe.Subscription,
  event: { eventId: string; eventCreatedAt: string; environmentKey: string },
) {
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id
  const existing = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", customerId).maybeSingle()
  if (existing.error) throw existing.error
  const metadataUserId = subscription.metadata.kryvio_user_id
  if (existing.data?.user_id && metadataUserId && existing.data.user_id !== metadataUserId) throw new Error("subscription_customer_conflict")
  const userId = existing.data?.user_id || metadataUserId
  if (!userId) throw new Error("subscription_user_missing")
  if (subscription.items.data.length !== 1) throw new Error("subscription_item_ambiguous")
  const item = subscription.items.data[0]
  const priceId = item?.price.id
  const plan = planForPrice(priceId)
  if (!plan) throw new Error("subscription_price_unknown")
  if (subscription.metadata.plan && subscription.metadata.plan !== plan) throw new Error("subscription_plan_metadata_conflict")
  const periodEnd = item?.current_period_end
  const billing = subscription.metadata.billing === "monthly" || subscription.metadata.billing === "yearly" ? subscription.metadata.billing : null
  const write = await admin.rpc("v56_apply_stripe_subscription_event", {
    p_user_id: userId,
    p_plan: plan,
    p_status: subscription.status,
    p_customer_id: customerId,
    p_subscription_id: subscription.id,
    p_price_id: priceId,
    p_billing_period: billing,
    p_cancel_at_period_end: subscription.cancel_at_period_end,
    p_current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    p_event_id: event.eventId,
    p_event_created_at: event.eventCreatedAt,
    p_environment_key: event.environmentKey,
    p_verified_at: new Date().toISOString(),
  })
  if (write.error) throw write.error
}
