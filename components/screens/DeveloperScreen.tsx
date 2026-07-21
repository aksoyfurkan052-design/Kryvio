"use client"

import { Activity, Bot, Code2, Database, Lock, ScanLine, Shield, Users } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { useFitCore } from "@/components/providers/FitCoreProvider"

export function DeveloperScreen() {
  const { state, stats, authError } = useFitCore()
  const creator = state.user.developerAccess === "creator" || state.user.email.toLowerCase() === state.user.creatorEmail.toLowerCase()
  if (!creator) {
    return <AppShell title="Developer"><Card className="mx-auto max-w-lg p-6 text-center" glow="gold"><Lock className="mx-auto h-8 w-8 text-core-gold"/><h1 className="mt-4 text-3xl font-black tracking-[-0.07em]">Creator only.</h1><p className="mt-3 text-sm text-white/45">Schalte Developer Mode unter Settings frei. In Production sollte das über Supabase Rolle creator abgesichert werden.</p><Button href="/settings#developer" className="mt-5">Unlock öffnen</Button></Card></AppShell>
  }
  return <AppShell title="Developer"><div className="space-y-5">
    <Card className="p-6" glow="gold"><p className="muted-label text-core-gold">Creator Console </p><h1 className="mt-3 app-title">Nur für dich sichtbar.</h1><p className="mt-3 app-subtitle">Monitoring für App-Status, AI Usage, Scan Logs, Abos und Fehlermeldungen. Später sollte das serverseitig mit echter Creator-Rolle absichern.</p></Card>
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Metric icon={Users} label="User" value={state.user.email || "signed in"}/><Metric icon={Bot} label="AI Messages" value={String(state.aiMessages.length)}/><Metric icon={ScanLine} label="Meals" value={String(state.foods.length)}/><Metric icon={Activity} label="Workouts" value={String(state.workouts.length)}/></section>
    <section className="grid gap-4 lg:grid-cols-2"><Card className="p-5"><Code2 className="h-6 w-6 text-core-cyan"/><h2 className="mt-4 text-2xl font-black tracking-[-0.06em]">Runtime</h2><div className="mt-4 space-y-2"><Row label="Plan" value={state.user.plan}/><Row label="XP" value={String(state.user.xp)}/><Row label="Calories today" value={String(stats.calories)}/><Row label="Auth Error" value={authError || "none"}/></div></Card><Card className="p-5"><Shield className="h-6 w-6 text-core-green"/><h2 className="mt-4 text-2xl font-black tracking-[-0.06em]">Feature Flags</h2><div className="mt-4 space-y-2"><Row label="Adaptive Nutrition" value={String(state.settings.adaptiveNutrition)}/><Row label="Wearables" value={String(state.settings.wearableSync)}/><Row label="Micro Tracking" value={String(state.settings.microTracking)}/><Row label="Dopamine" value={state.settings.dopamineMode}/></div></Card></section>
    <Card className="p-5" glow="cyan"><Database className="h-6 w-6 text-core-cyan"/><h2 className="mt-4 text-2xl font-black tracking-[-0.06em]">Production Notes</h2><p className="mt-2 text-sm leading-6 text-white/45"> nutzt Supabase RLS pro User. Für echte Admin-Funktionen brauchst du später eine serverseitige Admin Route mit Service Role Key, niemals im Frontend.</p></Card>
  </div></AppShell>
}
function Metric({ icon: Icon, label, value }: { icon: any; label: string; value: string }) { return <Card className="p-4"><Icon className="h-5 w-5 text-core-cyan"/><p className="mt-3 muted-label">{label}</p><p className="mt-2 truncate text-xl font-black tracking-[-0.05em]">{value}</p></Card> }
function Row({ label, value }: { label: string; value: string }) { return <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.055] px-4 py-3 text-sm"><span className="font-bold text-white/45">{label}</span><span className="font-black text-white">{value}</span></div> }
