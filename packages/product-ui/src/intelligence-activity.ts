import {
  type IntelligenceActivityItem,
  type IntelligenceEvent,
  type ProductLocale,
  type RankedRecommendation,
} from "@kryvio/core"
import { recommendationPresentation } from "./recommendations"
import { confidenceLabel } from "./trust-display"

export const intelligenceActivityCopy = {
  de: {
    eyebrow: "Ultra Activity",
    title: "Was Kryvio für dich angepasst hat",
    empty: "Noch keine echte Änderung. Kryvio protokolliert nur Anpassungen, wenn sich dein Plan oder deine Datenlage wirklich verändert.",
    open: "Öffnen",
    undo: "Rückgängig",
    triggers: { bootstrap: "Tagesstart", meal: "Mahlzeit", weight: "Gewicht", workout: "Training", check_in: "Check-in", health_sync: "Health-Sync", supplement: "Routine", coach_action: "Coach-Aktion", weekly_review: "Wochenabschluss" },
    adjustment: { calories: "Kalorienplan angepasst", protein: "Proteinziel angepasst", workout_volume: "Trainingsvolumen angepasst", workout_intensity: "Trainingsintensität angepasst", exercise: "Übung angepasst", mobility: "Mobility angepasst" },
    adjustmentReason: "Die bestätigte Änderung wurde in deinen Plan übernommen.",
    adjustmentReverted: "Die frühere Änderung wurde zurückgenommen.",
    weekly: "Wochenbericht erstellt",
    weeklyBody: "Kryvio hat deine belegbaren Trends für die Woche zusammengefasst.",
  },
  en: {
    eyebrow: "Ultra Activity",
    title: "What Kryvio adjusted for you",
    empty: "No real change yet. Kryvio only records activity when your plan or available data actually changes.",
    open: "Open",
    undo: "Undo",
    triggers: { bootstrap: "Day start", meal: "Meal", weight: "Weight", workout: "Training", check_in: "Check-in", health_sync: "Health sync", supplement: "Routine", coach_action: "Coach action", weekly_review: "Weekly close" },
    adjustment: { calories: "Calorie plan adjusted", protein: "Protein target adjusted", workout_volume: "Training volume adjusted", workout_intensity: "Training intensity adjusted", exercise: "Exercise adjusted", mobility: "Mobility adjusted" },
    adjustmentReason: "The confirmed change was applied to your plan.",
    adjustmentReverted: "The earlier change was reverted.",
    weekly: "Weekly review created",
    weeklyBody: "Kryvio summarized the trends supported by this week's data.",
  },
  tr: {
    eyebrow: "Ultra Activity",
    title: "Kryvio senin için neyi ayarladı",
    empty: "Henüz gerçek bir değişiklik yok. Kryvio yalnızca planın veya mevcut verilerin gerçekten değiştiğinde kayıt oluşturur.",
    open: "Aç",
    undo: "Geri al",
    triggers: { bootstrap: "Gün başlangıcı", meal: "Öğün", weight: "Kilo", workout: "Antrenman", check_in: "Check-in", health_sync: "Health eşitleme", supplement: "Rutin", coach_action: "Coach eylemi", weekly_review: "Hafta sonu" },
    adjustment: { calories: "Kalori planı ayarlandı", protein: "Protein hedefi ayarlandı", workout_volume: "Antrenman hacmi ayarlandı", workout_intensity: "Antrenman yoğunluğu ayarlandı", exercise: "Egzersiz ayarlandı", mobility: "Mobility ayarlandı" },
    adjustmentReason: "Onaylanan değişiklik planına uygulandı.",
    adjustmentReverted: "Önceki değişiklik geri alındı.",
    weekly: "Haftalık değerlendirme oluşturuldu",
    weeklyBody: "Kryvio bu haftanın verileriyle desteklenen eğilimleri özetledi.",
  },
} as const

export interface IntelligenceActivityPresentation {
  title: string
  body: string
  trigger: string
  confidence: string | null
  actionLabel: string | null
}

export function intelligenceActivityPresentation(locale: ProductLocale, item: IntelligenceActivityItem): IntelligenceActivityPresentation {
  const c = intelligenceActivityCopy[locale]
  if (item.kind === "recommendation" && item.category && item.action) {
    const recommendation = recommendationPresentation(locale, activityRecommendation(item))
    return {
      title: recommendation.title,
      body: recommendation.summary,
      trigger: c.triggers[item.trigger],
      confidence: item.confidence === null ? null : confidenceLabel(locale, item.confidence, { context: "adaptive" }),
      actionLabel: c.open,
    }
  }
  if (item.kind === "plan_adjustment" && item.area) {
    return {
      title: c.adjustment[item.area],
      body: item.state === "reverted" ? c.adjustmentReverted : c.adjustmentReason,
      trigger: c.triggers[item.trigger],
      confidence: null,
      actionLabel: item.action ? c.open : null,
    }
  }
  return { title: c.weekly, body: c.weeklyBody, trigger: c.triggers.weekly_review, confidence: null, actionLabel: item.action ? c.open : null }
}

function activityRecommendation(item: IntelligenceActivityItem): RankedRecommendation {
  return {
    id: item.id,
    triggerEvent: isIntelligenceEvent(item.trigger) ? item.trigger : "bootstrap",
    category: item.category ?? "routine",
    titleKey: item.titleKey,
    summaryKey: item.summaryKey,
    evidence: item.evidence,
    missingSignals: item.missingSignals,
    confidence: item.confidence ?? 0,
    relevance: 1,
    urgency: 0.5,
    actionability: 1,
    safety: item.category === "safety",
    state: "active",
    primaryAction: item.action ?? { id: "open_dashboard", route: "/dashboard", labelKey: "decisionReviewToday", requiresConfirmation: false },
    generatedAt: item.occurredAt,
    expiresAt: new Date(Date.parse(item.occurredAt) + 86_400_000).toISOString(),
    ruleVersion: "v47.1",
    priorityScore: 0,
    rank: 1,
  }
}

function isIntelligenceEvent(value: IntelligenceActivityItem["trigger"]): value is IntelligenceEvent {
  return value !== "coach_action" && value !== "weekly_review"
}
