export const ANALYTICS_CONSENT_KEY = "kryvio-analytics-consent-v28"
export const ANALYTICS_CONSENT_EVENT = "kryvio:analytics-consent"

export type AnalyticsConsent = "accepted" | "declined" | "unknown"
type ConsentStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">

export function readAnalyticsConsent(storage?: ConsentStorage | null): AnalyticsConsent {
  const source = storage ?? (typeof window !== "undefined" ? window.localStorage : null)
  const saved = source?.getItem(ANALYTICS_CONSENT_KEY)
  return saved === "accepted" || saved === "declined" ? saved : "unknown"
}

export function writeAnalyticsConsent(consent: Exclude<AnalyticsConsent, "unknown">, storage?: ConsentStorage | null) {
  const source = storage ?? (typeof window !== "undefined" ? window.localStorage : null)
  source?.setItem(ANALYTICS_CONSENT_KEY, consent)
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_EVENT, { detail: consent }))
}

export function analyticsConsentGranted(storage?: ConsentStorage | null) {
  return readAnalyticsConsent(storage) === "accepted"
}

export function clearAnalyticsConsent(storage?: ConsentStorage | null) {
  const source = storage ?? (typeof window !== "undefined" ? window.localStorage : null)
  source?.removeItem(ANALYTICS_CONSENT_KEY)
}
