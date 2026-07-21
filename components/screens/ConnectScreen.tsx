"use client"

import { Check, Clock3, LockKeyhole, ShieldCheck, Smartphone, Watch } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { Button } from "@/components/ui/Button"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { latestTodayCheckIn } from "@/lib/dailyDecision"
import { t } from "@/lib/i18n"
import { createSyncStatus, resolveProductCapabilities } from "@kryvio/core"
import { DevicesProductHeader } from "@kryvio/product-ui"

const copy = {
  de: { kicker: "Native Health Sync", title: "Recovery-Daten, ohne Rohdaten-Cloud.", body: "Die Kryvio App liest Schlaf, Schritte, aktive Energie, HRV, Ruhepuls und Workouts direkt über HealthKit oder Health Connect. An Supabase gehen nur tägliche Summaries.", available: "In der nativen App verfügbar", open: "Native App öffnen", upgrade: "Pro freischalten", last: "Letzte Health-Summary", noSync: "Noch keine native Summary synchronisiert", readOnly: "Read-only", source: "Datenquelle", connected: "Synchronisiert", ready: "Bereit zum Verbinden", later: "Spätere Partnerintegrationen", laterBody: "Garmin und WHOOP folgen erst mit freigegebenen Partner-APIs. Es gibt keine simulierten Verbindungen.", manual: "Manueller Check-in", privacy: "Rohdaten bleiben auf dem Gerät. Kryvio speichert Quelle, Zeitzone, Datenalter und tägliche Summaries." },
  en: { kicker: "Native Health Sync", title: "Recovery data without a raw-data cloud.", body: "The Kryvio app reads sleep, steps, active energy, HRV, resting heart rate and workouts through HealthKit or Health Connect. Supabase receives daily summaries only.", available: "Available in the native app", open: "Open native app", upgrade: "Unlock Pro", last: "Latest health summary", noSync: "No native summary synced yet", readOnly: "Read-only", source: "Data source", connected: "Synced", ready: "Ready to connect", later: "Later partner integrations", laterBody: "Garmin and WHOOP follow only through approved partner APIs. There are no simulated connections.", manual: "Manual check-in", privacy: "Raw records stay on device. Kryvio stores source, timezone, data age and daily summaries." },
  tr: { kicker: "Native Health Sync", title: "Ham veri bulutu olmadan toparlanma verileri.", body: "Kryvio uygulaması uyku, adım, aktif enerji, HRV, dinlenik nabız ve antrenmanları HealthKit veya Health Connect üzerinden okur. Supabase'e yalnızca günlük özetler gider.", available: "Native uygulamada kullanılabilir", open: "Native uygulamayı aç", upgrade: "Pro'yu aç", last: "Son sağlık özeti", noSync: "Henüz native özet senkronize edilmedi", readOnly: "Salt okunur", source: "Veri kaynağı", connected: "Senkronize", ready: "Bağlantıya hazır", later: "Sonraki partner entegrasyonları", laterBody: "Garmin ve WHOOP yalnızca onaylı partner API'leriyle gelecek. Simüle bağlantı yoktur.", manual: "Manuel check-in", privacy: "Ham kayıtlar cihazda kalır. Kryvio kaynak, saat dilimi, veri yaşı ve günlük özetleri saklar." },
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
  const syncStatus = createSyncStatus({ phase: latest ? "current" : "idle", source: latest?.source ?? "none", permission: latest ? "granted" : "not_requested", lastSyncedAt: latest?.sourceUpdatedAt, pendingOperations: 0 })

  return <AppShell title={t(locale, "devices")}>
    <div className="mobile-page mx-auto max-w-6xl space-y-8">
      <DevicesProductHeader locale={locale} status={syncStatus} onSync={() => { window.location.href = "kryvio://devices" }} action={capabilities.deviceSync ? null : <Button href="/premium" size="sm" variant="premium"><LockKeyhole className="h-4 w-4" />{c.upgrade}</Button>} />

      <section><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase text-white/28">{c.source}</p><h2 className="mt-3 text-3xl font-semibold">{c.available}</h2></div><span className="rounded-md border border-white/[0.1] px-2 py-1 text-[0.65rem] font-semibold text-white/42">{c.readOnly}</span></div><div className="mt-5 grid gap-px border-y border-white/[0.08] bg-white/[0.08] sm:grid-cols-2"><Source name="Apple Health" detail="HealthKit · iOS" connected={appleConnected} ready={c.ready} synced={c.connected} /><Source name="Health Connect" detail="Android" connected={androidConnected} ready={c.ready} synced={c.connected} /></div></section>

      <section className="grid gap-8 border-y border-white/[0.08] py-7 lg:grid-cols-[.7fr_1.3fr]"><div><Watch className="h-5 w-5 text-white/38" /><h2 className="mt-5 text-2xl font-semibold">{c.later}</h2></div><div><p className="max-w-2xl text-sm leading-6 text-white/44">{c.laterBody}</p><div className="mt-5 flex gap-2"><span className="rounded-md border border-white/[0.09] px-3 py-2 text-xs font-semibold text-white/40">Garmin Connect</span><span className="rounded-md border border-white/[0.09] px-3 py-2 text-xs font-semibold text-white/40">WHOOP</span></div></div></section>

      <div className="flex items-start gap-3 border-b border-white/[0.08] px-1 pb-6 text-sm leading-6 text-white/42"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#d8d4cb]" /><div><p className="font-semibold text-white/70">{c.privacy}</p>{checkIn && <p className="mt-1 text-xs text-white/30">{c.manual}: {checkIn.sleepHours}h · {t(locale, "energy")} {checkIn.energy}/5 · {t(locale, "stress")} {checkIn.stress}/5</p>}</div></div>
    </div>
  </AppShell>
}

function Source({ name, detail, connected, ready, synced }: { name: string; detail: string; connected: boolean; ready: string; synced: string }) {
  return <article className="bg-[#08090b] p-6"><div className="flex items-start justify-between gap-4"><span className="grid h-11 w-11 place-items-center rounded-lg border border-white/[0.1] bg-[#111316]"><Smartphone className="h-5 w-5 text-[#d8d4cb]" /></span>{connected ? <Check className="h-5 w-5 text-core-green" /> : <Clock3 className="h-5 w-5 text-white/28" />}</div><h3 className="mt-6 text-xl font-semibold">{name}</h3><p className="mt-1 text-xs text-white/34">{detail}</p><p className="mt-5 text-xs font-semibold text-white/48">{connected ? synced : ready}</p></article>
}
