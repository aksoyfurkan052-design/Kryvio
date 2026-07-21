import type { ProductLocale } from "@kryvio/core"

export function buildStarterTemplateRow(userId: string, profile: Record<string, unknown>) {
  const locale = normalizeLocale(profile.locale)
  const equipment = String(profile.equipment_access || "Gym")
  const names = locale === "de"
    ? { title: "Kryvio Ganzkörper Einstieg", squat: "Kniebeuge", push: "Brustdrücken", pull: "Rudern" }
    : locale === "tr"
      ? { title: "Kryvio Tüm Vücut Başlangıç", squat: "Squat", push: "Göğüs press", pull: "Kürek çekiş" }
      : { title: "Kryvio Full Body Start", squat: "Squat", push: "Chest press", pull: "Row" }
  const bodyweight = /home|bodyweight/i.test(equipment)
  const exercises = [
    exercise("starter-squat", names.squat, "legs", bodyweight ? "Bodyweight" : "Gym", bodyweight ? 0 : 30, 10),
    exercise("starter-push", names.push, "chest", bodyweight ? "Bodyweight" : "Gym", bodyweight ? 0 : 20, 10),
    exercise("starter-pull", names.pull, "back", bodyweight ? "Bodyweight" : "Gym", bodyweight ? 0 : 25, 10),
  ]
  const now = new Date().toISOString()
  return {
    id: `starter-${userId}`,
    user_id: userId,
    name: names.title,
    activity_type: "strength",
    type: "Full Body",
    duration_min: 40,
    exercises,
    favorite: true,
    source: "onboarding",
    created_at: now,
    updated_at: now,
  }
}

function exercise(id: string, name: string, muscle: string, equipment: string, weight: number, reps: number) {
  return {
    id,
    name,
    muscle,
    equipment,
    prKg: 0,
    sets: Array.from({ length: 3 }, (_, index) => ({ id: `${id}-${index + 1}`, weight, reps, rpe: 7, done: false })),
  }
}

function normalizeLocale(value: unknown): ProductLocale {
  return value === "tr" || value === "de" ? value : "en"
}
