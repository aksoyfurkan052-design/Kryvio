import type { BetaAccess, BodyConcern, BodyRegion, FoodAssumption as SharedFoodAssumption, FoodComponent as SharedFoodComponent, FoodComponentEvidence as SharedFoodComponentEvidence, FoodComponentRole as SharedFoodComponentRole, FoodVisual as SharedFoodVisual, MealCompositionInsight as SharedMealCompositionInsight, NutrientProfile, RecoverySafetyAssessment, SupportedLocale, UrgentRecoverySignal } from "@kryvio/core";
import type { VerifiedFoodDisplayAlias } from "./foodDisplayPolicy";

export type FoodVisual = SharedFoodVisual;
export type FoodComponentEvidence = SharedFoodComponentEvidence;
export type FoodComponentRole = SharedFoodComponentRole;
export type FoodComponent = SharedFoodComponent;
export type FoodAssumption = SharedFoodAssumption;
export type MealCompositionInsight = SharedMealCompositionInsight;

export type Locale = SupportedLocale;
export type FitnessGoal =
  "Fettabbau" | "Muskelaufbau" | "Recomp" | "Performance" | "Gewicht halten";
export type PlanTier = "free" | "pro" | "ultra";
export type ProviderId =
  | "garmin"
  | "apple"
  | "google"
  | "samsung"
  | "fitbit"
  | "huawei"
  | "whoop"
  | "polar";
export type MealType = "Frühstück" | "Mittagessen" | "Abendessen" | "Snacks";
export type Sex = "male" | "female" | "other";
export type ActivityLevel = "low" | "medium" | "high" | "athlete";
export type DeveloperAccess = "locked" | "creator";
export type TrainingSplit =
  | "Full Body"
  | "Push Pull Legs"
  | "Upper Lower"
  | "Strength"
  | "Hybrid"
  | "Home";
export type EquipmentAccess =
  "Gym" | "Home" | "Dumbbells" | "Bodyweight" | "Mixed";
export type DietPreference =
  "normal" | "halal" | "vegetarian" | "vegan" | "highProtein" | "custom";
export type FoodSource =
  "manual" | "barcode" | "search" | "favorite" | "quick_add" | "ai_scan";
export type RewardType =
  "xp" | "barcode_credits" | "ai_scan_credits" | "premium_trial_days";
export type ScanType = "barcode" | "ai_food";
export type FoodDataSource = "recent" | "local" | "open_food_facts" | "usda";
export type FoodResultGroup = "recent" | "staples" | "brands";

export interface FoodSearchResult {
  id: string;
  name: string;
  brand?: string;
  imageUrl?: string;
  barcode?: string;
  servingGrams: number;
  servingLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  salt: number;
  source: FoodDataSource;
  group: FoodResultGroup;
  sourceLabel: string;
  dataAge?: string;
  quality: "verified" | "good" | "limited";
  country?: string;
  micros?: Partial<MicroNutrients>;
  availableNutrients?: string[];
  nutrientProfile?: NutrientProfile;
  referenceToken?: string;
  visual?: FoodVisual;
  verifiedDisplayAlias?: VerifiedFoodDisplayAlias;
}

export type ScanFlowState =
  | "idle"
  | "requesting_permission"
  | "detecting"
  | "captured"
  | "looking_up"
  | "analyzing"
  | "review"
  | "error";

export interface UserProfile {
  name: string;
  email: string;
  creatorEmail: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  trainingExperienceMonths: number;
  trainingDaysPerWeek: number;
  preferredSplit: TrainingSplit;
  equipmentAccess: EquipmentAccess;
  injuries: string;
  sleepGoalHours: number;
  dietPreference: DietPreference;
  foodDislikes: string;
  foodAllergies: string[];
  goal: FitnessGoal;
  goalDetail: string;
  goalDeadlineWeeks: number;
  caloriesTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  waterTarget: number;
  stepsTarget: number;
  plan: PlanTier;
  level: number;
  xp: number;
  streak: number;
  streakMealsToday: number;
  lastMealLogDate: string;
  aura: number;
  locale: Locale;
  onboardingDone: boolean;
  developerAccess: DeveloperAccess;
}

export interface FoodEntry {
  id: string;
  meal: MealType;
  name: string;
  brand?: string;
  barcode?: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  salt: number;
  micros: MicroNutrients;
  favorite?: boolean;
  source: FoodSource;
  createdAt: string;
  nutrientProfile?: NutrientProfile;
}

export interface MicroNutrients {
  vitaminD: number;
  vitaminB12: number;
  iron: number;
  magnesium: number;
  calcium: number;
  potassium: number;
  zinc: number;
  omega3: number;
}

