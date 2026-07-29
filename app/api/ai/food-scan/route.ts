import { analyzeFoodImage } from "@/lib/ai/foodAnalysis"
import { authenticateAiRequest } from "@/lib/ai/server"
import { validateApiRequest } from "@/lib/apiSecurity"
import { normalizeLocale } from "@/lib/i18n"
import { ImageUploadError, readAndSanitizeImage } from "@/lib/imageUpload"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { getHealthConsentState } from "@/lib/healthConsent"
import { isExpectedPreviewTarget } from "@/lib/environment/previewTarget"

export const runtime = "nodejs"
export const maxDuration = 40

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json", "multipart/form-data"], maxBytes: 5_500_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateAiRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required", traceId: guard.context.traceId }, { status: 401 })
  if (!(await getHealthConsentState(auth)).granted) return nativeJson(request, { error: "health_consent_required", traceId: guard.context.traceId }, { status: 403 })
  try {
    const upload = await readAndSanitizeImage(request)
    const analysis = await analyzeFoodImage({ auth, image: upload.dataUrl, locale: normalizeLocale(upload.locale), requestId: guard.context.requestId, kind: "food_scan" })
    const providerFailure = analysis.providerFailure && isExpectedPreviewTarget()
      ? {
          classification: analysis.providerFailure.classification,
          statusCode: analysis.providerFailure.statusCode ?? null,
          retryAfterSeconds: analysis.providerFailure.retryAfterSeconds ?? null,
          providerRequestId: analysis.providerFailure.providerRequestId ?? null,
        }
      : undefined
    const headers = analysis.providerFailure?.retryAfterSeconds === undefined
      ? undefined
      : { "Retry-After": String(analysis.providerFailure.retryAfterSeconds) }
    return nativeJson(request, {
      ...analysis.result,
      ...(providerFailure ? { providerFailure } : {}),
      traceId: guard.context.traceId,
    }, { status: analysis.status, headers })
  } catch (error) {
    const status = error instanceof ImageUploadError ? error.status : 500
    const code = error instanceof ImageUploadError ? error.message : "food_scan_failed"
    return nativeJson(request, { error: code, traceId: guard.context.traceId }, { status })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
