import {
  ADAPTIVE_TRAINING_POLICY_VERSION,
  type AdaptiveTrainingPlanSnapshot,
  type AdaptiveTrainingSession,
  type ExercisePrescription,
  type ExerciseRole,
  type TrainingSessionFocus,
} from "./adaptive-plan-contract"
import type { NutritionPhase } from "./nutrition-phase"
import type { TrainingEquipment, TrainingExperience } from "./training-contracts"
import type {
  TrainingMovementPattern,
  TrainingMusclePriority,
  TrainingProfile,
} from "./training-profile"

export { ADAPTIVE_TRAINING_POLICY_VERSION } from "./adaptive-plan-contract"
export type {
  AdaptiveTrainingPlanSnapshot,
  AdaptiveTrainingSession,
  EffortCue,
  ExercisePrescription,
  ExerciseRole,
  TrainingSessionFocus,
} from "./adaptive-plan-contract"
export type { NutritionPhase } from "./nutrition-phase"

export type TrainingPlanSplit = "full_body" | "upper_lower" | "push_pull_legs" | "hybrid" | "endurance"
export type TrainingPlanConfidence = "starting_estimate" | "profile_based" | "history_informed"

export interface AdaptiveTrainingPlan extends AdaptiveTrainingPlanSnapshot {
  profilePolicyVersion: TrainingProfile["policyVersion"]
  split: TrainingPlanSplit
  sessionsPerWeek: number
  weeklyVolumeBudget: Record<Exclude<TrainingMusclePriority, "balanced">, number>
  intensityDistribution: { strength: number; hypertrophy: number; endurance: number; recovery: number }
  progressionModel: "double_progression" | "simple_quality" | "performance_progression"
  confidence: TrainingPlanConfidence
  why: string[]
  warnings: Array<"equipment_gap" | "low_data_confidence" | "review_recommended">
  usedInputs: string[]
  previousPlanVersion: number | null
}

export interface AdaptiveTrainingContext {
  nutrition: {
    phase: NutritionPhase
    confidence: "low" | "medium" | "high"
    deficitKcal?: number | null
  }
  history: {
    reliableSessions: number
    performanceTrend: "improving" | "stable" | "declining" | "unknown"
    adherence: number | null
    repeatedRecoveryConcern: boolean
  }
  generatedAt: string
  currentPlanVersion?: number
}

export interface SessionAdaptationInput {
  session: AdaptiveTrainingSession
  readinessPresentation: "normal" | "slightly_reduced" | "recovery_focused" | "not_enough_data"
  soreness: Array<{ muscle: Exclude<TrainingMusclePriority, "balanced">; severity: number }>
  pain: Array<{ movementPattern: TrainingMovementPattern; severity: number; warningSign: boolean }>
}

export interface SessionAdaptation {
  state: SessionAdaptationInput["readinessPresentation"] | "review_required"
  originalSessionId: string
  adjustedSession: AdaptiveTrainingSession
  changes: Array<{ type: "set_reduction" | "rir_increase" | "rest_increase" | "movement_omitted"; exerciseId: string; before: number | string; after: number | string; reason: "readiness" | "soreness" | "pain" }>
  reasons: Array<"low_recovery" | "local_soreness" | "movement_concern" | "insufficient_data" | "no_change_needed">
  reversible: true
  confirmationRequired: boolean
  permanentPlanChanged: false
}

export interface ProgressionInput {
  role: ExerciseRole
  currentLoadKg: number | null
  targetRepRange: { minimum: number; maximum: number }
  targetRir: number
  workingSets: Array<{ completed: boolean; reps: number; rir: number | null; technique: "controlled" | "uncertain" | "compromised" }>
  qualifyingSessions: number
}

export interface ProgressionDecision {
  action: "increase_load" | "add_repetition" | "hold" | "review"
  suggestedLoadKg: number | null
  reason: "upper_range_repeated" | "range_not_complete" | "technique_not_confirmed" | "effort_too_high" | "insufficient_history"
  usesOneRepMax: false
}

export interface TrainingPlanDiff {
  splitChanged: boolean
  sessionsChanged: number
  durationDeltaMin: number
  weeklySetDelta: number
  affectedSessionIds: string[]
  confirmationRequired: true
}

