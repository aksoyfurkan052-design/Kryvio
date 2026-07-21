import { z } from "zod"
import { deniedAccess, normalizeBetaAccess, type BetaAccess } from "@kryvio/core"

export const BETA_RELEASE_VERSION = "v35"
export const BETA_TESTER_LIMIT = 5

export const betaFeedbackSchema = z.object({
  category: z.enum(["bug", "idea", "confusing", "praise"]),
  message: z.string().trim().min(3).max(2000),
  platform: z.enum(["web", "android", "ios"]),
  appVersion: z.string().trim().min(1).max(40),
  route: z.string().trim().min(1).max(120).regex(/^\/[a-z0-9_/?=&.-]*$/i),
  locale: z.enum(["de", "en", "tr"]),
}).strict()

export type BetaFeedbackInput = z.infer<typeof betaFeedbackSchema>

export function betaPaymentsEnabled(input: { betaMode?: string; vercelEnv?: string; stripeTestMode?: string }) {
  const closed = input.betaMode !== "open"
  if (!closed) return true
  return input.vercelEnv !== "production" && input.stripeTestMode === "enabled"
}

export function paymentsEnabledForCurrentEnvironment(provider: "stripe" | "google_play" = "stripe") {
  return betaPaymentsEnabled({
    betaMode: process.env.NEXT_PUBLIC_KRYVIO_BETA_MODE,
    vercelEnv: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    stripeTestMode: provider === "google_play" ? process.env.KRYVIO_GOOGLE_BILLING_TEST_MODE : process.env.KRYVIO_STRIPE_TEST_MODE,
  })
}

export function isClosedBeta() {
  return process.env.NEXT_PUBLIC_KRYVIO_BETA_MODE !== "open"
}

export function betaAccessFromRpc(data: unknown): BetaAccess {
  const row = Array.isArray(data) ? data[0] : data
  return row && typeof row === "object" ? normalizeBetaAccess(row as Record<string, unknown>) : deniedAccess()
}
