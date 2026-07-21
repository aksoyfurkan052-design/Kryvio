import type { ProductLocale, SupplementRoutineDraft } from "./contracts"

export type OnboardingGoal = "Fettabbau" | "Muskelaufbau" | "Recomp" | "Performance" | "Gewicht halten"
export type OnboardingSex = "male" | "female" | "other"
export type OnboardingActivity = "low" | "medium" | "high" | "athlete"
export type OnboardingDiet = "normal" | "halal" | "vegetarian" | "vegan" | "highProtein" | "custom"

export interface OnboardingDraft {
  version: 1
  locale: ProductLocale
  name: string
  goal: OnboardingGoal
  goalDeadlineWeeks: number
  age: number
  sex: OnboardingSex
  heightCm: number
  weightKg: number
  targetWeightKg: number
  activityLevel: OnboardingActivity
  trainingExperienceMonths: number
  trainingDaysPerWeek: number
  preferredSplit: "Full Body" | "Push Pull Legs" | "Upper Lower" | "Strength" | "Hybrid" | "Home"
  equipmentAccess: "Gym" | "Home" | "Dumbbells" | "Bodyweight" | "Mixed"
  trainingMinutes: number
  limitations: string
  sleepGoalHours: number
  bedtime: string
  wakeTime: string
  dayStructure: "sedentary" | "mixed" | "active" | "shift"
  dietPreference: OnboardingDiet
  mealsPerDay: number
  cookingMinutes: number
  foodDislikes: string
  foodAllergies: string[]
  healthDataConsent: boolean
  reminderConsent: boolean
  supplements: SupplementRoutineDraft[]
}

export interface OnboardingTargets {
  baseBmr: number
  caloriesTarget: number
  proteinTarget: number
  carbsTarget: number
  fatTarget: number
  waterTarget: number
  stepsTarget: number
}

export interface OnboardingValidation {
  valid: boolean
  firstInvalidStep: number
  invalidFields: Array<keyof OnboardingDraft>
}