type Muscle = Exclude<TrainingMusclePriority, "balanced">

type CatalogExercise = Omit<ExercisePrescription, "id" | "sets" | "repRange" | "rirTarget" | "effortCue" | "restSeconds" | "optional"> & {
  compatibleEquipment: TrainingEquipment[]
}

const MUSCLES: Muscle[] = ["chest", "back", "shoulders", "arms", "quads", "hamstrings", "glutes", "calves", "core"]

const EXERCISES: CatalogExercise[] = [
  catalog("barbell_bench_press", "horizontal_push", "chest", "primary_compound", "full_gym", ["full_gym"]),
  catalog("dumbbell_bench_press", "horizontal_push", "chest", "primary_compound", "dumbbells", ["full_gym", "home_gym", "dumbbells"]),
  catalog("incline_push_up", "horizontal_push", "chest", "secondary_compound", "bodyweight", ["full_gym", "home_gym", "dumbbells", "bands", "bodyweight", "outdoor"]),
  catalog("seated_cable_row", "horizontal_pull", "back", "primary_compound", "full_gym", ["full_gym"]),
  catalog("one_arm_dumbbell_row", "horizontal_pull", "back", "primary_compound", "dumbbells", ["full_gym", "home_gym", "dumbbells"]),
  catalog("band_row", "horizontal_pull", "back", "secondary_compound", "bands", ["bands", "home_gym"]),
  catalog("machine_shoulder_press", "vertical_push", "shoulders", "secondary_compound", "full_gym", ["full_gym"]),
  catalog("dumbbell_shoulder_press", "vertical_push", "shoulders", "secondary_compound", "dumbbells", ["full_gym", "home_gym", "dumbbells"]),
  catalog("pike_push_up", "vertical_push", "shoulders", "secondary_compound", "bodyweight", ["bodyweight", "outdoor"]),
  catalog("lat_pulldown", "vertical_pull", "back", "primary_compound", "full_gym", ["full_gym"]),
  catalog("assisted_pull_up", "vertical_pull", "back", "primary_compound", "bodyweight", ["full_gym", "home_gym", "bodyweight", "outdoor"]),
  catalog("band_pulldown", "vertical_pull", "back", "secondary_compound", "bands", ["bands", "home_gym"]),
  catalog("leg_press", "squat", "quads", "primary_compound", "full_gym", ["full_gym"]),
  catalog("goblet_squat", "squat", "quads", "primary_compound", "dumbbells", ["full_gym", "home_gym", "dumbbells"]),
  catalog("box_squat", "squat", "quads", "primary_compound", "bodyweight", ["bodyweight", "bands", "outdoor"]),
  catalog("romanian_deadlift", "hinge", "hamstrings", "primary_compound", "dumbbells", ["full_gym", "home_gym", "dumbbells"]),
  catalog("cable_pull_through", "hinge", "glutes", "secondary_compound", "full_gym", ["full_gym"]),
  catalog("bodyweight_hip_hinge", "hinge", "hamstrings", "secondary_compound", "bodyweight", ["bodyweight", "bands", "outdoor"]),
  catalog("split_squat", "unilateral", "quads", "secondary_compound", "bodyweight", ["full_gym", "home_gym", "dumbbells", "bodyweight"]),
  catalog("step_up", "unilateral", "glutes", "secondary_compound", "bodyweight", ["full_gym", "home_gym", "dumbbells", "bodyweight", "outdoor"]),
  catalog("leg_curl", "knee_flexion", "hamstrings", "isolation", "full_gym", ["full_gym"]),
  catalog("band_leg_curl", "knee_flexion", "hamstrings", "isolation", "bands", ["bands", "home_gym"]),
  catalog("standing_calf_raise", "calf_raise", "calves", "isolation", "bodyweight", ["full_gym", "home_gym", "dumbbells", "bodyweight", "outdoor"]),
  catalog("cable_lateral_raise", "vertical_push", "shoulders", "isolation", "full_gym", ["full_gym"]),
  catalog("dumbbell_lateral_raise", "vertical_push", "shoulders", "isolation", "dumbbells", ["full_gym", "home_gym", "dumbbells"]),
  catalog("biceps_curl", "horizontal_pull", "arms", "isolation", "dumbbells", ["full_gym", "home_gym", "dumbbells", "bands"]),
  catalog("triceps_extension", "horizontal_push", "arms", "isolation", "bands", ["full_gym", "home_gym", "dumbbells", "bands"]),
  catalog("dead_bug", "core", "core", "accessory", "bodyweight", ["full_gym", "home_gym", "dumbbells", "bands", "bodyweight", "outdoor"]),
]

