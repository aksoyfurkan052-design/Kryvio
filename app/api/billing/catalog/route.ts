import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { billingLocaleFromRequest, billingProviderFromRequest, getBillingCatalog } from "@/lib/billing/catalog"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const catalog = await getBillingCatalog(billingProviderFromRequest(request), billingLocaleFromRequest(request))
  return nativeJson(request, { ...catalog, traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, OPTIONS")
}
