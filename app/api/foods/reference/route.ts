import { NextRequest } from "next/server"
import { validateApiRequest } from "@/lib/apiSecurity"
import { findNutritionReference } from "@/lib/foodSearchServer"
import { normalizeLocale } from "@/lib/i18n"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { tokenizeFoodSearchResult } from "@/lib/nutritionToken"
import { consumeRouteQuota } from "@/lib/rateLimit"
import { authenticateRequest } from "@/lib/serverAuth"

export const runtime = "nodejs"
export const maxDuration = 10

export async function GET(request: NextRequest) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required" }, { status: 401 })
  const quota = await consumeRouteQuota({ userId: auth.user.id, bucket: "food_reference", requestId: guard.context.requestId, limit: 60, windowSeconds: 60 })
  if (!quota.allowed) return nativeJson(request, { error: quota.unavailable ? "rate_limit_unavailable" : "rate_limit_exceeded" }, { status: quota.unavailable ? 503 : 429 })

  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 120) || ""
  const locale = normalizeLocale(request.nextUrl.searchParams.get("locale"))
  if (query.length < 2) return nativeJson(request, { error: "invalid_food_query" }, { status: 400 })

  const reference = await findNutritionReference(query, locale)
  if (!reference) return nativeJson(request, { found: false, reference: null }, { status: 404 })
  const signedReference = tokenizeFoodSearchResult(auth.user.id, reference)
  return nativeJson(request, {
    found: true,
    reference: signedReference,
    nutrientProfile: signedReference.nutrientProfile,
    referenceToken: signedReference.referenceToken,
  }, { headers: { "Cache-Control": "private, max-age=60" } })
}

export function OPTIONS(request: NextRequest) {
  return nativePreflight(request, "GET, OPTIONS")
}
