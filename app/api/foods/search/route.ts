import { NextRequest } from "next/server"
import { searchAllFoodProviders } from "@/lib/foodSearchServer"
import { normalizeLocale } from "@/lib/i18n"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { validateApiRequest } from "@/lib/apiSecurity"
import { consumeRouteQuota } from "@/lib/rateLimit"
import { tokenizeFoodSearchResult } from "@/lib/nutritionToken"

export const runtime = "nodejs"
export const maxDuration = 12

const copy = {
  de: { invalid: "Gib mindestens zwei Zeichen ein." },
  en: { invalid: "Enter at least two characters." },
  tr: { invalid: "En az iki karakter gir." },
} as const

export async function GET(request: NextRequest) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required" }, { status: 401 })

  const quota = await consumeRouteQuota({ userId: auth.user.id, bucket: "food_search", requestId: guard.context.requestId, limit: 30, windowSeconds: 60 })
  if (!quota.allowed) return nativeJson(request, { error: quota.unavailable ? "rate_limit_unavailable" : "rate_limit_exceeded" }, { status: quota.unavailable ? 503 : 429, headers: quota.retryAfter ? { "Retry-After": String(quota.retryAfter) } : undefined })

  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 80) || ""
  const locale = normalizeLocale(request.nextUrl.searchParams.get("locale"))
  const country = sanitizeCountry(request.nextUrl.searchParams.get("country"))
  if (query.length < 2) return nativeJson(request, { error: copy[locale].invalid }, { status: 400 })

  const { results, providers } = await searchAllFoodProviders(query, locale, country)
  const signedResults = results.map((result) => tokenizeFoodSearchResult(auth.user.id, result))

  return nativeJson(request, {
    query,
    locale,
    country,
    groups: {
      staples: signedResults.filter((result) => result.group === "staples"),
      brands: signedResults.filter((result) => result.group === "brands"),
    },
    providers,
  }, { headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=300" } })
}

export function OPTIONS(request: NextRequest) {
  return nativePreflight(request, "GET, OPTIONS")
}

function sanitizeCountry(value: string | null) {
  const clean = (value || "global").trim().toLowerCase().replace(/[^a-z-]/g, "").slice(0, 32)
  return clean || "global"
}