const onboardingAllergies = new Set(["milk", "egg", "peanut", "tree_nuts", "soy", "gluten", "fish", "shellfish", "sesame"])
const onboardingGoals = new Set<OnboardingGoal>(["Fettabbau", "Muskelaufbau", "Recomp", "Performance", "Gewicht halten"])
const onboardingSplits = new Set<OnboardingDraft["preferredSplit"]>(["Full Body", "Push Pull Legs", "Upper Lower", "Strength", "Hybrid", "Home"])
const onboardingEquipment = new Set<OnboardingDraft["equipmentAccess"]>(["Gym", "Home", "Dumbbells", "Bodyweight", "Mixed"])
const onboardingTimes = /^([01]\d|2[0-3]):[0-5]\d$/
const onboardingUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function validateOnboardingStep(draft: OnboardingDraft, step: number): Array<keyof OnboardingDraft> {
  const invalid: Array<keyof OnboardingDraft> = []
  const require = (condition: boolean, field: keyof OnboardingDraft) => { if (!condition) invalid.push(field) }
  const inRange = (value: unknown, minimum: number, maximum: number) => typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum
  const integerInRange = (value: unknown, minimum: number, maximum: number) => Number.isInteger(value) && inRange(value, minimum, maximum)

  if (step === 0) {
    require(draft.version === 1, "version")
    require(draft.locale === "de" || draft.locale === "en" || draft.locale === "tr", "locale")
    require(typeof draft.name === "string" && draft.name.trim().length > 0 && draft.name.trim().length <= 80, "name")
    require(onboardingGoals.has(draft.goal), "goal")
    require(integerInRange(draft.goalDeadlineWeeks, 4, 104), "goalDeadlineWeeks")
    require(draft.healthDataConsent === true, "healthDataConsent")
  }
  if (step === 1) {
    require(integerInRange(draft.age, 18, 90), "age")
    require(draft.sex === "male" || draft.sex === "female" || draft.sex === "other", "sex")
    require(inRange(draft.heightCm, 120, 230), "heightCm")
    require(inRange(draft.weightKg, 35, 300), "weightKg")
    require(inRange(draft.targetWeightKg, 35, 300), "targetWeightKg")
  }
  if (step === 2) {
    require(draft.activityLevel === "low" || draft.activityLevel === "medium" || draft.activityLevel === "high" || draft.activityLevel === "athlete", "activityLevel")
    require(integerInRange(draft.trainingExperienceMonths, 0, 600), "trainingExperienceMonths")
    require(integerInRange(draft.trainingDaysPerWeek, 1, 7), "trainingDaysPerWeek")
    require(onboardingSplits.has(draft.preferredSplit), "preferredSplit")
    require(onboardingEquipment.has(draft.equipmentAccess), "equipmentAccess")
    require(integerInRange(draft.trainingMinutes, 10, 240), "trainingMinutes")
    require(typeof draft.limitations === "string" && draft.limitations.trim().length <= 500, "limitations")
  }
  if (step === 3) {
    require(inRange(draft.sleepGoalHours, 5, 12), "sleepGoalHours")
    require(onboardingTimes.test(draft.bedtime), "bedtime")
    require(onboardingTimes.test(draft.wakeTime), "wakeTime")
    require(draft.dayStructure === "sedentary" || draft.dayStructure === "mixed" || draft.dayStructure === "active" || draft.dayStructure === "shift", "dayStructure")
  }
  if (step === 4) {
    require(draft.dietPreference === "normal" || draft.dietPreference === "halal" || draft.dietPreference === "vegetarian" || draft.dietPreference === "vegan" || draft.dietPreference === "highProtein" || draft.dietPreference === "custom", "dietPreference")
    require(integerInRange(draft.mealsPerDay, 1, 8), "mealsPerDay")
    require(integerInRange(draft.cookingMinutes, 0, 180), "cookingMinutes")
    require(typeof draft.foodDislikes === "string" && draft.foodDislikes.trim().length <= 500, "foodDislikes")
    require(Array.isArray(draft.foodAllergies) && draft.foodAllergies.length <= 9 && draft.foodAllergies.every((item) => onboardingAllergies.has(item)), "foodAllergies")
  }
  if (step === 5) {
    require(typeof draft.reminderConsent === "boolean", "reminderConsent")
    require(Array.isArray(draft.supplements) && draft.supplements.length <= 10 && draft.supplements.every((item) => (
      onboardingUuid.test(item.id)
      && (item.templateKey === "creatine" || item.templateKey === "vitamin_d" || item.templateKey === "protein_powder" || item.templateKey === "custom")
      && typeof item.name === "string" && item.name.trim().length > 0 && item.name.trim().length <= 80
      && typeof item.doseAmount === "number" && item.doseAmount > 0 && item.doseAmount <= 100_000
      && (item.doseUnit === "mg" || item.doseUnit === "g" || item.doseUnit === "mcg")
      && onboardingTimes.test(item.reminderTime)
      && typeof item.reminderEnabled === "boolean"
      && typeof item.active === "boolean"
    )), "supplements")
  }
  return invalid
}

export function validateOnboardingDraft(draft: OnboardingDraft): OnboardingValidation {
  const invalidByStep = [0, 1, 2, 3, 4, 5].map((step) => validateOnboardingStep(draft, step))
  const firstInvalidStep = invalidByStep.findIndex((fields) => fields.length > 0)
  return {
    valid: firstInvalidStep === -1,
    firstInvalidStep,
    invalidFields: [...new Set(invalidByStep.flat())],
  }
}

export function hasCompleteCalibration(profile: Record<string, unknown> | null | undefined) {
  if (!profile) return false
  const completed = Boolean(profile.onboardingDone ?? profile.onboarding_done)
  const age = finite(profile.age, 0)
  const heightCm = finite(profile.heightCm ?? profile.height_cm, 0)
  const weightKg = finite(profile.weightKg ?? profile.weight_kg, 0)
  const caloriesTarget = finite(profile.caloriesTarget ?? profile.calories_target, 0)
  const proteinTarget = finite(profile.proteinTarget ?? profile.protein_target, 0)
  const trainingDays = finite(profile.trainingDaysPerWeek ?? profile.training_days_per_week, 0)
  return completed && age >= 18 && heightCm >= 120 && weightKg >= 35 && caloriesTarget >= 1_200 && proteinTarget >= 60 && trainingDays >= 1
}

