import { analyzeFoodImage } from "@/lib/ai/foodAnalysis"
import { validateApiRequest } from "@/lib/apiSecurity"
import { loadServerCoachContext, normalizeMealType } from "@/lib/coachServer"
import { normalizeLocale } from "@/lib/i18n"
import { ImageUploadError, readAndSanitizeImage } from "@/lib/imageUpload"
import { mealCoachSuggestions, scoreMealFit } from "@/lib/mealCoach"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { signReviewToken } from "@/lib/reviewToken"
import { authenticateRequest } from "@/lib/serverAuth"
import type { Locale, MealCoachReview } from "@/lib/types"
import { dayKeyAt } from "@kryvio/core"
import { getHealthConsentState } from "@/lib/healthConsent"

export const runtime = "nodejs"
export const maxDuration = 40

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json", "multipart/form-data"], maxBytes: 5_500_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required", traceId: guard.context.traceId }, { status: 401 })
  if (!(await getHealthConsentState(auth)).granted) return nativeJson(request, { error: "health_consent_required", traceId: guard.context.traceId }, { status: 403 })
  try {
    const upload = await readAndSanitizeImage(request)
    const locale = normalizeLocale(upload.locale)
    const mealType = normalizeMealType(upload.mealType, auth.timeZone)
    const analysis = await analyzeFoodImage({ auth, image: upload.dataUrl, locale, requestId: guard.context.requestId, kind: "meal_review" })
    if (analysis.status !== 200 || analysis.result.needsRetake || !analysis.result.items.length) {
      return nativeJson(request, { error: analysis.result.needsRetake ? "retake_required" : analysis.result.fallbackReason || "meal_review_unavailable", scan: analysis.result, traceId: guard.context.traceId }, { status: analysis.result.needsRetake ? 422 : analysis.status })
    }
    const context = await loadServerCoachContext(auth)
    const fit = scoreMealFit({
      items: analysis.result.items,
      mealType,
      caloriesTarget: context.targets.calories,
      proteinTarget: context.targets.protein,
      caloriesConsumed: context.today.calories,
      proteinConsumed: context.today.protein,
      trainingStatus: context.training.status,
      recoveryLow: context.recovery.readinessRange?.low,
    })
    const suggestions = mealCoachSuggestions({ locale, dietPreference: context.profile.dietPreference, allergies: context.profile.foodAllergies, proteinGap: fit.gaps.protein, caloriesGap: fit.gaps.calories })
    const reviewId = crypto.randomUUID()
    const dateKey = dayKeyAt(new Date(), auth.timeZone)
    const token = signReviewToken({
      userId: auth.user.id,
      reviewId,
      dateKey,
      locale,
      mealType,
      items: analysis.result.items,
      dishName: analysis.result.dishName,
      components: analysis.result.components,
      assumption: analysis.result.assumption,
      compositionInsights: analysis.result.compositionInsights,
      context: {
        caloriesTarget: context.targets.calories,
        proteinTarget: context.targets.protein,
        caloriesConsumed: context.today.calories,
        proteinConsumed: context.today.protein,
        trainingStatus: context.training.status,
        recoveryLow: context.recovery.readinessRange?.low ?? null,
        dietPreference: context.profile.dietPreference,
        foodAllergies: context.profile.foodAllergies,
      },
    })
    const review: MealCoachReview = {
      id: reviewId,
      dateKey,
      mealType,
      items: analysis.result.items,
      score: fit.score,
      scoreRange: fit.scoreRange,
      confidence: fit.confidence,
      referenceCoverage: fit.referenceCoverage,
      breakdown: fit.breakdown,
      totals: fit.totals,
      gaps: fit.gaps,
      headline: headline(locale, fit),
      reasons: [...analysis.result.compositionInsights.map((insight) => insight.message), ...fit.reasonKeys.map((key) => reason(locale, key, fit.gaps.protein))].slice(0, 5),
      suggestions,
      clarification: analysis.result.clarification,
      reviewToken: token,
      source: analysis.result.source,
      generatedAt: new Date().toISOString(),
      dishName: analysis.result.dishName,
      components: analysis.result.components,
      assumption: analysis.result.assumption,
      compositionInsights: analysis.result.compositionInsights,
    }
    return nativeJson(request, { review, traceId: guard.context.traceId })
  } catch (error) {
    const status = error instanceof ImageUploadError ? error.status : error instanceof Error && error.message === "review_signing_not_configured" ? 503 : 500
    const code = error instanceof ImageUploadError ? error.message : status === 503 ? "meal_review_not_configured" : "meal_review_failed"
    return nativeJson(request, { error: code, traceId: guard.context.traceId }, { status })
  }
}

