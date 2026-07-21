import "server-only"

import { createHash, createSign } from "node:crypto"
import type { BillingPurchaseResult } from "@kryvio/core"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { billingPlanForGoogleProduct, mapGoogleSubscriptionState } from "./googlePlayCore"

type GoogleSubscription = {
  subscriptionState?: string
  acknowledgementState?: string
  lineItems?: Array<{
    productId?: string
    expiryTime?: string
    offerDetails?: { basePlanId?: string; offerId?: string }
  }>
  externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string }
}

type VerificationInput = {
  userId: string
  productId: string
  purchaseToken: string
  providerEventId: string
}

export type GoogleVerificationResult = BillingPurchaseResult & {
  productId: string
  basePlanId: string | null
  purchaseTokenHash: string
}

let tokenCache: { value: string; expiresAt: number; clientEmail: string } | null = null

export async function verifyGooglePlayPurchase(input: VerificationInput): Promise<GoogleVerificationResult> {
  const plan = billingPlanForGoogleProduct(input.productId)
  const tokenHash = hashPurchaseToken(input.purchaseToken)
  if (!plan) return failedResult(input.productId, tokenHash, "invalid_purchase")
  const packageName = process.env.GOOGLE_PLAY_PACKAGE_NAME || "com.kryvio.app"
  const admin = getSupabaseAdmin()
  if (!admin) return failedResult(input.productId, tokenHash, "verification_failed")

  const existingOwner = await admin.from("subscriptions").select("user_id").eq("purchase_token_hash", tokenHash).maybeSingle()
  if (existingOwner.error) return failedResult(input.productId, tokenHash, "verification_failed")
  if (existingOwner.data && existingOwner.data.user_id !== input.userId) return failedResult(input.productId, tokenHash, "account_conflict")

  try {
    const accessToken = await googleAccessToken()
    const endpoint = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(packageName)}/purchases/subscriptionsv2/tokens/${encodeURIComponent(input.purchaseToken)}`
    const response = await fetch(endpoint, { headers: { authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(12_000) })
    if (!response.ok) return failedResult(input.productId, tokenHash, "verification_failed")
    const purchase = await response.json() as GoogleSubscription
    const lineItem = purchase.lineItems?.find((item) => item.productId === input.productId)
    if (!lineItem) return failedResult(input.productId, tokenHash, "invalid_purchase")

    const externalAccountId = purchase.externalAccountIdentifiers?.obfuscatedExternalAccountId
    if (externalAccountId && externalAccountId !== obfuscatedAccountId(input.userId)) return failedResult(input.productId, tokenHash, "account_conflict")

    const expiryTime = lineItem.expiryTime || null
    const mapped = mapGoogleSubscriptionState(purchase.subscriptionState || "", expiryTime)
    let acknowledged = purchase.acknowledgementState === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"
    if (mapped.entitled && !acknowledged) {
      acknowledged = await acknowledgeSubscription(accessToken, packageName, input.productId, input.purchaseToken)
      if (!acknowledged) return failedResult(input.productId, tokenHash, "verification_failed")
    }

    const subscriptionWrite = await admin.from("subscriptions").upsert({
      user_id: input.userId,
      plan,
      status: mapped.status,
      billing_provider: "google_play",
      store_product_id: input.productId,
      store_base_plan_id: lineItem.offerDetails?.basePlanId || null,
      purchase_token_hash: tokenHash,
      current_period_end: expiryTime,
      grace_period_end: mapped.status === "grace_period" ? expiryTime : null,
      verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" })
    if (subscriptionWrite.error) return failedResult(input.productId, tokenHash, "verification_failed")

    await recordBillingEvent({
      providerEventId: input.providerEventId,
      userId: input.userId,
      productId: input.productId,
      tokenHash,
      state: mapped.status,
      errorCode: null,
    })
    return {
      state: mapped.status === "pending" ? "pending" : mapped.entitled ? "active" : mapped.status === "canceled" ? "canceled" : "unavailable",
      provider: "google_play",
      plan: mapped.entitled ? plan : "free",
      status: mapped.status,
      acknowledged,
      entitlementUpdated: true,
      currentPeriodEnd: expiryTime,
      errorCode: null,
      productId: input.productId,
      basePlanId: lineItem.offerDetails?.basePlanId || null,
      purchaseTokenHash: tokenHash,
    }
  } catch {
    const result = failedResult(input.productId, tokenHash, "verification_failed")
    await recordBillingEvent({ providerEventId: input.providerEventId, userId: input.userId, productId: input.productId, tokenHash, state: "failed", errorCode: result.errorCode })
    return result
  }
}

export async function verifyGooglePubSubIdentity(request: Request) {
  const expectedAudience = process.env.GOOGLE_PLAY_RTDN_AUDIENCE
  const expectedEmail = process.env.GOOGLE_PLAY_RTDN_SERVICE_ACCOUNT_EMAIL
  const bearer = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!expectedAudience || !expectedEmail || !bearer) return false
  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(bearer)}`, { signal: AbortSignal.timeout(8_000) })
    if (!response.ok) return false
    const payload = await response.json() as { aud?: string; email?: string; email_verified?: string | boolean }
    return payload.aud === expectedAudience && payload.email === expectedEmail && (payload.email_verified === true || payload.email_verified === "true")
  } catch {
    return false
  }
}

