import type { Locale } from "@/lib/types"

export type AuthMode = "login" | "register"

export type AuthFlowState =
  | "idle"
  | "submitting"
  | "pending_confirmation"
  | "success"
  | "error"

export type AuthErrorCode =
  | "invalid_credentials"
  | "email_not_confirmed"
  | "email_in_use"
  | "weak_password"
  | "rate_limited"
  | "expired_link"
  | "oauth_cancelled"
  | "network"
  | "missing_code"
  | "missing_session"
  | "configuration"
  | "unknown"

export type PostAuthDestination =
  | "/auth/update-password"
  | "/onboarding"
  | "/dashboard"
  | string

export type PostAuthContext = {
  flow?: "default" | "recovery"
  next?: string | null
  profileExists: boolean
  onboardingDone: boolean
}

const safeAppRoutes = new Set([
  "/dashboard",
  "/nutrition",
  "/workouts",
  "/ai",
  "/barcode",
  "/connect",
  "/community",
  "/profile",
  "/premium",
  "/settings",
  "/developer",
  "/launch",
])

export function sanitizeNextPath(value?: string | null): string | null {
  if (!value || value.length > 600) return null
  const candidate = value.trim()
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) return null

  try {
    const parsed = new URL(candidate, "https://kryvio.local")
    if (parsed.origin !== "https://kryvio.local" || !safeAppRoutes.has(parsed.pathname)) return null
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return null
  }
}

export function resolvePostAuthDestination(context: PostAuthContext): PostAuthDestination {
  if (context.flow === "recovery") return "/auth/update-password"
  if (!context.profileExists || !context.onboardingDone) return "/onboarding"
  return sanitizeNextPath(context.next) || "/dashboard"
}

export function mapAuthError(error: unknown): AuthErrorCode {
  if (!error) return "unknown"
  const source = error as { code?: string; message?: string; status?: number }
  const code = String(source.code || "").toLowerCase()
  const message = String(source.message || error).toLowerCase()
  const status = Number(source.status || 0)

  if (status === 429 || code.includes("rate_limit") || message.includes("rate limit") || message.includes("too many")) return "rate_limited"
  if (code === "operation_timeout") return "network"
  if (code.includes("email_not_confirmed") || message.includes("email not confirmed")) return "email_not_confirmed"
  if (code.includes("invalid_credentials") || message.includes("invalid login credentials")) return "invalid_credentials"
  if (code.includes("user_already_exists") || message.includes("already registered") || message.includes("already exists")) return "email_in_use"
  if (code.includes("weak_password") || message.includes("password should") || message.includes("password is too weak")) return "weak_password"
  if (code.includes("otp_expired") || code.includes("flow_state_expired") || message.includes("expired") || message.includes("invalid token")) return "expired_link"
  if (code.includes("access_denied") || message.includes("cancelled") || message.includes("canceled") || message.includes("denied")) return "oauth_cancelled"
  if (message.includes("fetch") || message.includes("network") || message.includes("timeout") || message.includes("offline")) return "network"
  if (code === "missing_code") return "missing_code"
  if (code === "missing_session") return "missing_session"
  if (code === "configuration") return "configuration"
  return "unknown"
}

const authErrors: Record<Locale, Record<AuthErrorCode, string>> = {
  de: {
    invalid_credentials: "E-Mail oder Passwort stimmen nicht. Prüfe die Eingabe und versuche es erneut.",
    email_not_confirmed: "Bestätige zuerst deine E-Mail. Du kannst die Nachricht erneut senden lassen.",
    email_in_use: "Für diese E-Mail besteht bereits ein Konto. Melde dich an oder setze dein Passwort zurück.",
    weak_password: "Wähle ein Passwort mit mindestens 8 Zeichen.",
    rate_limited: "Zu viele Versuche. Warte kurz und versuche es dann erneut.",
    expired_link: "Dieser Link ist abgelaufen oder wurde bereits verwendet. Fordere einen neuen an.",
    oauth_cancelled: "Google-Anmeldung wurde abgebrochen. Du kannst es erneut versuchen.",
    network: "Kryvio konnte den Auth-Dienst nicht erreichen. Prüfe deine Verbindung und versuche es erneut.",
    missing_code: "Der Anmeldecode fehlt. Starte die Anmeldung erneut.",
    missing_session: "Keine aktive Sitzung gefunden. Melde dich erneut an.",
    configuration: "Die Anmeldung ist noch nicht vollständig eingerichtet.",
    unknown: "Die Anmeldung konnte nicht abgeschlossen werden. Versuche es erneut.",
  },
  en: {
    invalid_credentials: "The email or password is incorrect. Check your details and try again.",
    email_not_confirmed: "Confirm your email first. You can request a new message.",
    email_in_use: "An account already exists for this email. Sign in or reset your password.",
    weak_password: "Choose a password with at least 8 characters.",
    rate_limited: "Too many attempts. Wait a moment, then try again.",
    expired_link: "This link expired or was already used. Request a new one.",
    oauth_cancelled: "Google sign-in was cancelled. You can try again.",
    network: "Kryvio could not reach the auth service. Check your connection and try again.",
    missing_code: "The sign-in code is missing. Start the sign-in flow again.",
    missing_session: "No active session was found. Sign in again.",
    configuration: "Authentication is not fully configured yet.",
    unknown: "Authentication could not be completed. Try again.",
  },
  tr: {
    invalid_credentials: "E-posta veya şifre yanlış. Bilgilerini kontrol edip tekrar dene.",
    email_not_confirmed: "Önce e-postanı doğrula. Yeni bir mesaj isteyebilirsin.",
    email_in_use: "Bu e-posta için zaten bir hesap var. Giriş yap veya şifreni sıfırla.",
    weak_password: "En az 8 karakterli bir şifre seç.",
    rate_limited: "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.",
    expired_link: "Bu bağlantının süresi doldu veya daha önce kullanıldı. Yenisini iste.",
    oauth_cancelled: "Google ile giriş iptal edildi. Tekrar deneyebilirsin.",
    network: "Kryvio kimlik doğrulama hizmetine ulaşamadı. Bağlantını kontrol edip tekrar dene.",
    missing_code: "Giriş kodu eksik. Giriş işlemini yeniden başlat.",
    missing_session: "Aktif oturum bulunamadı. Tekrar giriş yap.",
    configuration: "Kimlik doğrulama henüz tamamen yapılandırılmadı.",
    unknown: "Kimlik doğrulama tamamlanamadı. Tekrar dene.",
  },
}

export function authErrorMessage(locale: Locale, code: AuthErrorCode) {
  return authErrors[locale][code]
}

export function buildAuthUrl(path: string, next?: string | null) {
  const safeNext = sanitizeNextPath(next)
  if (typeof window === "undefined") return path
  const url = new URL(path, window.location.origin)
  if (safeNext) url.searchParams.set("next", safeNext)
  return url.toString()
}