export interface ExerciseSet {
  id: string;
  weight: number;
  reps: number;
  rpe: number;
  done: boolean;
}
export interface Exercise {
  id: string;
  name: string;
  muscle: string;
  equipment: string;
  sets: ExerciseSet[];
  prKg: number;
}
export interface WorkoutSession {
  id: string;
  name: string;
  type:
    | "Push"
    | "Pull"
    | "Legs"
    | "Full Body"
    | "Upper"
    | "Lower"
    | "Cardio"
    | "Mobility";
  durationMin: number;
  progress: number;
  exercises: Exercise[];
  completed: boolean;
  createdAt: string;
  templateId?: string;
  status?: WorkoutSessionStatus;
  activityType?: ActivityType;
  startedAt?: string;
  pausedAt?: string;
  endedAt?: string;
  elapsedSeconds?: number;
  metrics?: ActivityMetrics;
  recoverySnapshot?: Record<string, unknown>;
  source?: "manual" | "template" | "onboarding" | "health_connect" | "healthkit";
}

export type ActivityType = "strength" | "run" | "ride" | "mobility" | "cardio";
export type WorkoutSessionStatus = "planned" | "active" | "paused" | "completed" | "canceled";

export interface ActivityMetrics {
  durationSeconds: number;
  distanceKm?: number;
  averageHeartRate?: number;
  calories?: number;
  perceivedExertion?: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  activityType: ActivityType;
  type: WorkoutSession["type"];
  durationMin: number;
  exercises: Exercise[];
  favorite: boolean;
  source: "user" | "onboarding" | "kryvio";
  createdAt: string;
  updatedAt: string;
}

export type HealthPermissionState = "unavailable" | "not_requested" | "partial" | "granted" | "denied";

export interface HealthSyncResult {
  synced: number;
  queued: number;
  permissionState: HealthPermissionState;
  error?: "upgrade_required" | "offline" | "sync_failed";
}
export interface ExerciseStandard {
  exercise: string;
  unit: "kg";
  copper: number;
  bronze: number;
  silver: number;
  gold: number;
  diamond: number;
  champion: number;
  ageNote: string;
}
export interface Friend {
  id: string;
  name: string;
  level: number;
  streak: number;
  steps: number;
  aura: string;
}

export interface Challenge {
  id: string;
  key?: string;
  title: string;
  goal: string;
  type?: "daily" | "weekly" | "monthly" | "starter";
  target?: number;
  progress: number;
  rewardXp: number;
  rewardType?: RewardType;
  rewardAmount?: number;
  completed?: boolean;
  claimed?: boolean;
}

export interface RewardWallet {
  barcodeScanCredits: number;
  aiScanCredits: number;
  premiumTrialDays: number;
  xp: number;
  level: number;
  streakDays: number;
  updatedAt: string;
}

export interface HealthProvider {
  id: ProviderId;
  name: string;
  short: string;
  connected: boolean;
  selected: boolean;
  status: "demo" | "live-ready" | "native-needed" | "partner-api";
  steps: number;
  sleepHours: number;
  sleepDeepHours: number;
  sleepRemHours: number;
  sleepScore: number;
  stress: number;
  bodyBattery: number;
  activeCalories: number;
  hrv: number;
  restingHeartRate: number;
  lastSync: string;
}

export interface Settings {
  locale: Locale;
  theme: "dark" | "system";
  adaptiveNutrition: boolean;
  wearableSync: boolean;
  macroAutoAdjust: boolean;
  microTracking: boolean;
  vibration: boolean;
  sound: boolean;
  dopamineMode: "clean" | "balanced" | "max";
  communityVisible: boolean;
  allowFriendRequests: boolean;
  compactMobileMode: boolean;
  developerModeButton: boolean;
  showScanCredits: boolean;
  rewardAnimations: boolean;
  calorieUnit: "kcal";
  weightUnit: "kg";
  halal: boolean;
  noPork: boolean;
  allergies: string;
  restTimerSeconds: number;
  autoProgression: boolean;
  rpeTracking: boolean;
  syncSource: ProviderId | "none";
  demoHealthData: boolean;
  morningBriefingEnabled: boolean;
  morningBriefingTime: string;
}

export interface AiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}
export interface ToastEvent {
  id: string;
  title: string;
  body: string;
  xp: number;
  kind: "meal" | "workout" | "level" | "sync" | "friend" | "reward";
}

export interface DailyCheckIn {
  id: string;
  dateKey: string;
  sleepHours: number;
  energy: number;
  stress: number;
  soreness: number;
  sleepQuality?: number;
  sleepRegularity?: number;
  bodyConcerns?: BodyConcern[];
  urgentSignals?: UrgentRecoverySignal[];
  safetyAssessment?: RecoverySafetyAssessment;
  notes: string;
  source: "manual";
  createdAt: string;
  eveningOutcome?: "followed" | "adjusted" | "missed";
  eveningRecordedAt?: string;
}

