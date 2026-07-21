import { validateApiRequest } from "@/lib/apiSecurity"
import { authenticateRequest } from "@/lib/serverAuth"
import { getHealthConsentState } from "@/lib/healthConsent"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { recalculateEnergyExpenditure } from "@/lib/expenditureServer"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 1_024, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required" }, { status: 403 })
  const energyExpenditure = await recalculateEnergyExpenditure(context).catch(() => null)
  if (!energyExpenditure) return nativeJson(request, { error: "expenditure_recalculation_failed", traceId: guard.context.traceId }, { status: 503 })
  return nativeJson(request, { energyExpenditure, traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