export function buildAdaptiveTrainingPlan(profile: TrainingProfile, context: AdaptiveTrainingContext): AdaptiveTrainingPlan {
  const split = resolveSplit(profile)
  const budget = weeklyVolumeBudget(profile, context)
  const warnings: AdaptiveTrainingPlan["warnings"] = []
  if (context.history.reliableSessions < 3) warnings.push("low_data_confidence")
  if (shouldReviewPlan(context)) warnings.push("review_recommended")
  const specs = sessionSpecs(split, profile.sessionsPerWeek)
  const sessions = specs.map((spec, index) => buildSession(profile, spec, index, budget))
  if (sessions.some((session) => session.cardio === null && session.exercises.length < 3)) warnings.push("equipment_gap")
  const uniqueWarnings = [...new Set(warnings)]
  return {
    id: `training-plan-${profile.accountId}-${profile.requestId}`,
    version: Math.max(1, Math.floor(context.currentPlanVersion ?? 0) + 1),
    policyVersion: ADAPTIVE_TRAINING_POLICY_VERSION,
    profilePolicyVersion: profile.policyVersion,
    split,
    sessionsPerWeek: sessions.length,
    sessions,
    weeklyVolumeBudget: budget,
    intensityDistribution: intensityDistribution(profile, split),
    progressionModel: profile.progressionPreference === "simple" ? "simple_quality" : profile.progressionPreference === "performance_focused" ? "performance_progression" : "double_progression",
    nutritionPhase: context.nutrition.phase,
    confidence: context.history.reliableSessions >= 8 && context.history.adherence != null ? "history_informed" : context.history.reliableSessions >= 3 ? "profile_based" : "starting_estimate",
    why: planReasons(profile, context, split),
    warnings: uniqueWarnings,
    usedInputs: ["training_goal", "experience", "realistic_schedule", "session_duration", "equipment", "muscle_priorities", "movement_exclusions", "nutrition_phase", ...(context.history.reliableSessions >= 3 ? ["training_history"] : [])],
    generatedAt: context.generatedAt,
    previousPlanVersion: context.currentPlanVersion ?? null,
    automaticPermanentChanges: false,
    userConfirmationRequired: true,
  }
}

export function adaptTrainingSession(input: SessionAdaptationInput): SessionAdaptation {
  const changes: SessionAdaptation["changes"] = []
  const reasons: SessionAdaptation["reasons"] = []
  const painfulPatterns = new Set(input.pain.filter((item) => item.severity > 0).map((item) => item.movementPattern))
  const warningSign = input.pain.some((item) => item.warningSign || item.severity >= 7)
  let exercises = input.session.exercises.filter((exercise) => {
    if (!painfulPatterns.has(exercise.movementPattern)) return true
    changes.push({ type: "movement_omitted", exerciseId: exercise.id, before: exercise.movementPattern, after: "omitted", reason: "pain" })
    return false
  })
  if (painfulPatterns.size) reasons.push("movement_concern")

  const sorenessByMuscle = new Map(input.soreness.filter((item) => item.severity >= 4).map((item) => [item.muscle, item.severity]))
  exercises = exercises.map((exercise) => {
    let next = { ...exercise }
    if (sorenessByMuscle.has(exercise.primaryMuscle) && next.sets > 1) {
      const before = next.sets
      next = { ...next, sets: next.sets - 1 }
      changes.push({ type: "set_reduction", exerciseId: exercise.id, before, after: next.sets, reason: "soreness" })
      if (!reasons.includes("local_soreness")) reasons.push("local_soreness")
    }
    return next
  })

  if (input.readinessPresentation === "slightly_reduced" || input.readinessPresentation === "recovery_focused") {
    reasons.push("low_recovery")
    let optionalReductionUsed = false
    exercises = exercises.map((exercise) => {
      const next = { ...exercise }
      if (!optionalReductionUsed && exercise.optional && exercise.sets > 1) {
        const before = exercise.sets
        next.sets = exercise.sets - 1
        optionalReductionUsed = true
        changes.push({ type: "set_reduction", exerciseId: exercise.id, before, after: next.sets, reason: "readiness" })
      }
      const beforeRir = next.rirTarget
      next.rirTarget = Math.min(4, next.rirTarget + 1)
      if (next.rirTarget !== beforeRir) changes.push({ type: "rir_increase", exerciseId: exercise.id, before: beforeRir, after: next.rirTarget, reason: "readiness" })
      const beforeRest = next.restSeconds
      next.restSeconds = Math.min(300, next.restSeconds + 30)
      changes.push({ type: "rest_increase", exerciseId: exercise.id, before: beforeRest, after: next.restSeconds, reason: "readiness" })
      return next
    })
  } else if (input.readinessPresentation === "not_enough_data") {
    reasons.push("insufficient_data")
  }

  if (!reasons.length) reasons.push("no_change_needed")
  const state = warningSign || (painfulPatterns.size > 0 && exercises.length < Math.max(2, input.session.exercises.length / 2)) ? "review_required" : input.readinessPresentation
  return {
    state,
    originalSessionId: input.session.id,
    adjustedSession: { ...input.session, exercises },
    changes,
    reasons,
    reversible: true,
    confirmationRequired: changes.length > 0,
    permanentPlanChanged: false,
  }
}

