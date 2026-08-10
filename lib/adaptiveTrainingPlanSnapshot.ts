import "server-only"

import {
  parseAdaptiveTrainingPlanSnapshot,
  type AdaptiveTrainingPlanSnapshot,
} from "@kryvio/core"

export function adaptiveTrainingPlanSnapshotFromValue(value: unknown): AdaptiveTrainingPlanSnapshot {
  const snapshot = parseAdaptiveTrainingPlanSnapshot(value)
  if (!snapshot) throw new Error("invalid_training_plan_snapshot")
  return snapshot
}
