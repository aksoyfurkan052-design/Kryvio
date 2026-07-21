import { generateText, gateway } from "ai"
import { z } from "zod"
import { gatewayFallbackModels, gatewayModelProviderOptions } from "@/lib/ai/gatewayPolicy"
import { validateApiRequest } from "@/lib/apiSecurity"
import { checkAiAllowance } from "@/lib/ai/server"
import { buildMealFeedback } from "@/lib/mealLogServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import type { MealCoachSuggestion, MealCompositionInsight } from "@/lib/types"
import { getHealthConsentState } from "@/lib/healthConsent"

const schema = z.object({ reviewId: z.string().uuid(), locale: z.enum(["de", "en", "tr"]) }).strict()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 2048, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required" }, { status: 401 })
  if (!(await getHealthConsentState(auth)).granted) return nativeJson(request, { error: "health_consent_required" }, { status: 403 })
  const body = schema.safeParse(await request.json().catch(() => null))
  if (!body.success) return nativeJson(request, { error: "invalid_review" }, { status: 400 })
  const result = await auth.supabase.from("coach_meal_reviews").select("id,score,confidence,reference_coverage,gaps,reasons,suggestions,composition_insights").eq("id", body.data.reviewId).eq("user_id", auth.user.id).maybeSingle()
  if (result.error) return nativeJson(request, { error: "review_lookup_failed" }, { status: 500 })
  if (!result.data) return nativeJson(request, { error: "review_not_found" }, { status: 404 })
  const gaps = result.data.gaps && typeof result.data.gaps === "object" ? result.data.gaps as Record<string, unknown> : {}
  const suggestions = Array.isArray(result.data.suggestions) ? result.data.suggestions as MealCoachSuggestion[] : []
  const compositionInsights = Array.isArray(result.data.composition_insights) ? result.data.composition_insights as MealCompositionInsight[] : []
  const feedback = buildMealFeedback({
    locale: body.data.locale,
    reviewId: result.data.id,
    fit: {
      score: result.data.score === null ? null : Number(result.data.score), scoreRange: null, confidence: Number(result.data.confidence || 0), referenceCoverage: Number(result.data.reference_coverage || 0),
      breakdown: { protein: 0, energy: 0, fiber: 0, training: null }, totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
      gaps: { protein: Number(gaps.protein || 0), calories: Number(gaps.calories || 0) }, reasonKeys: Array.isArray(result.data.reasons) ? result.data.reasons.map(String) : [],
    },
    suggestions,
    compositionInsights,
  })

  const model = process.env.AI_GATEWAY_COACH_MODEL
  if (!model || feedback.score === null) return nativeJson(request, { feedback, source: "rule" })
  const fallbackModels = gatewayFallbackModels(process.env.AI_GATEWAY_COACH_FALLBACK_MODELS, model)
  const allowance = await checkAiAllowance(auth, "meal_review", guard.context.requestId)
  if (!allowance.allowed || allowance.duplicate) return nativeJson(request, { feedback, source: "rule" })
  try {
    const language = body.data.locale === "de" ? "German" : body.data.locale === "tr" ? "Turkish" : "English"
    const response = await generateText({
      model: gateway(model),
      prompt: `Write one calm coaching sentence in ${language}, maximum 28 words. Use only these facts: score ${feedback.score}/10, protein remaining ${feedback.proteinRemaining} g, calories remaining ${feedback.caloriesRemaining} kcal, composition ${compositionInsights.map((item) => item.message).join("; ") || "no flagged issue"}, suggested improvement ${feedback.suggestion || "none"}. Do not add medical claims, certainty, links, or new foods.`,
      maxOutputTokens: 80,
      timeout: 3500,
      providerOptions: gatewayModelProviderOptions(model, { user: auth.user.id, tags: [`feature:meal_feedback`, `tier:${allowance.plan}`, `env:${process.env.VERCEL_ENV || "local"}`], models: fallbackModels }),
    })
    const headline = sanitize(response.text)
    return nativeJson(request, { feedback: headline ? { ...feedback, headline } : feedback, source: headline ? "ai" : "rule" })
  } catch {
    return nativeJson(request, { feedback, source: "rule" })
  }
}

function sanitize(value: string) {
  return value.replace(/<[^>]*>/g, "").replace(/https?:\/\/\S+/g, "").replace(/[`*_#>]/g, "").replace(/\s+/g, " ").trim().slice(0, 280)
}

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
