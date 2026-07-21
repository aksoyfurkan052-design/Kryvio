"use client"

import { useEffect, useMemo } from "react"
import { ArrowRight, Check, X } from "lucide-react"

export default function MobileReturnPage() {
  const result = useMemo(() => typeof window === "undefined" ? "canceled" : new URLSearchParams(window.location.search).get("checkout") === "success" ? "success" : "canceled", [])
  const deepLink = `kryvio://premium?checkout=${result}`

  useEffect(() => {
    const timer = window.setTimeout(() => window.location.assign(deepLink), 250)
    return () => window.clearTimeout(timer)
  }, [deepLink])

  return <main className="grid min-h-dvh place-items-center bg-[#08090b] px-5 text-[#f4f2ed]">
    <section className="w-full max-w-md border-y border-white/[0.1] py-9 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-lg border border-white/[0.12] bg-[#101113]">{result === "success" ? <Check className="h-5 w-5 text-[#75d39b]" /> : <X className="h-5 w-5 text-white/45" />}</span>
      <p className="mt-6 text-xs font-semibold uppercase text-white/30">Kryvio Membership</p>
      <h1 className="mt-3 text-3xl font-semibold">{result === "success" ? "Checkout abgeschlossen" : "Checkout beendet"}</h1>
      <p className="mt-3 text-sm leading-6 text-white/48">Kehre zu Kryvio zurück. Dein Tarif wird nach dem signierten Stripe-Webhook aktualisiert.</p>
      <a href={deepLink} className="mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-[#d8d4cb] px-5 text-sm font-semibold text-black">Kryvio öffnen<ArrowRight className="h-4 w-4" /></a>
    </section>
  </main>
}
