import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { hashPurchaseToken, verifyGooglePlayPurchase, verifyGooglePubSubIdentity } from "@/lib/billing/googlePlay"

const envelopeSchema = z.object({
  message: z.object({ data: z.string().min(1), messageId: z.string().min(1).max(256) }),
  subscription: z.string().optional(),
}).strict()

const notificationSchema = z.object({
  packageName: z.string(),
  eventTimeMillis: z.string().optional(),
  subscriptionNotification: z.object({
    notificationType: z.number().int(),
    purchaseToken: z.string().min(16).max(4096),
    subscriptionId: z.enum(["kryvio_pro", "kryvio_ultra"]),
  }),
}).passthrough()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 32_000 })
  if (!guard.ok) return Response.json({ error: guard.error }, { status: guard.status })
  if (!(await verifyGooglePubSubIdentity(request))) return Response.json({ error: "unauthorized" }, { status: 401 })
  const envelope = envelopeSchema.safeParse(await request.json().catch(() => null))
  if (!envelope.success) return Response.json({ error: "invalid_notification" }, { status: 400 })
  let decoded: unknown
  try { decoded = JSON.parse(Buffer.from(envelope.data.message.data, "base64").toString("utf8")) } catch { return Response.json({ error: "invalid_notification" }, { status: 400 }) }
  const notification = notificationSchema.safeParse(decoded)
  const expectedPackage = process.env.GOOGLE_PLAY_PACKAGE_NAME || "com.kryvio.app"
  if (!notification.success || notification.data.packageName !== expectedPackage) return Response.json({ error: "invalid_notification" }, { status: 400 })

  const admin = getSupabaseAdmin()
  if (!admin) return Response.json({ error: "service_unavailable" }, { status: 503 })
  const purchase = notification.data.subscriptionNotification
  const tokenHash = hashPurchaseToken(purchase.purchaseToken)
  const subscription = await admin.from("subscriptions").select("user_id").eq("purchase_token_hash", tokenHash).maybeSingle()
  if (subscription.error) return Response.json({ error: "service_unavailable" }, { status: 503 })
  if (!subscription.data?.user_id) {
    await admin.from("billing_purchase_events").upsert({
      provider: "google_play",
      provider_event_id: `rtdn:${envelope.data.message.messageId}`,
      user_id: null,
      product_id: purchase.subscriptionId,
      purchase_token_hash: tokenHash,
      state: "unmatched",
      occurred_at: notification.data.eventTimeMillis ? new Date(Number(notification.data.eventTimeMillis)).toISOString() : null,
      processed_at: new Date().toISOString(),
    }, { onConflict: "provider,provider_event_id" })
    return Response.json({ accepted: true })
  }
  const result = await verifyGooglePlayPurchase({
    userId: String(subscription.data.user_id),
    productId: purchase.subscriptionId,
    purchaseToken: purchase.purchaseToken,
    providerEventId: `rtdn:${envelope.data.message.messageId}`,
  })
  return Response.json({ accepted: !result.errorCode }, { status: result.errorCode ? 503 : 200 })
}
