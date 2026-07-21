"use client"

import { useEffect, useState } from "react"
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react"

export default function MobileAuthCallbackPage() {
  const [deepLink, setDeepLink] = useState("kryvio://auth/callback")
  const [error, setError] = useState("")

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get("code") || ""
    const nonce = params.get("nonce") || ""
    const flow = params.get("flow")
    const providerError = params.get("error_description") || params.get("error") || ""
    if (providerError) {
      setError("Die Anmeldung wurde nicht abgeschlossen. Kehre zu Kryvio zurück und versuche es erneut.")
      return
    }
    if (!/^[A-Za-z0-9._~-]{8,2048}$/.test(code) || !/^[A-Za-z0-9._~-]{8,2048}$/.test(nonce)) {
      setError("Dieser Anmeldelink ist ungültig oder abgelaufen.")
      return
    }
    const route = flow === "recovery" ? "auth/update-password" : "auth/callback"
    const target = `kryvio://${route}?code=${encodeURIComponent(code)}&nonce=${encodeURIComponent(nonce)}`
    setDeepLink(target)
    const timer = window.setTimeout(() => window.location.assign(target), 250)
    return () => window.clearTimeout(timer)
  }, [])

  return <main className="grid min-h-dvh place-items-center bg-[#08090b] px-5 text-[#f4f2ed]">
    <section className="w-full max-w-md border-y border-white/[0.1] py-9 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-lg border border-white/[0.12] bg-[#101113]">{error ? <ShieldCheck className="h-5 w-5 text-[#e38b84]" /> : <Loader2 className="h-5 w-5 animate-spin text-[#d8d4cb]" />}</span>
      <p className="mt-6 text-xs font-semibold uppercase text-white/30">Kryvio Secure Auth</p>
      <h1 className="mt-3 text-3xl font-semibold">{error ? "Link nicht verfügbar" : "Kryvio wird geöffnet"}</h1>
      <p className="mt-3 text-sm leading-6 text-white/48">{error || "Der einmalige PKCE-Code wird sicher an deine installierte Kryvio-App übergeben."}</p>
      <a href={deepLink} className="mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-[#d8d4cb] px-5 text-sm font-semibold text-black">Zur App<ArrowRight className="h-4 w-4" /></a>
    </section>
  </main>
}