export type HealthSource =
  "healthkit" | "health_connect" | "manual" | "provider";
export type HrvMethod = "sdnn" | "rmssd" | "unknown";

export interface HealthDailySummary {
  id: string;
  dateKey: string;
  source: HealthSource;
  timezone: string;
  steps: number;
  activeEnergyKcal: number;
  sleepMinutes: number;
  deepSleepMinutes: number;
  remSleepMinutes: number;
  hrvMs: number | null;
  hrvMethod: HrvMethod;
  restingHeartRate: number | null;
  workoutLoad: number;
  coverage: number;
  sourceUpdatedAt: string;
  createdAt: string;
}

export interface RecoveryState {
  dateKey: string;
  readiness: number | null;
  readinessRange: { low: number; high: number } | null;
  confidence: number;
  confidenceLevel: "low" | "medium" | "high";
  band: "recovery" | "balanced" | "ready";
  carryover: number;
  tomorrowForecast: number | null;
  forecastRange: { low: number; high: number } | null;
  inputCoverage: number;
  freshness: "current" | "aging" | "stale" | "missing";
  insufficientData: boolean;
  personalized: boolean;
  baselineDays: number;
  dataAgeHours: number | null;
  reasons: string[];
  missingSignals: Array<"sleep" | "hrv" | "restingHeartRate" | "energy" | "stress" | "soreness">;
  signalScores: Partial<
    Record<
      "sleep" | "hrv" | "restingHeartRate" | "energy" | "stress" | "soreness",
      number
    >
  >;
  algorithmVersion: "recovery-v2";
}

export type FoodClarificationType = "portion_size" | "total_weight" | "hidden_ingredients";

export interface FoodClarification {
  type: FoodClarificationType;
  question: string;
  options: string[];
}

export interface NutritionReference {
  sourceFoodId: string;
  source: FoodDataSource;
  sourceLabel: string;
  quality: "verified" | "good" | "limited";
  per100g: Pick<FoodSearchResult, "calories" | "protein" | "carbs" | "fat" | "fiber" | "sugar" | "salt">;
  micros?: Partial<MicroNutrients>;
  availableNutrients?: string[];
  nutrientProfile?: NutrientProfile;
  referenceToken?: string;
  visual?: FoodVisual;
}

export interface FoodScanItemV2 {
  name: string;
  canonicalName?: string;
  estimatedGrams: number;
  gramsRange: { low: number; high: number };
  portionConfidence: number;
  confidence: number;
  hiddenIngredientsLikely: boolean;
  uncertaintyReasons: string[];
  reference?: NutritionReference;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  referenceToken?: string;
  visual?: FoodVisual;
  componentId?: string;
  evidence?: FoodComponentEvidence;
  role?: FoodComponentRole;
}

export interface FoodScanResultV2 {
  items: FoodScanItemV2[];
  summary: string;
  warnings: string[];
  confidence: number;
  imageQuality: "good" | "dark" | "blurry" | "no_food" | "unsupported";
  needsRetake: boolean;
  clarification: FoodClarification | null;
  source: "ai" | "fallback";
  locale: Locale;
  generatedAt: string;
  fallbackReason?: string;
}

export interface FoodScanResultV3 extends FoodScanResultV2 {
  version: 3;
  dishName: string;
  components: FoodComponent[];
  assumption: FoodAssumption | null;
  compositionInsights: MealCompositionInsight[];
  visual?: FoodVisual;
}

export type MealScoreComponent = "protein" | "energy" | "fiber" | "training";

export interface MealScoreBreakdown {
  protein: number;
  energy: number;
  fiber: number;
  training: number | null;
}

export interface MealFitScore {
  score: number | null;
  scoreRange: { low: number; high: number } | null;
  confidence: number;
  referenceCoverage: number;
  breakdown: MealScoreBreakdown;
  totals: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
  gaps: { calories: number; protein: number };
  reasonKeys: string[];
}

export interface MealCoachSuggestion {
  id: string;
  label: string;
  protein: number;
  calories: number;
  route: string;
}

export interface MealCoachReview {
  id: string;
  dateKey: string;
  mealType: MealType;
  items: FoodScanItemV2[];
  score: number | null;
  scoreRange: { low: number; high: number } | null;
  confidence: number;
  referenceCoverage: number;
  breakdown: MealScoreBreakdown;
  totals: MealFitScore["totals"];
  gaps: MealFitScore["gaps"];
  headline: string;
  reasons: string[];
  suggestions: MealCoachSuggestion[];
  clarification: FoodClarification | null;
  reviewToken: string;
  source: "ai" | "fallback";
  generatedAt: string;
  dishName?: string;
  components?: FoodComponent[];
  assumption?: FoodAssumption | null;
  compositionInsights?: MealCompositionInsight[];
}

