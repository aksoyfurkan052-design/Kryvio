"use client"

import { useEffect, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { Analytics } from "@vercel/analytics/next"
import posthog from "posthog-js"
import { ANALYTICS_CONSENT_EVENT, readAnalyticsConsent, writeAnalyticsConsent, type AnalyticsConsent } from "@/lib/analyticsConsent"
import { readStoredLocale } from "@/lib/localePreference"

const copy = {
  de: { text: "Hilf uns, Kryvio zu verbessern. Mit deiner Einwilligung messen wir datensparsame Produktnutzung, niemals Health-Werte, Fotos, Suchinhalte oder Coach-Texte.", accept: "Zustimmen", decline: "Nur notwendig", privacy: "Datenschutz" },
  en: { text: "Help us improve Kryvio. With your consent, we measure privacy-minimized product usage, never health values, photos, searches or coach messages.", accept: "Allow", decline: "Essential only", privacy: "Privacy" },
  tr: { text: "Kryvio'yu geliştirmemize yardım et. Onayınla veri minimizasyonlu ürün kullanımını ölçeriz; sağlık değerlerini, fotoğrafları, aramaları veya koç mesajlarını asla ölçmeyiz.", accept: "İzin ver", decline: "Yalnızca gerekli", privacy: "Gizlilik" },
} as const

function startPostHog() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY
  if (!key || posthog.__loaded) return
  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com",
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: false,
    disable_session_recording: true,
    person_profiles: "identified_only",
    respect_dnt: true,
    persistence: "localStorage+cookie",
  })
  posthog.opt_in_capturing()
}

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const configured = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.NEXT_PUBLIC_VERCEL_ANALYTICS_ENABLED === "true")
  const [consent, setConsent] = useState<AnalyticsConsent>("unknown")
  const [locale, setLocale] = useState<keyof typeof copy>("en")

  useEffect(() => {
    setLocale(readStoredLocale())
    const saved = readAnalyticsConsent()
    if (saved === "accepted") startPostHog()
    setConsent(saved)
    const onConsent = (event: Event) => {
      const next = (event as CustomEvent<AnalyticsConsent>).detail
      setConsent(next)
      if (next === "accepted") startPostHog()
      else if (posthog.__loaded) posthog.opt_out_capturing()
    }
    window.addEventListener(ANALYTICS_CONSENT_EVENT, onConsent)
    return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, onConsent)
  }, [])

  useEffect(() => {
    if (consent !== "accepted" || !posthog.__loaded) return
    posthog.capture("$pageview", { $current_url: `${window.location.origin}${pathname}` })
  }, [consent, pathname])

  function decide(next: Exclude<AnalyticsConsent, "unknown">) {
    writeAnalyticsConsent(next)
  }

  const c = copy[locale]
  return <>
    <div className={configured && consent === "unknown" ? "pb-44 sm:pb-28" : undefined}>{children}</div>
    {configured && consent === "accepted" ? <Analytics /> : null}
    {configured && consent === "unknown" ? <aside className="fixed inset-x-3 bottom-3 z-[1200] mx-auto max-w-3xl rounded-[var(--radius-card)] border border-[var(--color-border-standard)] bg-[var(--color-surface-elevated)] p-4 sm:bottom-5 sm:flex sm:items-center sm:gap-5">
      <p className="text-xs font-medium leading-5 text-[var(--color-text-secondary)] sm:flex-1">{c.text} <a href="/datenschutz" className="text-[var(--color-text-primary)] underline decoration-white/30 underline-offset-4">{c.privacy}</a></p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-0 sm:shrink-0">
        <button type="button" onClick={() => decide("declined")} className="min-h-12 rounded-[var(--radius-control)] px-3 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-white/[0.06]">{c.decline}</button>
        <button type="button" onClick={() => decide("accepted")} className="min-h-12 rounded-[var(--radius-control)] bg-[var(--color-text-primary)] px-4 text-xs font-semibold text-[var(--color-text-inverse)]">{c.accept}</button>
      </div>
    </aside> : null}
  </>
}
