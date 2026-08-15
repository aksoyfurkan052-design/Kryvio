"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, Loader2, Mail, RotateCcw } from "lucide-react"
import { AuthFrame } from "@/components/auth/AuthFrame"
import { AuthNotice } from "@/components/auth/AuthNotice"
import { PasswordField } from "@/components/auth/PasswordField"
import { TurnstileWidget } from "@/components/auth/TurnstileWidget"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { getSupabaseClient } from "@/lib/supabaseClient"
import { localeNames, locales, t } from "@/lib/i18n"
import { persistLocale, readStoredLocale } from "@/lib/localePreference"
import { authCopy } from "@/lib/authCopy"
import { authErrorMessage, buildAuthUrl, mapAuthError, sanitizeNextPath, type AuthFlowState, type AuthMode } from "@/lib/auth"
import { postAuthDestination } from "@/lib/authClient"
import { isEmailAuthEnabled } from "@/lib/authConfiguration"
import type { Locale } from "@/lib/types"
import { captureProductEvent } from "@/lib/analytics"
import { withOperationDeadline } from "@kryvio/core"

type LoadingAction = "email" | "google" | "resend" | ""
const strongPasswordPattern = "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{12,}"

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const { liveMode } = useFitCore()
  const [flow, setFlow] = useState<AuthFlowState>("idle")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState<LoadingAction>("")
  const [locale, setLocale] = useState<Locale>("en")
  const [next, setNext] = useState<string | null>(null)
  const [pendingEmail, setPendingEmail] = useState("")
  const [cooldown, setCooldown] = useState(0)
  const [captchaToken, setCaptchaToken] = useState("")
  const [captchaVersion, setCaptchaVersion] = useState(0)
  const turnstileEnabled = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
  const emailAuthEnabled = isEmailAuthEnabled(process.env.NEXT_PUBLIC_KRYVIO_AUTH_MODE)
  const c = authCopy(locale)

  useEffect(() => {
    const incomingNext = sanitizeNextPath(new URLSearchParams(window.location.search).get("next"))
    const storedLocale = readStoredLocale()
    setLocale(storedLocale)
    persistLocale(storedLocale)
    setNext(incomingNext)
    const supabase = getSupabaseClient()
    if (supabase) {
      void withOperationDeadline(supabase.auth.getSession()).then(async ({ data }) => {
        if (data.session) window.location.replace(await postAuthDestination(supabase, { next: incomingNext }))
      }).catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => setCooldown((current) => Math.max(0, current - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  const modeHref = useMemo(() => {
    const suffix = next ? `?next=${encodeURIComponent(next)}` : ""
    return { login: `/login${suffix}`, register: `/register${suffix}` }
  }, [next])

  function updateLocale(nextLocale: Locale) {
    setLocale(nextLocale)
    persistLocale(nextLocale)
  }

  function presentError(value: unknown) {
    setFlow("error")
    setError(authErrorMessage(locale, mapAuthError(value)))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setMessage("")
    if (!emailAuthEnabled) {
      setError(c.emailAuthUnavailableBody)
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase || !liveMode) {
      presentError({ code: "configuration" })
      return
    }

    const form = new FormData(event.currentTarget)
    const email = String(form.get("email") || "").trim()
    const password = String(form.get("password") || "")
    const name = String(form.get("name") || "").trim()
    if (turnstileEnabled && !captchaToken) {
      setError(t(locale, "securityCheckRequired"))
      return
    }
    setLoading("email")
    setFlow("submitting")

    try {
      if (mode === "register") {
        captureProductEvent("signup_started", { source: "auth_form", locale })
        const { data, error: signUpError } = await withOperationDeadline(supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name, locale },
            emailRedirectTo: buildAuthUrl("/auth/confirm", next || "/dashboard"),
            captchaToken: captchaToken || undefined,
          },
        }))
        if (signUpError) throw signUpError
        captureProductEvent("signup_completed", { confirmation_required: !data.session, locale })
        if (!data.session) {
          setPendingEmail(email)
          setCooldown(60)
          setFlow("pending_confirmation")
          return
        }
        window.location.replace(await postAuthDestination(supabase, { next }))
        return
      }

      const { data, error: loginError } = await withOperationDeadline(supabase.auth.signInWithPassword({ email, password, options: { captchaToken: captchaToken || undefined } }))
      if (loginError) throw loginError
      if (!data.session) throw { code: "missing_session" }
      captureProductEvent("login_succeeded", { method: "password", locale })
      window.location.replace(await postAuthDestination(supabase, { next }))
    } catch (value) {
      const code = mapAuthError(value)
      if (mode === "login" && code === "email_not_confirmed") {
        setPendingEmail(email)
        setCooldown(0)
        setError(authErrorMessage(locale, code))
        setFlow("pending_confirmation")
      } else {
        presentError(value)
      }
    } finally {
      setLoading("")
      setCaptchaToken("")
      setCaptchaVersion((current) => current + 1)
    }
  }

  async function social() {
    setError("")
    setMessage("")
    const supabase = getSupabaseClient()
    if (!supabase || !liveMode) {
      presentError({ code: "configuration" })
      return
    }
    setLoading("google")
    setFlow("submitting")
    try {
      const { error: oauthError } = await withOperationDeadline(supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: buildAuthUrl("/auth/callback", next),
          queryParams: { prompt: "select_account" },
        },
      }))
      if (oauthError) throw oauthError
    } catch (value) {
      presentError(value)
      setLoading("")
    }
  }

  async function resend() {
    if (!pendingEmail || cooldown > 0) return
    const supabase = getSupabaseClient()
    if (!supabase) {
      presentError({ code: "configuration" })
      return
    }
    setLoading("resend")
    setError("")
    setMessage("")
    if (turnstileEnabled && !captchaToken) {
      setError(t(locale, "securityCheckRequired"))
      setLoading("")
      return
    }
    try {
      const { error: resendError } = await withOperationDeadline(supabase.auth.resend({
        type: "signup",
        email: pendingEmail,
        options: { emailRedirectTo: buildAuthUrl("/auth/confirm", next || "/dashboard"), captchaToken: captchaToken || undefined },
      }))
      if (resendError) throw resendError
      setMessage(c.resent)
      setCooldown(60)
    } catch (value) {
      presentError(value)
    } finally {
      setLoading("")
      setCaptchaToken("")
      setCaptchaVersion((current) => current + 1)
    }
  }

  if (flow === "pending_confirmation") {
    return (
      <AuthFrame locale={locale} onLocaleChange={updateLocale} eyebrow={c.brand} title={c.pendingTitle} body={c.pendingBody}>
        <div className="grid gap-3">
          {message && <AuthNotice tone="success">{message}</AuthNotice>}
          {error && <AuthNotice tone="error">{error}</AuthNotice>}
          <TurnstileWidget key={`resend-${captchaVersion}`} action="signup_resend" onToken={setCaptchaToken} />
          <Button type="button" onClick={resend} disabled={cooldown > 0 || loading === "resend"} className="w-full">
            {loading === "resend" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            {cooldown > 0 ? `${c.resendIn} ${cooldown}s` : c.resend}
          </Button>
          <Button type="button" variant="secondary" onClick={() => { setPendingEmail(""); setFlow("idle"); setError(""); setMessage("") }} className="w-full">{c.changeEmail}</Button>
          <Link href={modeHref.login} className="mt-2 text-center text-sm font-semibold text-white/48 hover:text-white">{c.backToLogin}</Link>
        </div>
      </AuthFrame>
    )
  }

  return (
    <AuthFrame locale={locale} onLocaleChange={updateLocale} title={mode === "login" ? c.loginTitle : c.registerTitle} body={mode === "login" ? c.loginBody : c.registerBody}>
      {emailAuthEnabled && <div className="grid grid-cols-2 rounded-lg border border-white/[0.09] bg-[#0b0c0e] p-1" aria-label={c.brand}>
        <Link href={modeHref.login} aria-current={mode === "login" ? "page" : undefined} className={`grid h-10 place-items-center rounded-md text-sm font-semibold transition-colors duration-200 ${mode === "login" ? "bg-[#e2ded5] text-black" : "text-white/42 hover:text-white"}`}>{c.loginTab}</Link>
        <Link href={modeHref.register} aria-current={mode === "register" ? "page" : undefined} className={`grid h-10 place-items-center rounded-md text-sm font-semibold transition-colors duration-200 ${mode === "register" ? "bg-[#e2ded5] text-black" : "text-white/42 hover:text-white"}`}>{c.registerTab}</Link>
      </div>}

      <Button type="button" onClick={social} disabled={Boolean(loading)} className={`${emailAuthEnabled ? "mt-4" : ""} w-full`}>
        {loading === "google" ? <Loader2 className="h-4 w-4 animate-spin" /> : <img src="/brand/google-g.svg" alt="" aria-hidden="true" className="h-4 w-4" />}
        {c.continueGoogle}
      </Button>

      {emailAuthEnabled && <div className="my-5 flex items-center gap-3 text-xs font-medium text-white/26"><span className="h-px flex-1 bg-white/[0.08]" /><span>{c.divider}</span><span className="h-px flex-1 bg-white/[0.08]" /></div>}

      {emailAuthEnabled && <form onSubmit={submit} className="grid gap-4">
        {mode === "register" && (
          <label htmlFor="auth-name" className="grid gap-2 text-sm font-semibold text-white/68">
            <span>{c.name}</span>
            <Input id="auth-name" name="name" autoComplete="name" required />
          </label>
        )}
        <label htmlFor="auth-email" className="grid gap-2 text-sm font-semibold text-white/68">
          <span>{c.email}</span>
          <Input id="auth-email" name="email" type="email" inputMode="email" autoComplete="email" required />
        </label>
        <PasswordField id="auth-password" name="password" label={c.password} hint={mode === "register" ? c.passwordHint : undefined} showLabel={c.showPassword} hideLabel={c.hidePassword} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 12 : 8} pattern={mode === "register" ? strongPasswordPattern : undefined} />
        {mode === "login" && <Link href="/auth/recovery" className="justify-self-end text-sm font-semibold text-white/48 hover:text-white">{c.forgotPassword}</Link>}

        <TurnstileWidget key={`${mode}-${captchaVersion}`} action={mode === "register" ? "signup" : "login"} onToken={setCaptchaToken} />

        {error && <AuthNotice tone="error">{error}</AuthNotice>}
        {message && <AuthNotice tone="success">{message}</AuthNotice>}

        <Button disabled={Boolean(loading)} className="mt-1 w-full">
          {loading === "email" ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? <ArrowRight className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
          {mode === "login" ? c.loginAction : c.registerAction}
        </Button>
      </form>}

      {mode === "register" && <p className="mt-5 text-center text-xs font-medium leading-5 text-white/32">{c.legalPrefix} <Link href="/agb" className="text-white/58 underline underline-offset-4">{c.terms}</Link> {c.legalJoin} <Link href="/datenschutz" className="text-white/58 underline underline-offset-4">{c.privacy}</Link>.</p>}

      <div className="sr-only" aria-live="polite">{flow === "submitting" ? c.loading : ""}</div>
      <div className="sr-only">{locales.map((item) => localeNames[item]).join(", ")}</div>
    </AuthFrame>
  )
}
