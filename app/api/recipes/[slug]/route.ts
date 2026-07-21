import { getRecipeDetail } from "@/lib/recipeCatalog"
import { authenticateRequest, getEntitlement } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import type { Locale } from "@/lib/types"
import { validateApiRequest } from "@/lib/apiSecurity"

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })

  const entitlement = await getEntitlement(auth)
  if (!entitlement.cookbook) return nativeJson(request, { error: "upgrade_required", entitlement }, { status: 403 })

  const { slug } = await context.params
  const locale = normalizeLocale(new URL(request.url).searchParams.get("locale"))
  const recipe = getRecipeDetail(locale, slug)
  if (!recipe) return nativeJson(request, { error: "not_found" }, { status: 404 })
  return nativeJson(request, { recipe, entitlement })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, OPTIONS")
}

function normalizeLocale(value: string | null): Locale {
  return value === "en" || value === "tr" ? value : "de"
}
