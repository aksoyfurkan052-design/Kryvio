import "server-only"

import Stripe from "stripe"
import type { PlanTier } from "@/lib/types"
import { planForConfiguredStripePrice } from "@/lib/billing/stripeCore"
export { getSupabaseAdmin } from "@/lib/supabaseAdmin"

let stripeClient: Stripe | null = null

export function getStripe() {
  const secret = process.env.STRIPE_SECRET_KEY
  if (!secret) return null
  if (!stripeClient) stripeClient = new Stripe(secret, { appInfo: { name: "Kryvio", version: "29.0.0" } })
  return stripeClient
}

export function stripePriceId(plan: PlanTier, billing: "monthly" | "yearly") {
  if (plan === "pro") return billing === "yearly" ? process.env.STRIPE_PRICE_PRO_YEARLY : process.env.STRIPE_PRICE_PRO_MONTHLY || process.env.STRIPE_PRICE_PRO
  if (plan === "ultra") return billing === "yearly" ? process.env.STRIPE_PRICE_ULTRA_YEARLY : process.env.STRIPE_PRICE_ULTRA_MONTHLY || process.env.STRIPE_PRICE_ULTRA
  return undefined
}

export function planForPrice(priceId: string | null | undefined): Exclude<PlanTier, "free"> | null {
  return planForConfiguredStripePrice(priceId, {
    pro: [process.env.STRIPE_PRICE_PRO, process.env.STRIPE_PRICE_PRO_MONTHLY, process.env.STRIPE_PRICE_PRO_YEARLY],
    ultra: [process.env.STRIPE_PRICE_ULTRA, process.env.STRIPE_PRICE_ULTRA_MONTHLY, process.env.STRIPE_PRICE_ULTRA_YEARLY],
  })
}

export function publicSiteUrl(request: Request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL
  return (configured || new URL(request.url).origin).replace(/\/$/, "")
}
