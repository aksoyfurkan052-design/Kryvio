"use client"

import { useCallback, useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { CalibrationFlow, LegalAcceptanceGate } from "@kryvio/product-ui"
import { createDefaultOnboardingDraft, hasCompleteCalibration, type LegalGateState, type OnboardingDraft } from "@kryvio/core"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { LandingPage } from "@/components/landing/LandingPage"
import { captureProductEvent } from "@/lib/analytics"

export function HomeScreen() {
  const { state, authStatus, liveMode, ready, planStatus } = useFitCore()
  const pathname = usePathname()
  const router = useRouter()
  const calibrated = hasCompleteCalibration(state.user as unknown as Record<string, unknown>)

  useEffect(() => {
    if (!liveMode || !ready || authStatus === "loading") return
    if (pathname === "/onboarding") {
      if (authStatus === "signed_out") router.replace("/login")
      else if (planStatus === "loaded" && calibrated) router.replace("/dashboard")
      return
    }
    if (authStatus === "signed_in" && planStatus === "loaded") router.replace(calibrated ? "/dashboard" : "/onboarding")
  }, [authStatus, calibrated, liveMode, pathname, planStatus, ready, router])

  if (!liveMode) return <LandingPage mode="setup" />
  if (!ready || authStatus === "loading") return <LandingPage mode="loading" />
  if (pathname === "/onboarding") {
    if (authStatus === "signed_in" && planStatus === "loaded" && !calibrated) return <Onboarding />
    return <EntryRedirect />
  }
  if (authStatus === "signed_out") return <LandingPage mode="auth" />
  return <EntryRedirect />
}

function Onboarding() {
  const { state, session, reloadLiveData } = useFitCore()
  const router = useRouter()
  const locale = state.settings.locale
  const [initial, setInitial] = useState<OnboardingDraft | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [legal, setLegal] = useState<LegalGateState | null>(null)
  const [legalBusy, setLegalBusy] = useState(false)
  const [legalError, setLegalError] = useState("")
  const storageKey = session?.user.id ? `kryvio:onboarding:v40:${session.user.id}` : ""

  useEffect(() => {
    const fallback = createDefaultOnboardingDraft(locale, state.user as unknown as Record<string, unknown>)
    if (!storageKey) { setInitial(fallback); return }
    try {
      const saved = window.localStorage.getItem(storageKey)
      setInitial(saved ? { ...fallback, ...JSON.parse(saved), locale } : fallback)
    } catch { setInitial(fallback) }
  }, [locale, state.user, storageKey])

  useEffect(() => {
    if (!session?.access_token) return
    const controller = new AbortController()
    void fetch("/api/legal/acceptance", { headers: { Authorization: `Bearer ${session.access_token}` }, signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null)
        if (!response.ok || !payload?.legal) throw new Error(payload?.error || "legal_state_unavailable")
        setLegal(payload.legal)
      })
      .catch((reason) => { if (!controller.signal.aborted) setLegalError(reason instanceof Error ? reason.message : "legal_state_unavailable") })
    return () => controller.abort()
  }, [session?.access_token])

  const persistDraft = useCallback((draft: OnboardingDraft) => {
    if (!storageKey) return
    window.localStorage.setItem(storageKey, JSON.stringify(draft))
  }, [storageKey])

  async function complete(draft: OnboardingDraft) {
    if (!session?.access_token) { setError("authentication_required"); return }
    setBusy(true)
    setError("")
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort("onboarding_timeout"), 15_000)
    try {
      const response = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ draft, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Vienna" }),
        signal: controller.signal,
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.error || "calibration_save_failed")
      if (storageKey) window.localStorage.removeItem(storageKey)
      captureProductEvent("calibration_completed", { goal: draft.goal, training_days: draft.trainingDaysPerWeek, locale })
      await reloadLiveData().catch(() => undefined)
      router.replace("/dashboard")
      router.refresh()
    } catch (reason) {
      const code = controller.signal.aborted ? "timeout" : reason instanceof Error ? reason.message : "calibration_save_failed"
      setError(onboardingErrorMessage(locale, code))
    } finally { window.clearTimeout(timeout); setBusy(false) }
  }

  async function acceptLegal() {
    if (!session?.access_token || legalBusy) return
    setLegalBusy(true); setLegalError("")
    try {
      const response = await fetch("/api/legal/acceptance", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ terms: true, privacy: true, wellness: true, locale }) })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.legal) throw new Error(payload?.error || "legal_acceptance_failed")
      setLegal(payload.legal)
    } catch (reason) { setLegalError(reason instanceof Error ? reason.message : "legal_acceptance_failed") }
    finally { setLegalBusy(false) }
  }

  if (!initial || !legal) return <EntryRedirect />
  if (legal.required) return <LegalAcceptanceGate locale={locale} state={legal} busy={legalBusy} error={legalError} onAccept={acceptLegal} />
  return <CalibrationFlow locale={locale} initial={initial} busy={busy} error={error} onDraftChange={persistDraft} onComplete={(draft) => void complete(draft)} />
}

function EntryRedirect() {
  return <main className="grid min-h-dvh place-items-center bg-[#08090b] text-white"><div className="h-1 w-24 overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full w-1/2 animate-pulse rounded-full bg-[#d8d4cb]" /></div></main>
}

function onboardingErrorMessage(locale: "de" | "en" | "tr", code: string) {
  if (code === "invalid_calibration") return locale === "de" ? "Prüfe die markierten Angaben. Mindestens ein Wert ist unvollständig oder außerhalb des erlaubten Bereichs." : locale === "tr" ? "İşaretli bilgileri kontrol et. En az bir değer eksik veya izin verilen aralığın dışında." : "Check the highlighted details. At least one value is incomplete or outside the allowed range."
  if (code === "unauthorized") return locale === "de" ? "Deine Sitzung ist abgelaufen. Melde dich erneut an und versuche es noch einmal." : locale === "tr" ? "Oturumun sona erdi. Tekrar giriş yap ve yeniden dene." : "Your session expired. Sign in again and retry."
  if (code === "timeout") return locale === "de" ? "Das Speichern dauert zu lange. Deine Eingaben bleiben erhalten; versuche es erneut." : locale === "tr" ? "Kaydetme çok uzun sürüyor. Girdilerin korundu; tekrar dene." : "Saving is taking too long. Your answers are preserved; try again."
  if (code === "service_unavailable") return locale === "de" ? "Der Kalibrierungsdienst ist gerade nicht erreichbar. Versuche es in Kürze erneut." : locale === "tr" ? "Kalibrasyon hizmetine şu anda ulaşılamıyor. Kısa süre sonra tekrar dene." : "The calibration service is temporarily unavailable. Try again shortly."
  return locale === "de" ? "Kalibrierung konnte nicht gespeichert werden. Deine Eingaben bleiben erhalten." : locale === "tr" ? "Kalibrasyon kaydedilemedi. Girdilerin korundu." : "Calibration could not be saved. Your answers are preserved."
}
