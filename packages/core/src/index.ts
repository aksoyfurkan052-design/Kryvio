export * from "./contracts"
export * from "./locale"
export * from "./beta"
export * from "./offline-queue"
export * from "./product"
export * from "./auth"
export * from "./nutrition"
export * from "./personalization"
export * from "./health"
export * from "./supplements"
export * from "./expenditure"
export * from "./body-composition"
export * from "./recovery-safety"
export * from "./analytics"
export * from "./format"
export * from "./entitlements"
export * from "./intelligence"
export * from "./billing"
export * from "./trust"
export * from "./workout-builder"
export * from "./state-command"
export * from "./product-truth"
export * from "./day-key"
export * from "./legal"
export * from "./onboarding-resume"
export * from "./coach-action"
export * from "./nutrition-phase"
export * from "./training-profile"
export { deriveTrainingProfileFromOnboarding, parseTrainingOnboardingSnapshot } from "./training-profile-adapter"
export type { TrainingOnboardingSnapshot } from "./training-profile-adapter"
export {
  adaptTrainingSession,
  buildAdaptiveTrainingPlan,
  buildPostWorkoutReview,
  diffTrainingPlans,
  evaluateDoubleProgression,
  shouldReviewPlan,
} from "./adaptive-training"
export type {
  AdaptiveTrainingPlan,
  AdaptiveTrainingContext,
  ProgressionDecision,
  ProgressionInput,
  SessionAdaptation,
  SessionAdaptationInput,
  TrainingPlanConfidence,
  TrainingPlanDiff,
  TrainingPlanSplit,
} from "./adaptive-training"
export * from "./intelligence-contracts"
export * from "./intelligence-offline"
export * from "./knowledge-intelligence"
export * from "./personal-memory"
export * from "./exercise-intelligence"
export {
  EXERCISE_RESPONSE_PROFILE_VERSION,
  PROGRESSION_POLICY_VERSION,
  buildExerciseResponseProfile,
  generateProgressionDecision,
} from "./progression-engine"
export type {
  ExercisePrescription as ProgressionExercisePrescription,
  ExerciseResponseProfile,
  GenerateProgressionDecisionInput,
  ProgressionCandidateType,
  ProgressionDecision as IntelligenceProgressionDecision,
  ProgressionOutcomeObservation,
} from "./progression-engine"
export * from "./intelligence-v1"
export * from "./decision-engine"
export * from "./model-policy-registry"
export * from "./training-contracts"
export * from "./adaptive-plan-contract"
export * from "./training-adaptation-event"
export * from "./outcome-learning"
export * from "./intelligence-materialization"
