import type { ExerciseStandard, UserProfile } from "@/lib/types"
import { ageMultiplier, clamp, estimateOneRepMax } from "@/lib/utils"

export const xpRewards = {
  meal: 35,
  firstMealStreak: 50,
  microComplete: 45,
  workout: 180,
  setDone: 12,
  pr: 110,
  wearableSync: 55,
  friend: 40,
  challenge: 75,
  onboarding: 140,
  barcodeScan: 65,
  aiScan: 90,
}

export const levelRanks = [
  { min: 0, max: 24, name: "Rookie", aura: "Starter Aura" },
  { min: 25, max: 74, name: "Copper Grinder", aura: "Copper Aura" },
  { min: 75, max: 149, name: "Bronze Operator", aura: "Bronze Aura" },
  { min: 150, max: 249, name: "Silver Athlete", aura: "Silver Aura" },
  { min: 250, max: 349, name: "Gold Beast", aura: "Gold Aura" },
  { min: 350, max: 449, name: "Diamond Unit", aura: "Diamond Aura" },
  { min: 450, max: 500, name: "Champion", aura: "Champion Aura" },
]

export function xpForLevel(level: number) {
  const safe = clamp(level, 0, 500)
  return Math.round(600 * safe + Math.pow(safe, 1.85) * 10)
}

export function levelFromXp(xp: number) {
  let level = 0
  for (let i = 0; i <= 500; i++) {
    if (xp >= xpForLevel(i)) level = i
  }
  return level
}

export function getLevelInfo(user: UserProfile) {
  const level = levelFromXp(user.xp)
  const currentXp = xpForLevel(level)
  const nextXp = xpForLevel(Math.min(500, level + 1))
  const into = user.xp - currentXp
  const need = Math.max(1, nextXp - currentXp)
  const rank = levelRanks.find((r) => level >= r.min && level <= r.max) ?? levelRanks[0]
  return {
    level,
    rank: rank.name,
    auraName: rank.aura,
    progress: Math.round((into / need) * 100),
    xpToNext: Math.max(0, nextXp - user.xp),
    globalProgress: Math.round((level / 500) * 100),
    auraScore: user.aura,
  }
}

export const exerciseStandards: ExerciseStandard[] = [
  { exercise: "Bench Press", unit: "kg", copper: 20, bronze: 40, silver: 60, gold: 80, diamond: 95, champion: 100, ageNote: "Standards werden für unter 16 automatisch gesenkt." },
  { exercise: "Squat", unit: "kg", copper: 30, bronze: 60, silver: 90, gold: 120, diamond: 145, champion: 160, ageNote: "Technik zählt vor Gewicht." },
  { exercise: "Deadlift", unit: "kg", copper: 40, bronze: 80, silver: 120, gold: 150, diamond: 180, champion: 200, ageNote: "Keine Max-Versuche ohne saubere Form." },
  { exercise: "Shoulder Press", unit: "kg", copper: 15, bronze: 30, silver: 45, gold: 60, diamond: 70, champion: 80, ageNote: "Altersfaktor aktiv." },
  { exercise: "Lat Pulldown", unit: "kg", copper: 25, bronze: 45, silver: 65, gold: 80, diamond: 95, champion: 110, ageNote: "Maschine variiert je Gym." },
]

export function tierForLift(exerciseName: string, weight: number, reps: number, age: number) {
  const standard = exerciseStandards.find((s) => s.exercise.toLowerCase() === exerciseName.toLowerCase()) ?? exerciseStandards[0]
  const oneRm = estimateOneRepMax(weight, reps)
  const mul = ageMultiplier(age)
  const tiers = [
    ["Champion", standard.champion * mul, "text-core-gold"],
    ["Diamond", standard.diamond * mul, "text-cyan-200"],
    ["Gold", standard.gold * mul, "text-core-gold"],
    ["Silver", standard.silver * mul, "text-slate-200"],
    ["Bronze", standard.bronze * mul, "text-orange-300"],
    ["Copper", standard.copper * mul, "text-amber-600"],
  ] as const
  const found = tiers.find(([, threshold]) => oneRm >= threshold)
  return {
    standard,
    oneRm,
    tier: found?.[0] ?? "Unranked",
    tone: found?.[2] ?? "text-white/40",
    ageAdjustedChampion: Math.round(standard.champion * mul),
  }
}

export function createRewardTitle(kind: string, streak = 0) {
  if (kind === "meal") return streak <= 1 ? "Meal Streak gestartet" : `${streak}x Meal Streak`
  if (kind === "workout") return "Workout abgeschlossen"
  if (kind === "sync") return "Wearable Sync"
  return "XP erhalten"
}
