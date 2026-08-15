"use client"

import { FormEvent, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Loader2, Mail } from "lucide-react"
import { AuthFrame } from "@/components/auth/AuthFrame"
import { AuthNotice } from "@/components/auth/AuthNotice"
import { TurnstileWidget } from "@/components/auth/TurnstileWidget"
import { useAuthLocale } from "@/components/auth/useAuthLocale"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { getSupabaseClient } from "@/lib/supabaseClient"
import { authCopy } from "@/lib/authCopy"
import { authErrorMessage, buildAuthUrl, mapAuthError } from "@/lib/auth"
import { captureProductEvent } from "@/lib/analytics"
import { isEmailAuthEnabled } from "@/lib/authConfiguration"

export default function RecoveryPage() {
  const { locale, updateLocale } = useAuthLocale()
  const c = authCopy(locale)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState("")
  const [captchaToken, setCaptchaToken] = useState("")
  const [captchaVersion, setCaptchaVersion] = useState(0)
  const turnstileEnabled = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
  const emailAuthEnabled = isEmailAuthEnabled(process.env.NEXT_PUBLIC_KRYVIO_AUTH_MODE)

  if (!emailAuthEnabled) {
    return (
      <AuthFrame locale={locale} onLocaleChange={updateLocale} title={c.emailAuthUnavailableTitle} body={c.emailAuthUnavailableBody}>
        <Button href="/login" className="w-full"><ArrowLeft className="h-4 w-4" />{c.backToLogin}</Button>
      </AuthFrame>
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    const email = String(new FormData(event.currentTarget).get("email") || "").trim()
    if (turnstileEnabled && !captchaToken) {
      setError(locale === "de" ? "Bitte schließe die Sicherheitsprüfung ab." : locale === "tr" ? "Lütfen güvenlik kontrolünü tamamla." : "Complete the security check.")
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) {
      setError(authErrorMessage(locale, "configuration"))
      return
    }

    setLoading(true)
    try {
      const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: buildAuthUrl("/auth/confirm", "/dashboard"),
        captchaToken: captchaToken || undefined,
      })
      if (recoveryError) throw recoveryError
      captureProductEvent("recovery_requested", { locale })
      setSent(true)
    } catch (value) {
      setError(authErrorMessage(locale, mapAuthError(value)))
    } finally {
      setLoading(false)
      setCaptchaToken("")
      setCaptchaVersion((current) => current + 1)
    }
  }

  return (
    <AuthFrame locale={locale} onLocaleChange={updateLocale} title={sent ? c.recoverySentTitle : c.recoveryTitle} body={sent ? c.recoverySentBody : c.recoveryBody}>
      {sent ? (
        <div className="grid gap-3">
          <AuthNotice tone="success">{c.recoverySentBody}</AuthNotice>
          <Button href="/login" className="w-full"><ArrowLeft className="h-4 w-4" />{c.backToLogin}</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <label htmlFor="recovery-email" className="grid gap-2 text-sm font-semibold text-white/68">
            <span>{c.email}</span>
            <Input id="recovery-email" name="email" type="email" inputMode="email" autoComplete="email" required autoFocus />
          </label>
          <TurnstileWidget key={captchaVersion} action="recovery" onToken={setCaptchaToken} />
          {error && <AuthNotice tone="error">{error}</AuthNotice>}
          <Button disabled={loading} className="w-full">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}{c.recoveryAction}</Button>
          <Link href="/login" className="text-center text-sm font-semibold text-white/48 hover:text-white">{c.backToLogin}</Link>
        </form>
      )}
    </AuthFrame>
  )
}
