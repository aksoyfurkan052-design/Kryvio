"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2, RotateCcw } from "lucide-react"
import { AuthFrame } from "@/components/auth/AuthFrame"
import { AuthNotice } from "@/components/auth/AuthNotice"
import { useAuthLocale } from "@/components/auth/useAuthLocale"
import { Button } from "@/components/ui/Button"
import { getSupabaseClient } from "@/lib/supabaseClient"
import { authCopy } from "@/lib/authCopy"
import { authErrorMessage, mapAuthError, sanitizeNextPath, type AuthErrorCode } from "@/lib/auth"
import { postAuthDestination, runAuthSessionOperation } from "@/lib/authClient"
import { captureProductEvent } from "@/lib/analytics"
import { readStoredLocale } from "@/lib/localePreference"

export default function AuthCallbackPage() {
  const { locale, updateLocale } = useAuthLocale()
  const c = authCopy(locale)
  const started = useRef(false)
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null)

  useEffect(() => {
    if (started.current) return
    started.current = true
    let alive = true

    void (async () => {
      try {
        const supabase = getSupabaseClient()
        if (!supabase) throw { code: "configuration" }
        const params = new URLSearchParams(window.location.search)
        const providerError = params.get("error_code") || params.get("error")
        if (providerError) throw { code: providerError, message: params.get("error_description") || providerError }
        const code = params.get("code")
        if (!code) throw { code: "missing_code" }

        await runAuthSessionOperation(supabase, () => supabase.auth.exchangeCodeForSession(code))

        const next = sanitizeNextPath(params.get("next"))
        const destination = await postAuthDestination(supabase, { next })
        const eventLocale = readStoredLocale()
        captureProductEvent("login_succeeded", { method: "google", locale: eventLocale })
        if (alive) window.location.replace(destination)
      } catch (value) {
        if (alive) setErrorCode(mapAuthError(value))
      }
    })()

    return () => { alive = false }
  }, [])

  return (
    <AuthFrame locale={locale} onLocaleChange={updateLocale} title={c.callbackTitle} body={c.callbackBody}>
      {errorCode ? (
        <div className="grid gap-3">
          <AuthNotice tone="error">{authErrorMessage(locale, errorCode)}</AuthNotice>
          <Button href="/login" className="w-full"><RotateCcw className="h-4 w-4" />{c.retry}</Button>
          {errorCode === "email_not_confirmed" && <Button href="/register" variant="secondary" className="w-full">{c.registerAction}</Button>}
          {errorCode === "configuration" && <Button href="/setup" variant="secondary" className="w-full">{c.setup}</Button>}
        </div>
      ) : (
        <AuthNotice tone="info"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />{c.callbackBody}</AuthNotice>
      )}
    </AuthFrame>
  )
}
