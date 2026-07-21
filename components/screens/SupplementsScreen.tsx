"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { SupplementsPanel } from "@kryvio/product-ui"
import type { SupplementLogStatus, SupplementRoutine, SupplementToday } from "@kryvio/core"
import { AppShell } from "@/components/layout/AppShell"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { timeZoneHeaders, todayKey } from "@/lib/utils"

export function SupplementsScreen() {
  const { state, session } = useFitCore()
  const locale = state.settings.locale
  const [routines, setRoutines] = useState<SupplementRoutine[]>([])
  const [today, setToday] = useState<SupplementToday[]>([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    if (!session?.access_token) return
    const response = await fetch(`/api/supplements?date=${todayKey()}`, { headers: { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() } })
    const payload = await response.json().catch(() => null)
    if (!response.ok) throw new Error(payload?.error || "supplements_read_failed")
    setRoutines(Array.isArray(payload.routines) ? payload.routines : [])
    setToday(Array.isArray(payload.today) ? payload.today : [])
  }, [session?.access_token])

  useEffect(() => {
    setBusy(true)
    void load().catch(() => setError(localError(locale))).finally(() => setBusy(false))
  }, [load, locale])

  async function mutate(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) {
    if (!session?.access_token) return
    setBusy(true); setError("")
    try {
      const response = await fetch(path, { method, headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID(), ...timeZoneHeaders(), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.error || "supplement_write_failed")
      await load()
    } catch { setError(localError(locale)) }
    finally { setBusy(false) }
  }

  const create = (routine: Omit<SupplementRoutine, "createdAt" | "updatedAt" | "sortOrder">) => mutate("/api/supplements", "POST", routine)
  const update = (id: string, patch: Partial<SupplementRoutine>) => mutate(`/api/supplements/${encodeURIComponent(id)}`, "PATCH", patch)
  const remove = (id: string) => mutate(`/api/supplements/${encodeURIComponent(id)}`, "DELETE")
  const log = (id: string, status: SupplementLogStatus) => mutate(`/api/supplements/${encodeURIComponent(id)}/log`, "POST", { status, dateKey: todayKey(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" })

  return <AppShell title={locale === "tr" ? "Takviyeler" : "Supplements"}><div className="mx-auto max-w-4xl">{busy && !routines.length ? <div className="grid min-h-48 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-white/45" /></div> : <SupplementsPanel locale={locale} routines={routines} today={today} busy={busy} onCreate={(routine) => void create(routine)} onUpdate={(id, patch) => void update(id, patch)} onDelete={(id) => void remove(id)} onLog={(id, status) => void log(id, status)} />}{error && <p className="mt-4 text-sm text-[#e38b84]" role="alert">{error}</p>}</div></AppShell>
}

function localError(locale: "de" | "en" | "tr") { return locale === "de" ? "Supplement-Routinen konnten nicht geladen oder gespeichert werden." : locale === "tr" ? "Takviye rutinleri yüklenemedi veya kaydedilemedi." : "Supplement routines could not be loaded or saved." }