export interface CoachActionV2 {
  actionId: string;
  proposalId: string;
  title: string;
  summary: string;
  actionType: CoachActionProposal["actionType"];
  route: string;
  payload: Record<string, string | number | boolean>;
  requiresConfirmation: true;
  status?: "pending" | "proposed";
  expiresAt?: string;
  resultVersion?: number;
}

export interface AdaptiveEnergyPlan {
  baseBmr: number;
  morningTarget: number;
  currentTarget: number;
  activityAddition: number;
  maxActivityAddition: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  recovery: RecoveryState;
  source: string;
  generatedAt: string;
}

export interface Entitlement {
  plan: PlanTier;
  status: "inactive" | "pending" | "trialing" | "active" | "grace_period" | "past_due" | "on_hold" | "canceled" | "expired";
  cookbook: boolean;
  deviceSync: boolean;
  adaptiveMobility: boolean;
  aiRecipes: boolean;
  currentPeriodEnd?: string;
}

export type RecipeTag =
  | "high_protein"
  | "quick"
  | "vegetarian"
  | "vegan"
  | "halal"
  | "recovery"
  | "meal_prep";

export interface RecipePreview {
  slug: string;
  title: string;
  description: string;
  image: string;
  tags: RecipeTag[];
  minutes: number;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  illustrativeImage: boolean;
  locked: boolean;
}

export interface RecipeIngredient {
  name: string;
  amount: number;
  unit: "g" | "ml" | "piece" | "tbsp" | "tsp";
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface RecipeDetail extends RecipePreview {
  allergens: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
}

export interface UserRecipe {
  id: string;
  title: string;
  description: string;
  locale: Locale;
  servings: number;
  minutes: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  source: "manual" | "ai";
  confidence?: number;
  warnings: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UserRecipeDraft extends Omit<
  UserRecipe,
  "id" | "calories" | "protein" | "carbs" | "fat" | "createdAt" | "updatedAt"
> {
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export interface DailyDecision {
  id: string;
  dateKey: string;
  action: "nutrition" | "training" | "recovery";
  actionLabelKey: string;
  primaryAction: string;
  route: string;
  reasons: string[];
  alternatives: string[];
  readiness: number | null;
  foodGap: { calories: number; protein: number };
  workoutSuggestion: {
    name: string;
    intensity: "recovery" | "controlled" | "progress";
    durationMin: number;
    excludedBodyRegions?: BodyRegion[];
    safetyDisposition?: RecoverySafetyAssessment["disposition"];
  };
  confidence: number;
  confidenceLevel: "low" | "medium" | "high";
  sourceEvent: "bootstrap" | "check_in" | "health_sync" | "workout_completed" | "meal_changed" | "manual_recalculate";
  generatedAt: string;
  actedAt?: string;
  completedAt?: string;
  outcome?: "followed" | "adjusted" | "missed";
}

export interface CoachActionProposal {
  id: string;
  title: string;
  summary: string;
  actionType:
    "open_nutrition" | "start_workout" | "adjust_targets" | "adjust_calorie_target" | "recovery_checkin";
  route: string;
  payload: Record<string, string | number | boolean>;
  status: "pending" | "accepted" | "dismissed" | "proposed" | "confirmed" | "applied" | "undone" | "rejected" | "stale" | "failed";
  createdAt: string;
  resolvedAt?: string;
  appliedAt?: string;
  undoneAt?: string;
  resultVersion?: number;
}

export interface AppState {
  betaAccess: BetaAccess;
  user: UserProfile;
  foods: FoodEntry[];
  mealHistory: FoodEntry[];
  workouts: WorkoutSession[];
  workoutTemplates: WorkoutTemplate[];
  friends: Friend[];
  challenges: Challenge[];
  rewardWallet: RewardWallet;
  providers: HealthProvider[];
  settings: Settings;
  aiMessages: AiMessage[];
  dailyCheckIns: DailyCheckIn[];
  healthDailySummaries: HealthDailySummary[];
  dailyDecisions: DailyDecision[];
  coachActionProposals: CoachActionProposal[];
  events: ToastEvent[];
}

export interface DailyTargets {
  baseBmr: number;
  adaptiveEnergyPlan: AdaptiveEnergyPlan;
  maintenanceCalories: number;
  caloriesTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  steps: number;
  caloriesAdjustment: number;
  sleepAdjustment: number;
  activityAdjustment: number;
  stressAdjustment: number;
  recoveryScore: number | null;
  reasons: string[];
  source: string;
  macroStrategy: string;
}
