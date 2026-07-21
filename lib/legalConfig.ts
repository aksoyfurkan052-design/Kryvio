import "server-only"

import type { LegalProviderDetails } from "@kryvio/core"

export type LegalReleaseMode = NonNullable<LegalProviderDetails["releaseMode"]>

export type PublicLegalConfig = LegalProviderDetails & {
  operatorName: string
  businessName: string
  legalForm: string
  addressLine1: string
  postalCode: string
  city: string
  country: string
  publicEmail: string
  supportEmail: string
  privacyEmail: string
  securityEmail: string
  billingEmail: string
  phone: string
  companyNumber: string
  registerCourt: string
  vatId: string
  tradeAuthority: string
  chamberMembership: string
  businessPurpose: string
  representative: string
  mediaOwner: string
  editorialPurpose: string
  releaseMode: LegalReleaseMode
  configured: boolean
  ready: boolean
  releaseReady: boolean
  missingRequiredFields: string[]
}

const publicReleaseFields = [
  ["KRYVIO_LEGAL_OPERATOR_NAME", "operatorName"],
  ["KRYVIO_LEGAL_ADDRESS_LINE1", "addressLine1"],
  ["KRYVIO_LEGAL_POSTAL_CODE", "postalCode"],
  ["KRYVIO_LEGAL_CITY", "city"],
  ["KRYVIO_LEGAL_COUNTRY", "country"],
  ["KRYVIO_LEGAL_PUBLIC_EMAIL", "publicEmail"],
] as const

type Environment = Readonly<Record<string, string | undefined>>

export function getPublicLegalConfig(env: Environment = process.env): PublicLegalConfig {
  const operatorName = first(env, "KRYVIO_LEGAL_OPERATOR_NAME", "KRYVIO_LEGAL_NAME")
  const businessName = value(env, "KRYVIO_LEGAL_BUSINESS_NAME")
  const legalForm = value(env, "KRYVIO_LEGAL_FORM")
  const addressLine1 = first(env, "KRYVIO_LEGAL_ADDRESS_LINE1", "KRYVIO_LEGAL_ADDRESS")
  const postalCode = value(env, "KRYVIO_LEGAL_POSTAL_CODE")
  const city = value(env, "KRYVIO_LEGAL_CITY")
  const country = value(env, "KRYVIO_LEGAL_COUNTRY")
  const supportEmail = value(env, "KRYVIO_SUPPORT_EMAIL") || "support@kryvio.app"
  const configuredPublicEmail = value(env, "KRYVIO_LEGAL_PUBLIC_EMAIL")
  const publicEmail = configuredPublicEmail || supportEmail
  const privacyEmail = value(env, "KRYVIO_PRIVACY_EMAIL") || "privacy@kryvio.app"
  const securityEmail = value(env, "KRYVIO_SECURITY_EMAIL") || "security@kryvio.app"
  const billingEmail = value(env, "KRYVIO_BILLING_EMAIL") || "billing@kryvio.app"
  const releaseMode = legalReleaseMode(value(env, "KRYVIO_RELEASE_MODE"))
  const missingRequiredFields = publicReleaseFields
    .filter(([, field]) => !({ operatorName, addressLine1, postalCode, city, country, publicEmail: configuredPublicEmail }[field]))
    .map(([environmentName]) => environmentName)
  const configured = missingRequiredFields.length === 0
  const releaseReady = releaseMode === "closed_beta" || configured

  return {
    operatorName,
    businessName,
    name: operatorName,
    legalForm,
    addressLine1,
    address: addressLine1,
    postalCode,
    city,
    country,
    publicEmail,
    supportEmail,
    privacyEmail,
    securityEmail,
    billingEmail,
    phone: value(env, "KRYVIO_LEGAL_PHONE"),
    companyNumber: value(env, "KRYVIO_LEGAL_COMPANY_NUMBER"),
    registerCourt: value(env, "KRYVIO_LEGAL_REGISTER_COURT"),
    vatId: value(env, "KRYVIO_LEGAL_VAT_ID"),
    tradeAuthority: value(env, "KRYVIO_LEGAL_TRADE_AUTHORITY"),
    chamberMembership: value(env, "KRYVIO_LEGAL_CHAMBER_MEMBERSHIP"),
    businessPurpose: value(env, "KRYVIO_LEGAL_BUSINESS_PURPOSE"),
    representative: value(env, "KRYVIO_LEGAL_REPRESENTATIVE"),
    mediaOwner: value(env, "KRYVIO_LEGAL_MEDIA_OWNER"),
    editorialPurpose: value(env, "KRYVIO_LEGAL_EDITORIAL_PURPOSE"),
    releaseMode,
    configured,
    ready: configured,
    releaseReady,
    missingRequiredFields,
  }
}

export function assertLegalReleaseReady(config: PublicLegalConfig = getPublicLegalConfig()) {
  if (config.releaseReady) return
  throw new Error(`legal_configuration_incomplete:${config.missingRequiredFields.join(",")}`)
}

export function getActiveLegalProcessors(env: Environment = process.env) {
  const processors = new Set<string>(["Supabase", "Vercel Hosting", "Open Food Facts"])
  if (value(env, "AI_GATEWAY_API_KEY") || value(env, "VERCEL_AI_GATEWAY_API_KEY") || value(env, "AI_GATEWAY_COACH_MODEL") || value(env, "AI_GATEWAY_FOOD_MODEL")) processors.add("Vercel AI Gateway")
  if (value(env, "NEXT_PUBLIC_POSTHOG_KEY")) processors.add("PostHog")
  if (value(env, "NEXT_PUBLIC_VERCEL_ANALYTICS_ENABLED") === "true") processors.add("Vercel Web Analytics")
  if (value(env, "STRIPE_SECRET_KEY")) processors.add("Stripe")
  if (value(env, "USDA_FDC_API_KEY")) processors.add("USDA FoodData Central")
  if (value(env, "GOOGLE_PLAY_SERVICE_ACCOUNT_JSON") || value(env, "GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL")) processors.add("Google Play")
  return Array.from(processors)
}

function legalReleaseMode(input: string): LegalReleaseMode {
  if (input === "public_beta" || input === "paid") return input
  return "closed_beta"
}

function first(env: Environment, ...names: string[]) {
  for (const name of names) {
    const candidate = value(env, name)
    if (candidate) return candidate
  }
  return ""
}

function value(env: Environment, name: string) {
  return String(env[name] || "").trim()
}