export function evaluateDoubleProgression(input: ProgressionInput): ProgressionDecision {
  if (input.qualifyingSessions < 2) return { action: "hold", suggestedLoadKg: input.currentLoadKg, reason: "insufficient_history", usesOneRepMax: false }
  if (!input.workingSets.length || input.workingSets.some((set) => !set.completed || set.reps < input.targetRepRange.minimum)) {
    return { action: "hold", suggestedLoadKg: input.currentLoadKg, reason: "range_not_complete", usesOneRepMax: false }
  }
  if (input.workingSets.some((set) => set.technique !== "controlled")) return { action: "review", suggestedLoadKg: input.currentLoadKg, reason: "technique_not_confirmed", usesOneRepMax: false }
  if (input.workingSets.some((set) => set.rir == null || set.rir < input.targetRir)) return { action: "hold", suggestedLoadKg: input.currentLoadKg, reason: "effort_too_high", usesOneRepMax: false }
  const allAtTop = input.workingSets.every((set) => set.reps >= input.targetRepRange.maximum)
  if (!allAtTop || input.currentLoadKg == null) return { action: "add_repetition", suggestedLoadKg: input.currentLoadKg, reason: "range_not_complete", usesOneRepMax: false }
  const increment = input.role === "isolation" || input.role === "accessory" ? 1 : 2.5
  return { action: "increase_load", suggestedLoadKg: roundToHalf(input.currentLoadKg + increment), reason: "upper_range_repeated", usesOneRepMax: false }
}

export function shouldReviewPlan(context: AdaptiveTrainingContext) {
  return context.history.reliableSessions >= 3 && (
    context.history.performanceTrend === "declining"
    || context.history.repeatedRecoveryConcern
    || (context.history.adherence != null && context.history.adherence < 0.6)
  )
}

export function diffTrainingPlans(before: AdaptiveTrainingPlan, after: AdaptiveTrainingPlan): TrainingPlanDiff {
  const beforeSets = totalSets(before)
  const afterSets = totalSets(after)
  const changed = after.sessions.filter((session, index) => JSON.stringify(session) !== JSON.stringify(before.sessions[index])).map((session) => session.id)
  return {
    splitChanged: before.split !== after.split,
    sessionsChanged: after.sessions.length - before.sessions.length,
    durationDeltaMin: after.sessions.reduce((sum, session) => sum + session.estimatedDurationMin, 0) - before.sessions.reduce((sum, session) => sum + session.estimatedDurationMin, 0),
    weeklySetDelta: afterSets - beforeSets,
    affectedSessionIds: changed,
    confirmationRequired: true,
  }
}

