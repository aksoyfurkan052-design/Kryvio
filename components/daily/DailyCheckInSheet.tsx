"use client"

import { useMemo } from "react"
import { RecoveryCheckInFlow } from "@kryvio/product-ui"
import { assessRecoverySafety, type RecoveryCheckInValues } from "@kryvio/core"
import { BottomSheet } from "@/components/ui/BottomSheet"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { captureProductEvent } from "@/lib/analytics"
import { buildDailyDecision, latestTodayCheckIn } from "@/lib/dailyDecision"
import { calculateDailyTargets } from "@/lib/adaptiveNutrition"
import { t } from "@/lib/i18n"
import type { DailyCheckIn } from "@/lib/types"
import { id, todayKey } from "@/lib/utils"

export function DailyCheckInSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, stats, dispatch } = useFitCore()
  const locale = state.settings.locale
  const existing = latestTodayCheckIn(state)
  const initial = useMemo<RecoveryCheckInValues>(() => ({
    sleepHours: existing?.sleepHours ?? 7.5,
    sleepQuality: existing?.sleepQuality ?? 3,
    sleepRegularity: existing?.sleepRegularity ?? 3,
    energy: existing?.energy ?? 3,
    stress: existing?.stress ?? 3,
    soreness: existing?.soreness ?? 2,
    bodyConcerns: existing?.bodyConcerns ?? [],
    urgentSignals: existing?.urgentSignals ?? [],
    notes: existing?.notes ?? "",
  }), [existing])

  function submit(values: RecoveryCheckInValues) {
    const checkIn: DailyCheckIn = {
      id: existing?.id ?? id("checkin"),
      dateKey: todayKey(),
      sleepHours: values.sleepHours,
      sleepQuality: values.sleepQuality,
      sleepRegularity: values.sleepRegularity,
      energy: values.energy,
      stress: values.stress,
      soreness: values.soreness,
      bodyConcerns: values.bodyConcerns,
      urgentSignals: values.urgentSignals,
      safetyAssessment: assessRecoverySafety(values),
      notes: values.notes.trim(),
      source: "manual",
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      eveningOutcome: existing?.eveningOutcome,
      eveningRecordedAt: existing?.eveningRecordedAt,
    }
    const dailyCheckIns = [checkIn, ...state.dailyCheckIns.filter((item) => item.dateKey !== checkIn.dateKey)]
    const stateWithCheckIn = { ...state, dailyCheckIns }
    const recalculatedTargets = calculateDailyTargets(state.user, state.providers, state.settings, state.healthDailySummaries, dailyCheckIns)
    const decision = buildDailyDecision(stateWithCheckIn, stats, recalculatedTargets, checkIn)
    dispatch({ type: "submitDailyCheckIn", checkIn, decision })
    captureProductEvent("checkin_completed", { updated: Boolean(existing), locale, safety: checkIn.safetyAssessment?.disposition ?? "clear" })
    onClose()
  }

  return (
    <BottomSheet open={open} title={t(locale, "checkInTitle")} onClose={onClose}>
      <RecoveryCheckInFlow locale={locale} initial={initial} onCancel={onClose} onSave={submit} />
    </BottomSheet>
  )
}
