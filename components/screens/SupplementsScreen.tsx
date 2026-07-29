"use client"

import { useCallback, useEffect, useState } from "react"
import { ProductState, Skeleton, SupplementsPanel } from "@kryvio/product-ui"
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
  const copy = supplementCopy(locale)
  function retry() {
    setBusy(true); setError("")
    void load().catch(() => setError(copy.error)).finally(() => setBusy(false))
  }

  return <AppShell title={copy.title}><div className="mx-auto max-w-4xl">{busy && !routines.length ? <Skeleton lines={5} label={copy.loading} className="py-6" /> : error && !routines.length ? <ProductState kind="error" compact title={copy.errorTitle} body={error} actionLabel={copy.retry} onAction={retry} /> : <><SupplementsPanel locale={locale} routines={routines} today={today} busy={busy} onCreate={(routine) => void create(routine)} onUpdate={(id, patch) => void update(id, patch)} onDelete={(id) => void remove(id)} onLog={(id, status) => void log(id, status)} />{error && <ProductState kind="error" compact title={copy.errorTitle} body={error} actionLabel={copy.retry} onAction={retry} />}</>}</div></AppShell>
}

function supplementCopy(locale: "de" | "en" | "tr") {
  return {
    de: { title: "Supplemente", loading: "Supplement-Routinen werden geladen", errorTitle: "Supplemente nicht verfügbar", error: "Supplement-Routinen konnten nicht geladen oder gespeichert werden.", retry: "Erneut versuchen" },
    en: { title: "Supplements", loading: "Loading supplement routines", errorTitle: "Supplements unavailable", error: "Supplement routines could not be loaded or saved.", retry: "Try again" },
    tr: { title: "Takviyeler", loading: "Takviye rutinleri yükleniyor", errorTitle: "Takviyeler kullanılamıyor", error: "Takviye rutinleri yüklenemedi veya kaydedilemedi.", retry: "Tekrar dene" },
  }[locale]
}

function localError(locale: "de" | "en" | "tr") { return supplementCopy(locale).error }
