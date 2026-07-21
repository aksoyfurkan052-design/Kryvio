import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { getStripe, getSupabaseAdmin, planForPrice } from "@/lib/stripeServer"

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

  const { error: eventError } = await admin.from("stripe_events").insert({ id: event.id, event_type: event.type, livemode: event.livemode, payload_version: event.api_version })
  if (eventError?.code === "23505") return NextResponse.json({ received: true, duplicate: true })
  if (eventError) return NextResponse.json({ error: "event_store_failed" }, { status: 500 })

  try {
    if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      await syncSubscription(admin, event.data.object)
    }
    await admin.from("stripe_events").update({ processed_at: new Date().toISOString() }).eq("id", event.id)
    return NextResponse.json({ received: true })
  } catch {
    await admin.from("stripe_events").update({ failed_at: new Date().toISOString() }).eq("id", event.id)
    return NextResponse.json({ error: "processing_failed" }, { status: 500 })
  }
}

async function syncSubscription(admin: ReturnType<typeof getSupabaseAdmin> & {}, subscription: Stripe.Subscription) {
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id
  let userId = subscription.metadata.kryvio_user_id
  if (!userId) {
    const { data } = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", customerId).maybeSingle()
    userId = data?.user_id
  }
  if (!userId) throw new Error("subscription_user_missing")
  const priceId = subscription.items.data[0]?.price.id
  const plan = subscription.metadata.plan === "pro" || subscription.metadata.plan === "ultra" ? subscription.metadata.plan : planForPrice(priceId)
  const periodEnd = subscription.items.data[0]?.current_period_end
  await admin.from("subscriptions").upsert({
    user_id: userId,
    plan,
    status: subscription.status,
    stripe_customer_id: customerId,
    stripe_subscription_id: subscription.id,
    stripe_price_id: priceId,
    billing_provider: "stripe",
    store_product_id: priceId,
    store_base_plan_id: subscription.metadata.billing || null,
    purchase_token_hash: null,
    cancel_at_period_end: subscription.cancel_at_period_end,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    verified_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" })
}