export function buildPostWorkoutReview(input: {
  session: AdaptiveTrainingSession
  durationSeconds: number
  completedSets: number
  difficulty?: "comfortable" | "challenging" | "too_hard" | null
  movementConcern?: boolean
}) {
  const plannedSets = input.session.exercises.reduce((sum, exercise) => sum + exercise.sets, 0)
  const completion = plannedSets > 0 ? Math.min(1, Math.max(0, input.completedSets / plannedSets)) : input.durationSeconds > 0 ? 1 : 0
  const questions: Array<"session_feel" | "movement_to_avoid" | "duration_realistic"> = ["session_feel"]
  if (input.movementConcern) questions.push("movement_to_avoid")
  if (input.durationSeconds > input.session.estimatedDurationMin * 90 || input.durationSeconds < input.session.estimatedDurationMin * 30) questions.push("duration_realistic")
  return {
    sessionId: input.session.id,
    durationSeconds: Math.max(0, Math.floor(input.durationSeconds)),
    plannedSets,
    completedSets: Math.max(0, Math.floor(input.completedSets)),
    completion: Math.round(completion * 100) / 100,
    difficulty: input.difficulty ?? null,
    questions: questions.slice(0, 3),
    automaticPlanChange: false as const,
  }
}

function buildSession(profile: TrainingProfile, spec: SessionSpec, index: number, weeklyBudget: AdaptiveTrainingPlan["weeklyVolumeBudget"]): AdaptiveTrainingSession {
  if (spec.cardio) {
    return {
      id: `session-${index + 1}-${spec.nameKey}`,
      dayIndex: index + 1,
      preferredDay: profile.preferredDays[index] ?? null,
      nameKey: spec.nameKey,
      focus: spec.focus,
      estimatedDurationMin: profile.sessionDurationMin,
      exercises: [],
      cardio: { mode: profile.preferredStyle === "hybrid" ? "mixed" : "run", durationMin: profile.sessionDurationMin, effortCue: "easy", optional: false },
    }
  }
  const maxExercises = profile.experience === "new" ? 4 : profile.experience === "beginner" ? 5 : profile.sessionDurationMin <= 35 ? 5 : 6
  const sessionBudget = maxSessionSets(profile.sessionDurationMin, profile.volumePreference)
  const selected: ExercisePrescription[] = []
  for (const pattern of spec.patterns) {
    if (selected.length >= maxExercises || profile.movementExclusions.includes(pattern)) continue
    const entry = selectExercise(pattern, profile.equipment, selected.map((item) => item.exerciseKey))
    if (!entry) continue
    const prescription = prescribeExercise(entry, profile, spec.focus, selected.length)
    if (selected.reduce((sum, item) => sum + item.sets, 0) + prescription.sets > sessionBudget) {
      if (prescription.optional) continue
      const remaining = sessionBudget - selected.reduce((sum, item) => sum + item.sets, 0)
      if (remaining < 1) continue
      prescription.sets = remaining
    }
    if (prescription.sets > 0) selected.push({ ...prescription, id: `session-${index + 1}-${entry.exerciseKey}` })
  }
  applyPriorityVolume(selected, profile.musclePriorities, sessionBudget, weeklyBudget)
  return {
    id: `session-${index + 1}-${spec.nameKey}`,
    dayIndex: index + 1,
    preferredDay: profile.preferredDays[index] ?? null,
    nameKey: spec.nameKey,
    focus: spec.focus,
    estimatedDurationMin: profile.sessionDurationMin,
    exercises: selected,
    cardio: null,
  }
}

function prescribeExercise(entry: CatalogExercise, profile: TrainingProfile, focus: TrainingSessionFocus, position: number): ExercisePrescription {
  const novice = profile.experience === "new" || profile.experience === "beginner"
  const strength = focus === "strength" || profile.primaryGoal === "get_stronger"
  const isolation = entry.role === "isolation" || entry.role === "accessory"
  const sets = isolation ? (profile.volumePreference === "short_focused" ? 1 : 2) : novice ? 2 : strength && position < 2 ? 4 : 3
  const repRange = strength && !isolation ? { minimum: 3, maximum: 6 } : isolation ? { minimum: 10, maximum: 20 } : { minimum: 6, maximum: 12 }
  const rirTarget = novice ? 3 : isolation ? 2 : strength ? 2 : 2
  return {
    id: entry.exerciseKey,
    exerciseKey: entry.exerciseKey,
    movementPattern: entry.movementPattern,
    primaryMuscle: entry.primaryMuscle,
    role: entry.role,
    equipment: entry.equipment,
    sets,
    repRange,
    rirTarget,
    effortCue: novice ? "challenging" : strength ? "challenging" : isolation ? "very_challenging" : "challenging",
    restSeconds: strength && !isolation ? 180 : isolation ? 75 : 120,
    optional: isolation || position >= 4,
  }
}