export function createDefaultOnboardingDraft(locale: ProductLocale, profile: Record<string, unknown> = {}): OnboardingDraft {
  const weight = finite(profile.weightKg ?? profile.weight_kg, 75)
  return {
    version: 1,
    locale,
    name: String(profile.name || "").trim(),
    goal: goal(profile.goal),
    goalDeadlineWeeks: clamp(finite(profile.goalDeadlineWeeks ?? profile.goal_deadline_weeks, 24), 4, 104),
    age: clamp(finite(profile.age, 30), 18, 90),
    sex: sex(profile.sex),
    heightCm: clamp(finite(profile.heightCm ?? profile.height_cm, 175), 120, 230),
    weightKg: clamp(weight, 35, 300),
    targetWeightKg: clamp(finite(profile.targetWeightKg ?? profile.target_weight_kg, weight), 35, 300),
    activityLevel: activity(profile.activityLevel ?? profile.activity_level),
    trainingExperienceMonths: clamp(finite(profile.trainingExperienceMonths ?? profile.training_experience_months, 6), 0, 600),
    trainingDaysPerWeek: clamp(finite(profile.trainingDaysPerWeek ?? profile.training_days_per_week, 3), 1, 7),
    preferredSplit: split(profile.preferredSplit ?? profile.preferred_split),
    equipmentAccess: equipment(profile.equipmentAccess ?? profile.equipment_access),
    trainingMinutes: 45,
    limitations: String(profile.injuries || "").slice(0, 500),
    sleepGoalHours: clamp(finite(profile.sleepGoalHours ?? profile.sleep_goal_hours, 8), 5, 12),
    bedtime: "23:00",
    wakeTime: "07:00",
    dayStructure: "mixed",
    dietPreference: diet(profile.dietPreference ?? profile.diet_preference),
    mealsPerDay: 3,
    cookingMinutes: 30,
    foodDislikes: String(profile.foodDislikes ?? profile.food_dislikes ?? "").slice(0, 500),
    foodAllergies: Array.isArray(profile.foodAllergies ?? profile.food_allergies) ? (profile.foodAllergies ?? profile.food_allergies) as string[] : [],
    healthDataConsent: false,
    reminderConsent: false,
    supplements: [],
  }
}

export function calculateOnboardingTargets(draft: OnboardingDraft): OnboardingTargets {
  const sexOffset = draft.sex === "male" ? 5 : draft.sex === "female" ? -161 : -78
  const baseBmr = 10 * draft.weightKg + 6.25 * draft.heightCm - 5 * draft.age + sexOffset
  const activityFactor = { low: 1.2, medium: 1.45, high: 1.65, athlete: 1.8 }[draft.activityLevel]
  const goalFactor: Record<OnboardingGoal, number> = {
    Fettabbau: 0.85,
    Muskelaufbau: 1.08,
    Recomp: 0.95,
    Performance: 1.05,
    "Gewicht halten": 1,
  }
  const caloriesTarget = clamp(Math.round(baseBmr * activityFactor * goalFactor[draft.goal]), 1200, 5200)
  const proteinFactor = draft.goal === "Fettabbau" || draft.goal === "Recomp" ? 2 : draft.goal === "Gewicht halten" ? 1.6 : 1.8
  const proteinTarget = Math.round(clamp(draft.weightKg * proteinFactor, 60, 300))
  const fatTarget = Math.round(clamp(draft.weightKg * 0.8, 40, 160))
  const carbsTarget = Math.round(Math.max(50, (caloriesTarget - proteinTarget * 4 - fatTarget * 9) / 4))
  const waterTarget = Math.round(clamp(draft.weightKg * 0.035, 1.5, 6) * 10) / 10
  const stepsTarget = draft.dayStructure === "active" ? 12_000 : draft.dayStructure === "sedentary" ? 8_000 : 10_000
  return { baseBmr: Math.round(baseBmr), caloriesTarget, proteinTarget, carbsTarget, fatTarget, waterTarget, stepsTarget }
}

function finite(value: unknown, fallback: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value))
}

function goal(value: unknown): OnboardingGoal {
  return value === "Muskelaufbau" || value === "Recomp" || value === "Performance" || value === "Gewicht halten" ? value : "Fettabbau"
}

function sex(value: unknown): OnboardingSex { return value === "female" || value === "other" ? value : "male" }
function activity(value: unknown): OnboardingActivity { return value === "low" || value === "high" || value === "athlete" ? value : "medium" }
function diet(value: unknown): OnboardingDiet { return value === "halal" || value === "vegetarian" || value === "vegan" || value === "highProtein" || value === "custom" ? value : "normal" }
function split(value: unknown): OnboardingDraft["preferredSplit"] { return value === "Push Pull Legs" || value === "Upper Lower" || value === "Strength" || value === "Hybrid" || value === "Home" ? value : "Full Body" }
function equipment(value: unknown): OnboardingDraft["equipmentAccess"] { return value === "Home" || value === "Dumbbells" || value === "Bodyweight" || value === "Mixed" ? value : "Gym" }
