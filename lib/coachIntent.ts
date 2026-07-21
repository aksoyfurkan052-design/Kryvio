export type CoachIntent = "training" | "nutrition" | "recovery" | "general"

const intentTerms: Record<Exclude<CoachIntent, "general">, RegExp> = {
  training: /\b(train(?:ing|ieren|iere|iert)?|workout|session|exercise|strength|lift|run(?:ning)?|cycling|mobility|antrenman|egzersiz|koşu|set(?:s|ze|ler)?|satz|sätze|wiederhol(?:ung|ungen)|übung(?:en)?)\b/i,
  nutrition: /\b(nutrition|food|meal|protein|calorie|macro|eat|eating|ernährung|essen|mahlzeit|kalorie|beslenme|yemek|öğün|protein)\b/i,
  recovery: /\b(recovery|readiness|sleep|hrv|stress|soreness|recover|erholung|trainingsbereitschaft|schlaf|muskelkater|toparlanma|hazırlık|uyku|stres)\b/i,
}

export function detectCoachIntent(message: string): CoachIntent {
  const normalized = message.normalize("NFKC")
  if (intentTerms.training.test(normalized)) return "training"
  if (intentTerms.nutrition.test(normalized)) return "nutrition"
  if (intentTerms.recovery.test(normalized)) return "recovery"
  return "general"
}

export function coachOutputMatchesIntent(intent: CoachIntent, actionTypes: string[]): boolean {
  if (intent === "training") return actionTypes.includes("start_workout")
  if (intent === "nutrition") return actionTypes.includes("open_nutrition")
  return true
}