function weeklyVolumeBudget(profile: TrainingProfile, context: AdaptiveTrainingContext): AdaptiveTrainingPlan["weeklyVolumeBudget"] {
  const baseByExperience: Record<TrainingExperience, number> = { new: 6, beginner: 8, intermediate: 10, advanced: 12 }
  const base = baseByExperience[profile.experience]
  const goalBonus = profile.primaryGoal === "build_muscle" ? 2 : profile.primaryGoal === "recomposition" ? 1 : 0
  const repeatedReduction = shouldReviewPlan(context) && (context.history.performanceTrend === "declining" || context.history.repeatedRecoveryConcern) ? 2 : 0
  const deficitReduction = context.nutrition.phase === "deficit" && context.nutrition.confidence !== "low" && repeatedReduction > 0 ? 1 : 0
  const result = Object.fromEntries(MUSCLES.map((muscle) => {
    const priority = profile.musclePriorities.includes(muscle) ? 2 : 0
    const value = clamp(base + goalBonus + priority - repeatedReduction - deficitReduction, 4, 16)
    return [muscle, value]
  })) as AdaptiveTrainingPlan["weeklyVolumeBudget"]
  return result
}

function resolveSplit(profile: TrainingProfile): TrainingPlanSplit {
  if (profile.preferredStyle === "running_endurance") return "endurance"
  if (profile.preferredStyle === "hybrid" || profile.primaryGoal === "sport_performance") return "hybrid"
  if (profile.sessionsPerWeek <= 3 || profile.preferredStyle === "full_body") return "full_body"
  if (profile.preferredStyle === "push_pull_legs") return "push_pull_legs"
  return "upper_lower"
}

type SessionSpec = { nameKey: AdaptiveTrainingSession["nameKey"]; focus: TrainingSessionFocus; patterns: TrainingMovementPattern[]; cardio?: boolean }

function sessionSpecs(split: TrainingPlanSplit, count: number): SessionSpec[] {
  const fullA: SessionSpec = { nameKey: "full_body_a", focus: "foundation", patterns: ["squat", "horizontal_push", "horizontal_pull", "hinge", "vertical_pull", "core"] }
  const fullB: SessionSpec = { nameKey: "full_body_b", focus: "hypertrophy", patterns: ["hinge", "vertical_push", "vertical_pull", "unilateral", "horizontal_push", "calf_raise"] }
  if (split === "endurance") return Array.from({ length: count }, (_, index) => ({ nameKey: "endurance", focus: index === count - 1 ? "endurance" : "foundation", patterns: [], cardio: true }))
  if (split === "hybrid") return Array.from({ length: count }, (_, index) => index % 2 === 0 ? (index % 4 === 0 ? fullA : fullB) : { nameKey: "endurance", focus: "endurance", patterns: [], cardio: true })
  if (split === "full_body") return Array.from({ length: count }, (_, index) => index % 2 === 0 ? fullA : fullB)
  if (split === "push_pull_legs") {
    const cycle: SessionSpec[] = [
      { nameKey: "push", focus: "hypertrophy", patterns: ["horizontal_push", "vertical_push", "horizontal_push", "core"] },
      { nameKey: "pull", focus: "hypertrophy", patterns: ["vertical_pull", "horizontal_pull", "hinge", "horizontal_pull"] },
      { nameKey: "legs", focus: "hypertrophy", patterns: ["squat", "hinge", "unilateral", "knee_flexion", "calf_raise", "core"] },
    ]
    return Array.from({ length: count }, (_, index) => cycle[index % cycle.length])
  }
  const upperA: SessionSpec = { nameKey: "upper_a", focus: "strength", patterns: ["horizontal_push", "horizontal_pull", "vertical_push", "vertical_pull", "horizontal_pull", "core"] }
  const lowerA: SessionSpec = { nameKey: "lower_a", focus: "strength", patterns: ["squat", "hinge", "unilateral", "knee_flexion", "calf_raise", "core"] }
  const upperB: SessionSpec = { nameKey: "upper_b", focus: "hypertrophy", patterns: ["vertical_pull", "horizontal_push", "horizontal_pull", "vertical_push", "horizontal_push", "horizontal_pull"] }
  const lowerB: SessionSpec = { nameKey: "lower_b", focus: "hypertrophy", patterns: ["hinge", "squat", "unilateral", "knee_flexion", "calf_raise", "core"] }
  const cycle = [upperA, lowerA, upperB, lowerB]
  return Array.from({ length: count }, (_, index) => cycle[index % cycle.length])
}

