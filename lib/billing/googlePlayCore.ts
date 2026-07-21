import type { BillingPurchaseResult } from "@kryvio/core"
import type { PlanTier } from "@/lib/types"

export const GOOGLE_PLAY_PRODUCTS = ["kryvio_pro", "kryvio_ultra"] as const
export type GooglePlayProductId = (typeof GOOGLE_PLAY_PRODUCTS)[number]

export function billingPlanForGoogleProduct(productId: string): Exclude<PlanTier, "free"> | null {
  if (productId === "kryvio_pro") return "pro"
  if (productId === "kryvio_ultra") return "ultra"
  return null
}

export function mapGoogleSubscriptionState(state: string, expiryTime?: string | null, now = new Date()): { status: BillingPurchaseResult["status"]; entitled: boolean } {
  if (state === "SUBSCRIPTION_STATE_ACTIVE") return { status: "active", entitled: true }
  if (state === "SUBSCRIPTION_STATE_IN_GRACE_PERIOD") return { status: "grace_period", entitled: true }
  if (state === "SUBSCRIPTION_STATE_PENDING") return { status: "pending", entitled: false }
  if (state === "SUBSCRIPTION_STATE_ON_HOLD" || state === "SUBSCRIPTION_STATE_PAUSED") return { status: "on_hold", entitled: false }
  if (state === "SUBSCRIPTION_STATE_CANCELED") return { status: "canceled", entitled: Boolean(expiryTime && Date.parse(expiryTime) > now.getTime()) }
  if (state === "SUBSCRIPTION_STATE_EXPIRED") return { status: "expired", entitled: false }
  return { status: "inactive", entitled: false }
}
