"use client"

import { useEffect, useState } from "react"
import { CheckCircle2, Copy, Database, Globe2, Loader2, RefreshCcw, XCircle } from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Logo } from "@/components/ui/Logo"
import { getSupabaseClient, getSupabaseEnv } from "@/lib/supabaseClient"

type EnvCheck = {
  version: string
  hasSupabaseUrl: boolean
  supabaseHost: string
  hasAnonKey: boolean
  anonKeyPrefix: string
  siteUrl: string
  now: string
  hasCoachModel: boolean
  hasFoodModel: boolean
  hasVercelOidc: boolean
}

type Result = { ok: boolean; label: string; detail: string }

function Status({ ok, label, detail }: Result) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4">
      <div className="flex items-center gap-3">
        {ok ? <CheckCircle2 className="h-5 w-5 text-core-green" /> : <XCircle className="h-5 w-5 text-red-300" />}
        <p className="text-sm font-black">{label}</p>
      </div>
      <p className="mt-2 break-words text-xs leading-5 text-white/45">{detail}</p>
    </div>
  )
}

export default function DebugPage() {
  const [checks, setChecks] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)

  async function run() {
    setLoading(true)
    const nextChecks: Result[] = []
    try {
      const res = await fetch("/api/env-check", { cache: "no-store" })
      const json = await res.json() as EnvCheck
      nextChecks.push({ ok: json.hasSupabaseUrl, label: "Vercel Supabase URL", detail: json.hasSupabaseUrl ? json.supabaseHost : "NEXT_PUBLIC_SUPABASE_URL fehlt in Vercel." })
      nextChecks.push({ ok: json.hasAnonKey, label: "Vercel Supabase Key", detail: json.hasAnonKey ? json.anonKeyPrefix : "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY fehlt in Vercel." })
      nextChecks.push({ ok: Boolean(json.siteUrl), label: "App URL", detail: json.siteUrl || "NEXT_PUBLIC_APP_URL fehlt." })
      nextChecks.push({ ok: json.hasCoachModel, label: "AI Gateway Coach", detail: json.hasCoachModel ? "Coach-Modell ist konfiguriert." : "AI_GATEWAY_COACH_MODEL fehlt. Coach nutzt den lokalen Fallback." })
      nextChecks.push({ ok: json.hasFoodModel, label: "AI Gateway Food Scan", detail: json.hasFoodModel ? "Food-Scan-Modell ist konfiguriert." : "AI_GATEWAY_FOOD_MODEL fehlt. Food Scan nutzt den lokalen Fallback." })
      nextChecks.push({ ok: json.hasVercelOidc, label: "Vercel OIDC", detail: json.hasVercelOidc ? "OIDC ist für AI Gateway verfügbar." : "Lokal optional. Vercel stellt OIDC im Deployment bereit." })
    } catch (error) {
      nextChecks.push({ ok: false, label: "Env Check API", detail: error instanceof Error ? error.message : "Konnte /api/env-check nicht lesen." })
    }

    try {
      const raw = getSupabaseEnv()
      const client = getSupabaseClient()
      if (!client || !raw.url) {
        nextChecks.push({ ok: false, label: "Supabase Client", detail: "Client konnte nicht erstellt werden. Prüfe URL und Key." })
      } else {
        const controller = new AbortController()
        const timer = window.setTimeout(() => controller.abort(), 9000)
        const response = await fetch(`${raw.url}/auth/v1/settings`, {
          headers: { apikey: raw.anon || "" },
          signal: controller.signal,
        })
        window.clearTimeout(timer)
        nextChecks.push({ ok: response.ok, label: "Supabase erreichbar", detail: response.ok ? "Auth API antwortet. URL und Key erreichen Supabase." : `Status ${response.status}. Key oder Supabase Auth Settings prüfen.` })
      }
    } catch (error) {
      nextChecks.push({ ok: false, label: "Supabase Netzwerk", detail: error instanceof Error ? error.message : "Supabase konnte nicht erreicht werden." })
    }

    setChecks(nextChecks)
    setLoading(false)
  }

  useEffect(() => { void run() }, [])

  const copyText = `NEXT_PUBLIC_SUPABASE_URL=DEINE_SUPABASE_URL\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=DEIN_PUBLISHABLE_KEY\nNEXT_PUBLIC_APP_URL=https://deine-domain.vercel.app
AI_GATEWAY_COACH_MODEL=dein-gateway-modell
AI_GATEWAY_FOOD_MODEL=dein-multimodales-gateway-modell`

  return (
    <main className="min-h-screen px-4 py-8 text-white" data-screen-id="qa-debug">
      <div className="noise-layer" />
      <div className="core-grid fixed inset-0 pointer-events-none" />
      <div className="relative z-10 mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <Button variant="secondary" onClick={run} disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}Neu prüfen</Button>
        </div>

        <Card className="mt-8 p-6" glow="cyan">
          <p className="muted-label text-core-cyan">Debug</p>
          <h1 className="mt-3 text-5xl font-black tracking-[-0.09em]">Live-Verbindung prüfen.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-white/55">Diese Seite zeigt dir, ob Vercel die richtigen Supabase Werte wirklich im neuen Deployment nutzt. Keine Secret Keys werden angezeigt.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Button href="/setup" variant="secondary"><Globe2 className="h-4 w-4" />Setup</Button>
            <Button href="/launch" variant="secondary"><Database className="h-4 w-4" />Launch</Button>
            <Button href="/register">Register testen</Button>
          </div>
        </Card>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {checks.map((check) => <Status key={check.label} {...check} />)}
        </div>

        <Card className="mt-5 p-5" glow="gold">
          <p className="muted-label text-core-gold">Vercel Env Namen</p>
          <pre className="mt-4 overflow-x-auto rounded-lg border border-white/10 bg-black/35 p-4 text-xs text-white/65">{copyText}</pre>
          <button onClick={() => navigator.clipboard.writeText(copyText)} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-black text-black"><Copy className="h-4 w-4" /> Namen kopieren</button>
        </Card>
      </div>
    </main>
  )
}
