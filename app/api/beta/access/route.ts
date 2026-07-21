import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest, getBetaAccess } from "@/lib/serverAuth"
import { validateApiRequest } from "@/lib/apiSecurity"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request, { allowOwnerAal1: true })
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const access = await getBetaAccess(context)
  return nativeJson(request, { ...access, mfaRequired: access.source === "owner" && context.security.currentLevel !== "aal2", assuranceLevel: context.security.currentLevel })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, OPTIONS")
}
