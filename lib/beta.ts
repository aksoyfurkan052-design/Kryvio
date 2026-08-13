import { z } from "zod"
import { deniedAccess, normalizeBetaAccess, publicAccess, type BetaAccess } from "@kryvio/core"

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

export function releaseAllowsPublicAccess(releaseMode?: string) {
  return releaseMode === "public_beta" || releaseMode === "paid"
}

export function accessForMissingInvite(releaseMode?: string) {
  return releaseAllowsPublicAccess(releaseMode) ? publicAccess() : deniedAccess()
}

export function betaPaymentsEnabled(input: {
  releaseMode?: string
  vercelEnv?: string
  nodeEnv?: string
  testMode?: string
  productionMode?: string
}) {
  const environment = String(input.vercelEnv || input.nodeEnv || "development").trim().toLowerCase()
  if (environment === "production") {
    return input.releaseMode === "paid" && input.productionMode === "enabled"
  }
  return input.testMode === "enabled"
}

export function paymentsEnabledForCurrentEnvironment(provider: "stripe" | "google_play" = "stripe") {
  if (provider === "google_play") {
    const closed = process.env.NEXT_PUBLIC_KRYVIO_BETA_MODE !== "open"
    return !closed || ((process.env.VERCEL_ENV ?? process.env.NODE_ENV) !== "production" && process.env.KRYVIO_GOOGLE_BILLING_TEST_MODE === "enabled")
  }

  return betaPaymentsEnabled({
    releaseMode: process.env.KRYVIO_RELEASE_MODE,
    vercelEnv: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    nodeEnv: process.env.NODE_ENV,
    testMode: process.env.KRYVIO_STRIPE_TEST_MODE,
    productionMode: process.env.KRYVIO_STRIPE_PRODUCTION_ENABLED,
  })
}

export function isClosedBeta() {
  return process.env.NEXT_PUBLIC_KRYVIO_BETA_MODE !== "open"
}

export function betaAccessFromRpc(data: unknown): BetaAccess {
  const row = Array.isArray(data) ? data[0] : data
  return row && typeof row === "object" ? normalizeBetaAccess(row as Record<string, unknown>) : deniedAccess()
}
