import { z } from "zod"
import type { ProductLocale } from "@kryvio/core"
import { validateApiRequest } from "@/lib/apiSecurity"
import { acceptCurrentLegalVersions, getLegalGateState, legalAcceptanceSource } from "@/lib/legalAcceptance"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"

const acceptanceSchema = z.object({
  terms: z.literal(true),
  privacy: z.literal(true),
  wellness: z.literal(true),
  locale: z.enum(["de", "en", "tr"]),
}).strict()

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request, { allowOwnerAal1: true })
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  try {
    return nativeJson(request, { legal: await getLegalGateState(context) })
  } catch {
    return nativeJson(request, { error: "legal_state_unavailable" }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 1_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request, { allowOwnerAal1: true })
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const parsed = acceptanceSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "explicit_legal_acceptance_required" }, { status: 400 })
  try {
    const legal = await acceptCurrentLegalVersions(context, parsed.data.locale as ProductLocale, legalAcceptanceSource(request.headers.get("x-kryvio-platform")))
    return nativeJson(request, { legal })
  } catch (error) {
    const code = error instanceof Error && error.message === "service_unavailable" ? "service_unavailable" : "legal_acceptance_failed"
    return nativeJson(request, { error: code }, { status: code === "service_unavailable" ? 503 : 500 })
  }
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, POST, OPTIONS") }
