"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { Session } from "@supabase/supabase-js"
import type { BootstrapPayloadV8, ProductLocale } from "@kryvio/core"
import { buildCoachExperienceView, buildDailyIntelligenceView, classifyProductState, type CoachExperienceViewModel, type DailyIntelligenceViewModel, type ProductStateKind } from "@kryvio/product-ui"
import { timeZoneHeaders } from "@/lib/utils"

type CoachBootstrapSnapshot = Pick<BootstrapPayloadV8, "truth" | "dashboard" | "templates" | "supplementToday" | "intelligenceActivity">

export type CoachDailyStatus = "idle" | "loading" | "ready" | "refreshing" | "error" | "offline"

export function useCoachDailyView(session: Session | null, locale: ProductLocale) {
  const [snapshot, setSnapshot] = useState<CoachBootstrapSnapshot | null>(null)
  const [status, setStatus] = useState<CoachDailyStatus>(session ? "loading" : "idle")
  const [failureKind, setFailureKind] = useState<ProductStateKind | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!session?.access_token) {
      setSnapshot(null)
      setStatus("idle")
      setFailureKind(null)
      return
    }

    const controller = new AbortController()
    let timedOut = false
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort() }, 12_000)
    setStatus((current) => current === "ready" || current === "refreshing" || current === "error" || current === "offline" ? "refreshing" : "loading")
    setFailureKind(null)
    void fetch("/api/app/bootstrap", {
      headers: { Authorization: `Bearer ${session.access_token}`, ...timeZoneHeaders() },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw Object.assign(new Error("coach_bootstrap_failed"), { status: response.status })
        const payload = await response.json() as BootstrapPayloadV8
        if (payload.version !== 8 || !payload.truth || !payload.dashboard) throw new Error("coach_truth_unavailable")
        return payload
      })
      .then((payload) => {
        setSnapshot({
          truth: payload.truth,
          dashboard: payload.dashboard,
          templates: Array.isArray(payload.templates) ? payload.templates : [],
          supplementToday: Array.isArray(payload.supplementToday) ? payload.supplementToday : [],
          intelligenceActivity: Array.isArray(payload.intelligenceActivity) ? payload.intelligenceActivity : [],
        })
        setStatus("ready")
        setFailureKind(null)
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError" && !timedOut) return
        const kind = timedOut ? "timeout" : classifyProductState(error, { online: typeof navigator === "undefined" ? true : navigator.onLine, fallback: "data_error" })
        setFailureKind(kind)
        setStatus(kind === "offline" ? "offline" : "error")
      })
      .finally(() => window.clearTimeout(timeout))

    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [attempt, session?.access_token, session?.user.id])

  const dailyView = useMemo<DailyIntelligenceViewModel | null>(() => snapshot ? buildDailyIntelligenceView({
    truth: snapshot.truth,
    presentationLocale: locale,
    dashboard: snapshot.dashboard,
    workoutTemplates: snapshot.templates,
    workoutDisplayLocale: locale,
    supplements: {
      completed: snapshot.supplementToday.filter((item) => item.log !== null).length,
      total: snapshot.supplementToday.length,
    },
    intelligenceActivity: snapshot.intelligenceActivity,
  }) : null, [locale, snapshot])

  const coachView = useMemo<CoachExperienceViewModel | null>(() => dailyView ? buildCoachExperienceView(dailyView) : null, [dailyView])
  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  return { dailyView, coachView, status, failureKind, retry }
}
