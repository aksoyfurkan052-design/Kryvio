import type { HealthSignalState, RankedRecommendation, SignalKey } from "@kryvio/core"

const signalOrder: Record<HealthSignalState["key"], number> = {
  sleep: 0,
  hrv: 1,
  restingHeartRate: 2,
  steps: 3,
  activeEnergy: 4,
  workouts: 5,
  weight: 6,
}

const statusOrder: Record<HealthSignalState["status"], number> = {
  permission_required: 0,
  error: 1,
  stale: 2,
  missing: 3,
  current: 4,
}

export function prioritizeTodaySignals(signals: HealthSignalState[], primaryCount = 3, recommendation?: RankedRecommendation | null) {
  const related = new Set<SignalKey>([
    ...(recommendation?.evidence.map((item) => item.signal) ?? []),
    ...(recommendation?.missingSignals ?? []),
  ])
  const sorted = [...signals].sort((left, right) => {
    const leftRelated = related.has(recommendationSignalKey(left.key)) ? 0 : 1
    const rightRelated = related.has(recommendationSignalKey(right.key)) ? 0 : 1
    if (leftRelated !== rightRelated) return leftRelated - rightRelated
    const statusDifference = statusOrder[left.status] - statusOrder[right.status]
    if (statusDifference !== 0) return statusDifference
    return signalOrder[left.key] - signalOrder[right.key]
  })
  const count = Math.max(0, Math.min(sorted.length, Math.round(primaryCount)))
  return { primary: sorted.slice(0, count), secondary: sorted.slice(count) }
}

function recommendationSignalKey(key: HealthSignalState["key"]): SignalKey {
  return key === "workouts" ? "trainingLoad" : key
}