function planReasons(profile: TrainingProfile, context: AdaptiveTrainingContext, split: TrainingPlanSplit) {
  const reasons = [`sessions:${profile.sessionsPerWeek}`, `equipment:${profile.equipment.join(",")}`, `goal:${profile.primaryGoal}`, `experience:${profile.experience}`, `split:${split}`]
  if (!profile.musclePriorities.includes("balanced")) reasons.push(`priority:${profile.musclePriorities.join(",")}`)
  if (context.nutrition.phase !== "unknown") reasons.push(`nutrition_phase:${context.nutrition.phase}`)
  if (shouldReviewPlan(context)) reasons.push("review:repeated_evidence")
  return reasons
}

function intensityDistribution(profile: TrainingProfile, split: TrainingPlanSplit) {
  if (split === "endurance") return { strength: 0, hypertrophy: 0, endurance: 90, recovery: 10 }
  if (split === "hybrid") return { strength: 30, hypertrophy: 25, endurance: 35, recovery: 10 }
  if (profile.primaryGoal === "get_stronger") return { strength: 55, hypertrophy: 35, endurance: 0, recovery: 10 }
  return { strength: 25, hypertrophy: 65, endurance: 0, recovery: 10 }
}

function selectExercise(pattern: TrainingMovementPattern, equipment: TrainingEquipment[], used: string[]) {
  return EXERCISES.find((item) => item.movementPattern === pattern && !used.includes(item.exerciseKey) && item.compatibleEquipment.some((value) => equipment.includes(value))) ?? null
}

function applyPriorityVolume(exercises: ExercisePrescription[], priorities: TrainingMusclePriority[], sessionBudget: number, weeklyBudget: AdaptiveTrainingPlan["weeklyVolumeBudget"]) {
  if (priorities.includes("balanced")) return
  let currentSets = exercises.reduce((sum, exercise) => sum + exercise.sets, 0)
  for (const priority of priorities.slice(0, 2)) {
    if (priority === "balanced") continue
    const exercise = exercises.find((item) => item.primaryMuscle === priority)
    if (!exercise || exercise.sets >= 4 || currentSets >= sessionBudget || weeklyBudget[priority] <= 4) continue
    exercise.sets += 1
    currentSets += 1
  }
}

function maxSessionSets(durationMin: number, preference: TrainingProfile["volumePreference"]) {
  const base = durationMin <= 30 ? 10 : durationMin <= 45 ? 14 : durationMin <= 60 ? 18 : durationMin <= 75 ? 22 : 26
  return clamp(base + (preference === "longer_volume" ? 2 : preference === "short_focused" ? -2 : 0), 8, 28)
}

function catalog(exerciseKey: string, movementPattern: TrainingMovementPattern, primaryMuscle: Muscle, role: ExerciseRole, equipment: TrainingEquipment, compatibleEquipment: TrainingEquipment[]): CatalogExercise {
  return { exerciseKey, movementPattern, primaryMuscle, role, equipment, compatibleEquipment }
}

function totalSets(plan: AdaptiveTrainingPlan) { return plan.sessions.flatMap((session) => session.exercises).reduce((sum, exercise) => sum + exercise.sets, 0) }
function roundToHalf(value: number) { return Math.round(value * 2) / 2 }
function clamp(value: number, minimum: number, maximum: number) { return Math.min(maximum, Math.max(minimum, value)) }