export function hashPurchaseToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export function obfuscatedAccountId(userId: string) {
  return createHash("sha256").update(`kryvio:${userId}`).digest("hex")
}

async function googleAccessToken() {
  const credentials = serviceAccountCredentials()
  if (tokenCache && tokenCache.clientEmail === credentials.clientEmail && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.value
  const now = Math.floor(Date.now() / 1000)
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  const payload = base64Url(JSON.stringify({
    iss: credentials.clientEmail,
    scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }))
  const signer = createSign("RSA-SHA256")
  signer.update(`${header}.${payload}`)
  signer.end()
  const assertion = `${header}.${payload}.${signer.sign(credentials.privateKey).toString("base64url")}`
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error("google_auth_failed")
  const result = await response.json() as { access_token?: string; expires_in?: number }
  if (!result.access_token) throw new Error("google_auth_failed")
  tokenCache = { value: result.access_token, expiresAt: Date.now() + Math.max(60, Number(result.expires_in || 3600)) * 1000, clientEmail: credentials.clientEmail }
  return result.access_token
}

function serviceAccountCredentials() {
  const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON || decodeBase64(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_BASE64)
  if (!raw) throw new Error("google_billing_not_configured")
  const parsed = JSON.parse(raw) as { client_email?: string; private_key?: string }
  if (!parsed.client_email || !parsed.private_key) throw new Error("google_billing_not_configured")
  return { clientEmail: parsed.client_email, privateKey: parsed.private_key.replace(/\\n/g, "\n") }
}

async function acknowledgeSubscription(accessToken: string, packageName: string, productId: string, purchaseToken: string) {
  const endpoint = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(packageName)}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    body: "{}",
    signal: AbortSignal.timeout(10_000),
  })
  return response.ok
}

async function recordBillingEvent(input: { providerEventId: string; userId: string | null; productId: string | null; tokenHash: string | null; state: string; errorCode: string | null }) {
  const admin = getSupabaseAdmin()
  if (!admin) return
  await admin.from("billing_purchase_events").upsert({
    provider: "google_play",
    provider_event_id: input.providerEventId,
    user_id: input.userId,
    product_id: input.productId,
    purchase_token_hash: input.tokenHash,
    state: input.state,
    error_code: input.errorCode,
    processed_at: new Date().toISOString(),
  }, { onConflict: "provider,provider_event_id" })
}

function failedResult(productId: string, tokenHash: string, errorCode: NonNullable<BillingPurchaseResult["errorCode"]>): GoogleVerificationResult {
  return {
    state: "failed",
    provider: "google_play",
    plan: "free",
    status: "inactive",
    acknowledged: false,
    entitlementUpdated: false,
    currentPeriodEnd: null,
    errorCode,
    productId,
    basePlanId: null,
    purchaseTokenHash: tokenHash,
  }
}

function base64Url(value: string) {
  return Buffer.from(value).toString("base64url")
}

function decodeBase64(value: string | undefined) {
  if (!value) return ""
  try { return Buffer.from(value, "base64").toString("utf8") } catch { return "" }
}