function headline(locale: Locale, fit: ReturnType<typeof scoreMealFit>) {
  if (fit.score === null) return locale === "de" ? "Für einen Score fehlen verlässliche Nährwertquellen." : locale === "tr" ? "Puan için güvenilir besin kaynakları eksik." : "Reliable nutrition references are missing for a score."
  const score = fit.scoreRange ? `${fit.scoreRange.low}–${fit.scoreRange.high}` : String(fit.score)
  if (locale === "tr") return `${score}/10 bugünkü hedefin için.`
  if (locale === "en") return `${score}/10 for today's target.`
  return `${score}/10 für dein heutiges Ziel.`
}

function reason(locale: Locale, key: string, proteinGap: number) {
  const messages: Record<Locale, Record<string, string>> = {
    de: { reference_coverage_low: "Einige Lebensmittel sind keiner verlässlichen Quelle zugeordnet.", recovery_adjusted_fuel: "Niedrige Recovery reduziert heute den Bedarf an aggressivem Trainings-Fueling.", protein_gap: `Rund ${Math.round(proteinGap)} g Protein bleiben heute offen.`, protein_fit: "Die Mahlzeit trägt solide zu deinem Proteinziel bei.", energy_fit: "Die Energiemenge passt zu deinem verbleibenden Tagesbudget.", energy_mismatch: "Die Energiemenge liegt außerhalb des sinnvollen Bereichs für diese Mahlzeit.", fiber_gap: "Ballaststoffe oder pflanzliche Komponenten sind niedrig.", training_fit: "Protein und Kohlenhydrate passen zum geplanten Training.", training_fuel_gap: "Für das geplante Training fehlen Protein oder Kohlenhydrate." },
    en: { reference_coverage_low: "Some foods are not matched to a reliable source.", recovery_adjusted_fuel: "Low recovery reduces the need for aggressive training fuel today.", protein_gap: `About ${Math.round(proteinGap)} g protein remains today.`, protein_fit: "The meal contributes well to your protein target.", energy_fit: "Energy fits your remaining daily budget.", energy_mismatch: "Energy is outside the useful range for this meal.", fiber_gap: "Fiber or plant components are low.", training_fit: "Protein and carbs fit the planned training.", training_fuel_gap: "Protein or carbs are low for the planned training." },
    tr: { reference_coverage_low: "Bazı yiyecekler güvenilir bir kaynakla eşleşmedi.", recovery_adjusted_fuel: "Düşük toparlanma bugün agresif antrenman yakıtı ihtiyacını azaltıyor.", protein_gap: `Bugün yaklaşık ${Math.round(proteinGap)} g protein açık kalıyor.`, protein_fit: "Öğün protein hedefine iyi katkı sağlıyor.", energy_fit: "Enerji kalan günlük bütçene uyuyor.", energy_mismatch: "Enerji bu öğün için uygun aralığın dışında.", fiber_gap: "Lif veya bitkisel bileşenler düşük.", training_fit: "Protein ve karbonhidrat planlanan antrenmana uyuyor.", training_fuel_gap: "Planlanan antrenman için protein veya karbonhidrat düşük." },
  }
  return messages[locale][key] || key
}

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
