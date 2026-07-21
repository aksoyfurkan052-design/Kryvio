"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import type { EmailOtpType } from "@supabase/supabase-js"
import { ArrowRight, Loader2, MailCheck, RotateCcw } from "lucide-react"
import { AuthFrame } from "@/components/auth/AuthFrame"
import { AuthNotice } from "@/components/auth/AuthNotice"
import { useAuthLocale } from "@/components/auth/useAuthLocale"
import { Button } from "@/components/ui/Button"
import { getSupabaseClient } from "@/lib/supabaseClient"
import { authCopy } from "@/lib/authCopy"
import { authErrorMessage, mapAuthError, sanitizeNextPath, type AuthErrorCode } from "@/lib/auth"
import { postAuthDestination, runAuthSessionOperation } from "@/lib/authClient"
import { captureProductEvent } from "@/lib/analytics"

const allowedTypes = new Set<EmailOtpType>(["signup", "recovery", "email_change", "invite", "magiclink"])

export default function ConfirmPage() {
  const { locale, updateLocale } = useAuthLocale()
  const c = authCopy(locale)
  const [tokenHash, setTokenHash] = useState("")
  const [code, setCode] = useState("")
  const [otpType, setOtpType] = useState<EmailOtpType>("signup")
  const [next, setNext] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const incomingType = params.get("type") as EmailOtpType | null
    const incomingToken = params.get("token_hash") || ""
    const incomingCode = params.get("code") || ""
    setTokenHash(incomingToken)
    setCode(incomingCode)
    setNext(sanitizeNextPath(params.get("next")))
    if (incomingType && allowedTypes.has(incomingType)) setOtpType(incomingType)
    if (!incomingToken && !incomingCode) setErrorCode("expired_link")
  }, [])

  async function confirm() {
    const supabase = getSupabaseClient()
    if (!supabase) {
      setErrorCode("configuration")
      return
    }
    setLoading(true)
    setErrorCode(null)
    try {
      if (!tokenHash && !code) {
        throw { code: "otp_expired" }
      }
      await runAuthSessionOperation(supabase, () => tokenHash
        ? supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType })
        : supabase.auth.exchangeCodeForSession(code))

      const flow = otpType === "recovery" ? "recovery" : "default"
      const destination = await postAuthDestination(supabase, { flow, next })
      captureProductEvent("confirmation_completed", { flow, locale })
      setDone(true)
      window.setTimeout(() => window.location.replace(destination), 650)
    } catch (value) {
      setErrorCode(mapAuthError(value))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthFrame locale={locale} onLocaleChange={updateLocale} title={c.confirmTitle} body={c.confirmBody}>
      <div className="grid gap-3">
        {done && <AuthNotice tone="success">{c.confirmSuccess}</AuthNotice>}
        {errorCode && <AuthNotice tone="error">{authErrorMessage(locale, errorCode)}</AuthNotice>}
        {!done && !errorCode && <AuthNotice tone="info">{c.confirmBody}</AuthNotice>}
        {!done && !errorCode && (
          <Button type="button" onClick={confirm} disabled={loading || (!tokenHash && !code)} className="w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
            {loading ? c.confirming : c.confirmAction}
          </Button>
        )}
        {errorCode && (
          <>
            <Button href={otpType === "recovery" ? "/auth/recovery" : "/register"} className="w-full"><RotateCcw className="h-4 w-4" />{c.retry}</Button>
            <Link href="/login" className="text-center text-sm font-semibold text-white/48 hover:text-white">{c.backToLogin}</Link>
          </>
        )}
        {done && <Button href={otpType === "recovery" ? "/auth/update-password" : "/dashboard"} variant="secondary" className="w-full">{c.openKryvio}<ArrowRight className="h-4 w-4" /></Button>}
      </div>
    </AuthFrame>
  )
}
