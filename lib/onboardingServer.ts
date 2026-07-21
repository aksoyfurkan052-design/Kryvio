import "server-only"

import { z } from "zod"
import { calculateOnboardingTargets, dayKeyAt, formatSupplementDose, type OnboardingDraft } from "@kryvio/core"
import { buildStarterTemplateRow } from "@/lib/starterPlan"

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const supplement = z.object({
  id: z.string().uuid(),
  templateKey: z.enum(["creatine", "vitamin_d", "protein_powder", "custom"]),
  name: z.string().trim().min(1).max(80),
  doseLabel: z.string().trim().max(40),
  doseAmount: z.number().positive().max(100_000),
  doseUnit: z.enum(["mg", "g", "mcg"]),
  reminderTime: time,
  reminderEnabled: z.boolean(),
  active: z.boolean(),
}).strict()

export const onboardingRequestSchema = z.object({
  timezone: z.string().trim().min(1).max(64).optional(),
  draft: z.object({
    version: z.literal(1),
    locale: z.enum(["de", "en", "tr"]),
    name: z.string().trim().min(1).max(80),
    goal: z.enum(["Fettabbau", "Muskelaufbau", "Recomp", "Performance", "Gewicht halten"]),
    goalDeadlineWeeks: z.number().int().min(4).max(104),
    age: z.number().int().min(18).max(90),
    sex: z.enum(["male", "female", "other"]),
    heightCm: z.number().min(120).max(230),
    weightKg: z.number().min(35).max(300),
    targetWeightKg: z.number().min(35).max(300),
    activityLevel: z.enum(["low", "medium", "high", "athlete"]),
    trainingExperienceMonths: z.number().int().min(0).max(600),
    trainingDaysPerWeek: z.number().int().min(1).max(7),
    preferredSplit: z.enum(["Full Body", "Push Pull Legs", "Upper Lower", "Strength", "Hybrid", "Home"]),
    equipmentAccess: z.enum(["Gym", "Home", "Dumbbells", "Bodyweight", "Mixed"]),
    trainingMinutes: z.number().int().min(10).max(240),
    limitations: z.string().trim().max(500),
    sleepGoalHours: z.number().min(5).max(12),
    bedtime: time,
    wakeTime: time,
    dayStructure: z.enum(["sedentary", "mixed", "active", "shift"]),
    dietPreference: z.enum(["normal", "halal", "vegetarian", "vegan", "highProtein", "custom"]),
    mealsPerDay: z.number().int().min(1).max(8),
    cookingMinutes: z.number().int().min(0).max(180),
    foodDislikes: z.string().trim().max(500),
    foodAllergies: z.array(z.enum(["milk", "egg", "peanut", "tree_nuts", "soy", "gluten", "fish", "shellfish", "sesame"])).max(9),
    healthDataConsent: z.literal(true),
    reminderConsent: z.boolean(),
    supplements: z.array(supplement).max(10),
  }).strict(),
}).strict()

export function buildOnboardingRpcInput(userId: string, draft: OnboardingDraft, timezone: string) {
  const targets = calculateOnboardingTargets(draft)
  const profile = {
    name: draft.name,
    age: draft.age,
    sex: draft.sex,
    heightCm: draft.heightCm,
    weightKg: draft.weightKg,
    targetWeightKg: draft.targetWeightKg,
    activityLevel: draft.activityLevel,
    trainingExperienceMonths: draft.trainingExperienceMonths,
    trainingDaysPerWeek: draft.trainingDaysPerWeek,
    preferredSplit: draft.preferredSplit,
    equipmentAccess: draft.equipmentAccess,
    limitations: draft.limitations,
    sleepGoalHours: draft.sleepGoalHours,
    dietPreference: draft.dietPreference,
    foodDislikes: draft.foodDislikes,
    foodAllergies: draft.foodAllergies,
    goal: draft.goal,
    goalDeadlineWeeks: draft.goalDeadlineWeeks,
    locale: draft.locale,
  }
  const template = buildStarterTemplateRow(userId, {
    locale: draft.locale,
    equipment_access: draft.equipmentAccess,
    preferred_split: draft.preferredSplit,
    training_days_per_week: draft.trainingDaysPerWeek,
  })
  const supplements = draft.supplements.filter((item) => item.active).map((item) => ({
    ...item,
    doseLabel: formatSupplementDose(item.doseAmount, item.doseUnit),
    reminderEnabled: draft.reminderConsent && item.reminderEnabled,
    timezone,
  }))
  const decision = {
    dateKey: dayKeyAt(new Date(), timezone),
    action: "recovery",
    actionLabelKey: "decisionCheckIn",
    route: "/dashboard?checkin=1",
    reasons: ["reasonCheckInMissing", "reasonRecoveryLearning"],
    alternatives: ["nutrition", "training"],
    foodGap: { calories: targets.caloriesTarget, protein: targets.proteinTarget },
    workoutSuggestion: { name: template.name, intensity: "controlled", durationMin: template.duration_min },
  }
  return { profile, answers: draft, targets, supplements, template, decision }
}
