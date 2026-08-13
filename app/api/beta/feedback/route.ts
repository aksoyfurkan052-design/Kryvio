import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { betaFeedbackSchema } from "@/lib/beta"
import { authenticateRequest, getBetaAccess } from "@/lib/serverAuth"
import { validateApiRequest } from "@/lib/apiSecurity"
import { consumeRouteQuota } from "@/lib/rateLimit"
import { ImageUploadError, sanitizeImageBytes } from "@/lib/imageUpload"

const imageTypes = new Set(["image/png", "image/jpeg", "image/webp"])

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["multipart/form-data"], maxBytes: 3_500_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const traceId = guard.context.traceId
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId }, { status: 401 })

  const betaAccess = await getBetaAccess(context)
  if (!betaAccess.granted) return nativeJson(request, { error: "beta_access_required", traceId }, { status: 403 })
  const quota = await consumeRouteQuota({ userId: context.user.id, bucket: "beta_feedback", requestId: guard.context.requestId, limit: 10, windowSeconds: 3_600 })
  if (!quota.allowed) return nativeJson(request, { error: quota.unavailable ? "rate_limit_unavailable" : "rate_limit_exceeded", traceId }, { status: quota.unavailable ? 503 : 429, headers: { "Retry-After": String(Math.max(1, quota.retryAfter)) } })

  const form = await request.formData().catch(() => null)
  if (!form) return nativeJson(request, { error: "invalid_form", traceId }, { status: 400 })

  const input = betaFeedbackSchema.safeParse({
    category: form.get("category"),
    message: form.get("message"),
    platform: form.get("platform"),
    appVersion: form.get("appVersion"),
    route: form.get("route"),
    locale: form.get("locale"),
  })
  if (!input.success) return nativeJson(request, { error: "invalid_feedback", traceId }, { status: 400 })

  const id = crypto.randomUUID()
  const screenshot = form.get("screenshot")
  let screenshotPath: string | null = null

  if (screenshot instanceof File && screenshot.size > 0) {
    if (screenshot.size > 3 * 1024 * 1024 || !imageTypes.has(screenshot.type)) {
      return nativeJson(request, { error: "invalid_screenshot", traceId }, { status: 400 })
    }
    const bytes = new Uint8Array(await screenshot.arrayBuffer())
    if (!validImageSignature(bytes, screenshot.type)) return nativeJson(request, { error: "invalid_screenshot", traceId }, { status: 400 })
    let sanitized: Buffer
    try { sanitized = await sanitizeImageBytes(bytes, { maxPixels: 12_000_000, maxDimension: 2000, quality: 84 }) }
    catch (error) {
      const status = error instanceof ImageUploadError ? error.status : 400
      return nativeJson(request, { error: "invalid_screenshot", traceId }, { status })
    }
    screenshotPath = `${context.user.id}/${id}.jpg`
    const { error } = await context.supabase.storage.from("beta-feedback").upload(screenshotPath, sanitized, { contentType: "image/jpeg", upsert: false })
    if (error) return nativeJson(request, { error: "screenshot_upload_failed", traceId }, { status: 500 })
  }

  const { error } = await context.supabase.from("beta_feedback").insert({
    id,
    user_id: context.user.id,
    category: input.data.category,
    message: input.data.message,
    screenshot_path: screenshotPath,
    platform: input.data.platform,
    app_version: input.data.appVersion,
    route: input.data.route,
    locale: input.data.locale,
  })
  if (error) {
    if (screenshotPath) await context.supabase.storage.from("beta-feedback").remove([screenshotPath])
    return nativeJson(request, { error: "feedback_save_failed", traceId }, { status: 500 })
  }

  console.info(JSON.stringify({ traceId, severity: "info", event: "beta_feedback_created", platform: input.data.platform, timestamp: new Date().toISOString() }))
  return nativeJson(request, { id, createdAt: new Date().toISOString(), traceId }, { status: 201 })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}

function validImageSignature(bytes: Uint8Array, mime: string) {
  if (mime === "image/png") return bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)
  if (mime === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (mime === "image/webp") return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  return false
}
