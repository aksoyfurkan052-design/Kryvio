"use client"

import { type FormEvent, useEffect, useState } from "react"
import { Check, KeyRound, Loader2, ShieldCheck } from "lucide-react"
import { useCallback } from "react"
import { AuthFrame } from "@/components/auth/AuthFrame"
import { AuthNotice } from "@/components/auth/AuthNotice"
import { useAuthLocale } from "@/components/auth/useAuthLocale"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { getSupabaseClient } from "@/lib/supabaseClient"
import { isOperationTimeout, sessionFromMfaVerification, withOperationDeadline, type AuthOperationState } from "@kryvio/core"

type Setup = { factorId: string; qr?: string; secret?: string }

const copy = {
  de: { title: "Owner-Zugang schützen", body: "Für den Kryvio-Owner ist ein zeitbasierter Einmalcode verpflichtend.", loading: "Sicherheitsstatus wird geprüft", loadingData: "Verifiziert. Kryvio lädt deine Daten.", scan: "Scanne den QR-Code mit deiner Authenticator-App und gib den sechsstelligen Code ein.", existing: "Gib den aktuellen Code aus deiner Authenticator-App ein.", code: "6-stelliger Code", action: "Sicher bestätigen", error: "Der Code konnte nicht bestätigt werden. Prüfe ihn und versuche es erneut.", timeout: "Die Verbindung hat zu lange gedauert. Deine Verifizierung wurde nicht endlos fortgesetzt.", retry: "Erneut prüfen", secret: "Manueller Schlüssel" },
  en: { title: "Protect owner access", body: "A time-based one-time code is required for the Kryvio owner.", loading: "Checking security status", loadingData: "Verified. Kryvio is loading your data.", scan: "Scan the QR code with your authenticator app and enter the six-digit code.", existing: "Enter the current code from your authenticator app.", code: "6-digit code", action: "Verify securely", error: "The code could not be verified. Check it and try again.", timeout: "The connection took too long. Verification did not continue indefinitely.", retry: "Check again", secret: "Manual key" },
  tr: { title: "Owner erişimini koru", body: "Kryvio owner hesabı için zaman tabanlı tek kullanımlık kod zorunludur.", loading: "Güvenlik durumu kontrol ediliyor", loadingData: "Doğrulandı. Kryvio verilerini yüklüyor.", scan: "QR kodunu authenticator uygulamanla tara ve altı haneli kodu gir.", existing: "Authenticator uygulamandaki güncel kodu gir.", code: "6 haneli kod", action: "Güvenli doğrula", error: "Kod doğrulanamadı. Kontrol edip tekrar dene.", timeout: "Bağlantı çok uzun sürdü. Doğrulama sonsuza kadar devam etmedi.", retry: "Tekrar kontrol et", secret: "Manuel anahtar" },
} as const

export default function MfaPage() {
  const { locale, updateLocale } = useAuthLocale()
  const c = copy[locale]
  const [setup, setSetup] = useState<Setup | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [operation, setOperation] = useState<AuthOperationState>("checking")
  const [error, setError] = useState("")

  const loadMfa = useCallback(async () => {
    const supabase = getSupabaseClient()
    if (!supabase) { setError(c.error); setLoading(false); return }
    setOperation("checking")
    setLoading(true)
    setError("")
    try {
      const assurance = await withOperationDeadline(supabase.auth.mfa.getAuthenticatorAssuranceLevel())
      if (assurance.error) throw assurance.error
      if (assurance.data?.currentLevel === "aal2") { window.location.replace("/dashboard"); return }
      const factors = await withOperationDeadline(supabase.auth.mfa.listFactors())
      if (factors.error) throw factors.error
      const verified = factors.data.totp[0]
      if (verified) { setSetup({ factorId: verified.id }); setOperation("idle"); setLoading(false); return }
      for (const factor of factors.data.all.filter((item) => item.factor_type === "totp" && item.status === "unverified")) await withOperationDeadline(supabase.auth.mfa.unenroll({ factorId: factor.id }))
      const enrollment = await withOperationDeadline(supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Kryvio Owner" }))
      if (enrollment.error) throw enrollment.error
      setSetup({ factorId: enrollment.data.id, qr: enrollment.data.totp.qr_code, secret: enrollment.data.totp.secret })
      setOperation("idle")
      setLoading(false)
    } catch (value) {
      setOperation("error")
      setError(isOperationTimeout(value) ? c.timeout : c.error)
      setLoading(false)
    }
  }, [c.error, c.timeout])

  useEffect(() => {
    void loadMfa()
  }, [loadMfa])

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!setup) return
    const code = String(new FormData(event.currentTarget).get("code") || "").replace(/\D/g, "")
    if (!/^\d{6}$/.test(code)) { setError(c.error); return }
    const supabase = getSupabaseClient()
    if (!supabase) return
    setSubmitting(true)
    setOperation("verifying")
    setError("")
    try {
      const verification = await withOperationDeadline(supabase.auth.mfa.challengeAndVerify({ factorId: setup.factorId, code }))
      if (verification.error) throw verification.error
      sessionFromMfaVerification(verification.data)
      setOperation("loading_data")
      window.location.replace("/dashboard")
    } catch (value) {
      setOperation("error")
      setError(isOperationTimeout(value) ? c.timeout : c.error)
      setSubmitting(false)
    }
  }

  return <AuthFrame locale={locale} onLocaleChange={updateLocale} eyebrow="Kryvio Secure Access" title={c.title} body={c.body}>
    {(loading || operation === "loading_data") && <AuthNotice tone="info"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />{operation === "loading_data" ? c.loadingData : c.loading}</AuthNotice>}
    {!loading && !setup && error && <div className="grid gap-3"><AuthNotice tone="error">{error}</AuthNotice><Button type="button" variant="secondary" onClick={() => void loadMfa()}>{c.retry}</Button></div>}
    {!loading && setup && <form onSubmit={verify} className="grid gap-4">
      {setup.qr ? <><div className="mx-auto rounded-lg bg-white p-3"><img src={setup.qr} alt="TOTP QR" className="h-48 w-48" /></div><p className="text-center text-sm font-medium leading-6 text-white/48">{c.scan}</p>{setup.secret && <details className="rounded-lg border border-white/[0.09] p-3 text-xs text-white/42"><summary className="cursor-pointer font-semibold">{c.secret}</summary><code className="mt-2 block break-all text-white/72">{setup.secret}</code></details>}</> : <p className="text-sm font-medium leading-6 text-white/48">{c.existing}</p>}
      <label className="grid gap-2 text-sm font-semibold text-white/68"><span>{c.code}</span><Input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required autoFocus /></label>
      {error && <AuthNotice tone="error">{error}</AuthNotice>}
      <Button disabled={submitting}>{submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : setup.qr ? <ShieldCheck className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}{c.action}{!submitting && <Check className="h-4 w-4" />}</Button>
    </form>}
  </AuthFrame>
}
