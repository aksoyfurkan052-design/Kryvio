"use client"

import { Check, Clock3, LockKeyhole, ShieldCheck, Smartphone, Watch } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { Button } from "@/components/ui/Button"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { latestTodayCheckIn } from "@/lib/dailyDecision"
import { t } from "@/lib/i18n"
import { buildHealthDashboardSnapshot, buildHealthSignalStates, resolveProductCapabilities } from "@kryvio/core"
import { DevicesTrustPanel, createDevicesTrustView, deviceSignalKeys } from "@kryvio/product-ui"

const copy = {
  de: { available: "Health-Quellen", upgrade: "Pro freischalten", readOnly: "Nur lesen", source: "Datenquelle", connected: "Synchronisiert", ready: "In der nativen App prüfen", later: "Spätere Partnerintegrationen", laterBody: "Garmin und WHOOP folgen erst mit freigegebenen Partner-APIs. Es gibt keine simulierten Verbindungen.", manual: "Manueller Check-in" },
  en: { available: "Health sources", upgrade: "Unlock Pro", readOnly: "Read-only", source: "Data source", connected: "Synced", ready: "Check in the native app", later: "Later partner integrations", laterBody: "Garmin and WHOOP follow only through approved partner APIs. There are no simulated connections.", manual: "Manual check-in" },
  tr: { available: "Sağlık kaynakları", upgrade: "Pro'yu aç", readOnly: "Salt okunur", source: "Veri kaynağı", connected: "Senkronize", ready: "Native uygulamada kontrol et", later: "Sonraki partner entegrasyonları", laterBody: "Garmin ve WHOOP yalnızca onaylı partner API'leriyle gelecek. Simüle bağlantı yoktur.", manual: "Manuel check-in" },
} as const

export function ConnectScreen() {
  const { state } = useFitCore()
  const locale = state.settings.locale
  const c = copy[locale]
  const checkIn = latestTodayCheckIn(state)
  const summaries = [...state.healthDailySummaries].sort((a, b) => b.sourceUpdatedAt.localeCompare(a.sourceUpdatedAt))
  const latest = summaries[0]
  const capabilities = resolveProductCapabilities({ plan: state.user.plan })
  const appleConnected = summaries.some((item) => item.source === "healthkit")
  const androidConnected = summaries.some((item) => item.source === "health_connect")
  const connected = appleConnected || androidConnected
  const snapshot = buildHealthDashboardSnapshot(state.healthDailySummaries.map((summary) => ({ ...summary })))
  const signalStates = buildHealthSignalStates(snapshot, { permission_status: "unknown" })
  const view = createDevicesTrustView({
    locale,
    provider: latest?.source === "healthkit" ? "Apple Health" : "Health Connect",
    connected,
    permission: { state: "unknown", allowed: 0, total: 0 },
    signals: signalStates
      .filter((signal) => deviceSignalKeys.includes(signal.key as (typeof deviceSignalKeys)[number]))
      .map((signal) => ({ ...signal, key: signal.key as (typeof deviceSignalKeys)[number], permission: "unknown" as const, usedByKryvio: false })),
    operation: connected ? "current" : "idle",
    lastSyncedAt: latest?.sourceUpdatedAt,
  })
  const openNativeDevices = () => { window.location.href = "kryvio://devices" }

  return <AppShell title={t(locale, "devices")}>
    <div className="mobile-page mx-auto max-w-6xl space-y-8">
      <DevicesTrustPanel view={view} onPrimary={openNativeDevices} onRepair={openNativeDevices} action={capabilities.deviceSync ? null : <Button href="/premium" size="sm" variant="premium"><LockKeyhole className="h-4 w-4" />{c.upgrade}</Button>} />

      <section aria-labelledby="health-sources-title"><div className="flex items-center justify-between gap-4"><div><p className="text-xs font-semibold text-white/38">{c.source}</p><h2 id="health-sources-title" className="mt-1 text-2xl font-semibold">{c.available}</h2></div><span className="text-xs font-semibold text-white/38">{c.readOnly}</span></div><div className="mt-4 divide-y divide-white/[0.07] border-y border-white/[0.08]"><Source name="Apple Health" detail="HealthKit · iOS" connected={appleConnected} ready={c.ready} synced={c.connected} /><Source name="Health Connect" detail="Android" connected={androidConnected} ready={c.ready} synced={c.connected} /></div></section>

      <details className="border-y border-white/[0.08]"><summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3 text-sm font-semibold text-white/58"><Watch className="h-5 w-5 text-white/38" /><span>{c.later}</span></summary><div className="pb-5 pl-8"><p className="max-w-2xl text-sm leading-6 text-white/44">{c.laterBody}</p><p className="mt-3 text-xs font-semibold text-white/32">Garmin Connect · WHOOP</p></div></details>

      {checkIn && <div className="flex items-start gap-3 border-b border-white/[0.08] px-1 pb-6 text-sm leading-6 text-white/42"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#d8d4cb]" /><p className="text-xs text-white/40">{c.manual}: {checkIn.sleepHours}h · {t(locale, "energy")} {checkIn.energy}/5 · {t(locale, "stress")} {checkIn.stress}/5</p></div>}
    </div>
  </AppShell>
}

function Source({ name, detail, connected, ready, synced }: { name: string; detail: string; connected: boolean; ready: string; synced: string }) {
  return <article className="grid min-h-16 grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 py-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-white/[0.045]"><Smartphone className="h-5 w-5 text-[#d8d4cb]" /></span><div className="min-w-0"><h3 className="font-semibold">{name}</h3><p className="mt-1 text-xs text-white/34">{detail} · {connected ? synced : ready}</p></div>{connected ? <Check aria-label={synced} className="h-5 w-5 text-core-green" /> : <Clock3 aria-label={ready} className="h-5 w-5 text-white/28" />}</article>
}
