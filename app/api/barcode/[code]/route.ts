import { NextRequest } from "next/server"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { consumeRouteQuota } from "@/lib/rateLimit"
import { authenticateRequest } from "@/lib/serverAuth"
import { tokenizeFoodSearchResult } from "@/lib/nutritionToken"
import { nutrientProfileFromServing } from "@kryvio/core"
import type { FoodSearchResult } from "@/lib/types"
import { resolveFoodVisual } from "@/lib/foodVisuals"
import { normalizeOpenFoodFactsNutrition } from "@/lib/openFoodFactsNutrition"
import { normalizeLocale } from "@/lib/i18n"

export const runtime = "nodejs"

function normalize(product: any, code: string, locale: "en" | "de" | "tr"): FoodSearchResult & { grams: number } {
  const nutrition = normalizeOpenFoodFactsNutrition(product)
  const { amounts, availableNutrients } = nutrition
  const result: FoodSearchResult & { grams: number } = {
    id: `off:${code}`,
    barcode: code,
    name: product?.[`product_name_${locale}`] || product?.product_name_en || product?.product_name || product?.generic_name || (locale === "de" ? "Unbekanntes Produkt" : locale === "tr" ? "Bilinmeyen ürün" : "Unknown product"),
    brand: product?.brands || product?.brands_tags?.[0] || "OpenFoodFacts",
    grams: 100,
    servingGrams: 100,
    servingLabel: "100 g",
    ...amounts,
    availableNutrients,
    imageUrl: typeof product?.image_front_small_url === "string" && product.image_front_small_url.startsWith("https://") ? product.image_front_small_url : undefined,
    dataAge: product?.last_modified_t ? new Date(Number(product.last_modified_t) * 1000).toISOString().slice(0, 10) : undefined,
    source: "open_food_facts",
    group: "brands",
    sourceLabel: "Open Food Facts",
    quality: Number(product?.completeness || 0) >= 0.75 ? "good" : "limited",
  }
  result.visual = resolveFoodVisual({ id: result.id, name: result.name, brand: result.brand, imageUrl: result.imageUrl })
  result.nutrientProfile = nutrientProfileFromServing({
    servingGrams: 100,
    amounts,
    availableNutrients,
    source: result.source,
    sourceFoodId: result.id,
    sourceLabel: result.sourceLabel,
    quality: result.quality,
    dataAge: result.dataAge,
    visual: result.visual,
  })
  return result
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { found: false, product: null, source: "open_food_facts", error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { found: false, product: null, source: "open_food_facts", error: "authentication_required" }, { status: 401 })
  const quota = await consumeRouteQuota({ userId: auth.user.id, bucket: "barcode_lookup", requestId: guard.context.requestId, limit: 60, windowSeconds: 600 })
  if (!quota.allowed) {
    const status = quota.unavailable ? 503 : 429
    return nativeJson(request, { found: false, product: null, source: "open_food_facts", error: quota.unavailable ? "rate_limit_unavailable" : "rate_limit_reached" }, { status, headers: { "Retry-After": String(Math.max(1, quota.retryAfter)) } })
  }
  const { code } = await params
  const locale = normalizeLocale(request.nextUrl.searchParams.get("locale"))
  const clean = String(code ?? "").replace(/[^0-9]/g, "").slice(0, 32)
  if (!/^\d{8,14}$/.test(clean)) return nativeJson(request, { found: false, product: null, source: "open_food_facts", error: "invalid_barcode" }, { status: 400 })

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)
  try {
    const fields = "code,product_name,product_name_de,product_name_en,product_name_tr,generic_name,brands,brands_tags,image_front_small_url,nutriments,nutrition,completeness,last_modified_t"
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=${encodeURIComponent(fields)}`, {
      headers: { "User-Agent": "Kryvio/30.0 (nutrition barcode lookup)" },
      signal: controller.signal,
      next: { revalidate: 3600 },
    })
    const data = await response.json().catch(() => null)
    if (!response.ok || data?.status !== 1 || !data?.product) {
      return nativeJson(request, { found: false, product: null, source: "open_food_facts", barcode: clean, error: "product_not_found" })
    }
    const product = tokenizeFoodSearchResult(auth.user.id, normalize(data.product, clean, locale))
    return nativeJson(request, { found: true, product, source: "open_food_facts" })
  } catch {
    return nativeJson(request, { found: false, product: null, source: "open_food_facts", barcode: clean, error: "provider_unavailable" }, { status: 503 })
  } finally {
    clearTimeout(timer)
  }
}

export function OPTIONS(request: NextRequest) {
  return nativePreflight(request, "GET, OPTIONS")
}
