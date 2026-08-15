"use client"

import { FormEvent, useEffect, useState } from "react"
import { ArrowRight, Loader2, LockKeyhole } from "lucide-react"
import { AuthFrame } from "@/components/auth/AuthFrame"
import { AuthNotice } from "@/components/auth/AuthNotice"
import { PasswordField } from "@/components/auth/PasswordField"
import { useAuthLocale } from "@/components/auth/useAuthLocale"
import { Button } from "@/components/ui/Button"
import { getSupabaseClient } from "@/lib/supabaseClient"
import { authCopy } from "@/lib/authCopy"
import { authErrorMessage, mapAuthError } from "@/lib/auth"
import { captureProductEvent } from "@/lib/analytics"
import { isEmailAuthEnabled } from "@/lib/authConfiguration"

const strongPasswordPattern = "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{12,}"

type SessionState = "loading" | "ready" | "missing"

export default function UpdatePasswordPage() {
  const { locale, updateLocale } = useAuthLocale()
  const c = authCopy(locale)
  const [sessionState, setSessionState] = useState<SessionState>("loading")
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")
  const emailAuthEnabled = isEmailAuthEnabled(process.env.NEXT_PUBLIC_KRYVIO_AUTH_MODE)

  useEffect(() => {
    if (!emailAuthEnabled) return
    const supabase = getSupabaseClient()
    if (!supabase) {
      setSessionState("missing")
      return
    }
    void supabase.auth.getSession()
      .then(({ data }) => setSessionState(data.session ? "ready" : "missing"))
      .catch(() => setSessionState("missing"))
  }, [emailAuthEnabled])

  if (!emailAuthEnabled) {
    return (
      <AuthFrame locale={locale} onLocaleChange={updateLocale} title={c.emailAuthUnavailableTitle} body={c.emailAuthUnavailableBody}>
        <Button href="/login" className="w-full">{c.backToLogin}</Button>
      </AuthFrame>
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    const form = new FormData(event.currentTarget)
    const password = String(form.get("password") || "")
    const confirmation = String(form.get("confirmation") || "")
    if (password !== confirmation) {
      setError(c.passwordMismatch)
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) {
      setError(authErrorMessage(locale, "configuration"))
      return
    }

    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      captureProductEvent("password_updated", { locale })
      setDone(true)
    } catch (value) {
      setError(authErrorMessage(locale, mapAuthError(value)))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthFrame locale={locale} onLocaleChange={updateLocale} title={c.updateTitle} body={c.updateBody}>
      {sessionState === "loading" && <AuthNotice tone="info"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />{c.loading}</AuthNotice>}
      {sessionState === "missing" && <div className="grid gap-3"><AuthNotice tone="error">{authErrorMessage(locale, "missing_session")}</AuthNotice><Button href="/auth/recovery" className="w-full">{c.openRecovery}</Button></div>}
      {sessionState === "ready" && !done && (
        <form onSubmit={submit} className="grid gap-4">
          <PasswordField id="new-password" name="password" label={c.newPassword} hint={c.passwordHint} showLabel={c.showPassword} hideLabel={c.hidePassword} autoComplete="new-password" minLength={12} pattern={strongPasswordPattern} />
          <PasswordField id="confirm-password" name="confirmation" label={c.confirmPassword} showLabel={c.showPassword} hideLabel={c.hidePassword} autoComplete="new-password" minLength={12} pattern={strongPasswordPattern} />
          {error && <AuthNotice tone="error">{error}</AuthNotice>}
          <Button disabled={loading} className="w-full">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}{c.updateAction}</Button>
        </form>
      )}
      {done && <div className="grid gap-3"><AuthNotice tone="success">{c.passwordUpdated}</AuthNotice><Button href="/dashboard" className="w-full">{c.openKryvio}<ArrowRight className="h-4 w-4" /></Button></div>}
    </AuthFrame>
  )
}
