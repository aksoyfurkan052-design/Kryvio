import { getRecipePreviews } from "@/lib/recipeCatalog"
import { authenticateRequest, getEntitlement } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import type { Locale } from "@/lib/types"
import { validateApiRequest } from "@/lib/apiSecurity"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })

  const locale = normalizeLocale(new URL(request.url).searchParams.get("locale"))
  const entitlement = await getEntitlement(context)
  return nativeJson(request, { recipes: getRecipePreviews(locale, entitlement.plan), entitlement })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, OPTIONS")
}

function normalizeLocale(value: string | null): Locale {
  return value === "en" || value === "tr" ? value : "de"
}
