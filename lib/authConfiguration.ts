export type PublicAuthMode = "email_and_google" | "google_only"

const publicAuthModes = new Set<PublicAuthMode>(["email_and_google", "google_only"])

export function resolvePublicAuthMode(value?: string): PublicAuthMode {
  const normalized = String(value || "").trim().toLowerCase()
  if (!normalized) return "email_and_google"
  if (publicAuthModes.has(normalized as PublicAuthMode)) return normalized as PublicAuthMode
  throw new Error("public_auth_mode_invalid")
}

export function isEmailAuthEnabled(value?: string) {
  return resolvePublicAuthMode(value) === "email_and_google"
}
