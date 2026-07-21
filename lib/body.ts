import type { UserProfile } from "@/lib/types"
import { clamp } from "@/lib/utils"

export function bmi(profile: UserProfile) {
  if (!profile.heightCm || !profile.weightKg) return 0
  const meters = profile.heightCm / 100
  return profile.weightKg / (meters * meters)
}

export function bmiLabel(value: number) {
  if (value < 18.5) return "Untergewicht"
  if (value < 25) return "Normalbereich"
  if (value < 30) return "Übergewicht"
  return "Adipositas Bereich"
}

export function mifflinStJeor(profile: UserProfile) {
  if (!profile.weightKg || !profile.heightCm || !profile.age) return 0
  const sexConstant = profile.sex === "female" ? -161 : 5
  return Math.round(10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + sexConstant)
}

export function activityFactor(level: UserProfile["activityLevel"]) {
  if (level === "low") return 1.25
  if (level === "medium") return 1.45
  if (level === "high") return 1.65
  return 1.85
}

export function preciseGoalCalories(profile: UserProfile) {
  const bmr = mifflinStJeor(profile)
  if (!bmr) return 0
  const maintenance = Math.round(bmr * activityFactor(profile.activityLevel))
  const goalDelta = profile.goal === "Fettabbau" ? -450 : profile.goal === "Muskelaufbau" ? 250 : profile.goal === "Recomp" ? -150 : profile.goal === "Performance" ? 150 : 0
  return clamp(maintenance + goalDelta, 1500, 4200)
}

export function calculateMacros(profile: UserProfile, calories: number) {
  if (!profile.weightKg || !calories) return { protein: 0, fat: 0, carbs: 0 }
  const protein = Math.round(profile.weightKg * (profile.goal === "Muskelaufbau" ? 2.1 : 2.0))
  const fat = Math.round(Math.max(50, (calories * 0.24) / 9))
  const carbs = Math.round(Math.max(90, (calories - protein * 4 - fat * 9) / 4))
  return { protein, fat, carbs }
}
