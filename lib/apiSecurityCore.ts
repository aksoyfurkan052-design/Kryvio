const nativeOrigins = new Set(["https://localhost", "capacitor://localhost"])

export type SecureApiContext = {
  requestId: string
  traceId: string
}

export function validateApiRequest(request: Request, options: {
  methods?: string | readonly string[]
  contentTypes?: string[]
  maxBytes?: number
  requireIdempotency?: boolean
} = {}): { ok: true; context: SecureApiContext } | { ok: false; error: string; status: number } {
  const methods = typeof options.methods === "string" ? [options.methods] : options.methods
  if (methods?.length && !methods.includes(request.method.toUpperCase())) return { ok: false, error: "method_not_allowed", status: 405 }

  const origin = request.headers.get("origin")
  if (origin && !trustedOrigins(request).has(origin)) return { ok: false, error: "origin_not_allowed", status: 403 }

  const lengthHeader = request.headers.get("content-length")
  if (lengthHeader && !/^\d+$/.test(lengthHeader)) return { ok: false, error: "invalid_content_length", status: 400 }
  const length = Number(lengthHeader || 0)
  if (options.maxBytes && length > options.maxBytes) return { ok: false, error: "payload_too_large", status: 413 }

  if (options.contentTypes?.length) {
    const contentType = (request.headers.get("content-type") || "").split(";", 1)[0].trim().toLowerCase()
    if (!options.contentTypes.includes(contentType)) return { ok: false, error: "unsupported_content_type", status: 415 }
  }

  const rawId = request.headers.get("idempotency-key") || request.headers.get("x-request-id") || ""
  if (options.requireIdempotency && !validUuid(rawId)) return { ok: false, error: "idempotency_key_required", status: 400 }
  return {
    ok: true,
    context: {
      requestId: validUuid(rawId) ? rawId : crypto.randomUUID(),
      traceId: crypto.randomUUID(),
    },
  }
}

export function sanitizedError(error: unknown) {
  if (error instanceof Error && error.name === "AbortError") return "request_timeout"
  return "request_failed"
}

export function hasOnlyAllowedJsonKeys(value: unknown, allowedKeys: readonly string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false
  const prototype = Object.getPrototypeOf(value)
  if (prototype !== Object.prototype && prototype !== null) return false
  const allowed = new Set(allowedKeys)
  return Object.keys(value).every((key) => allowed.has(key) && !["__proto__", "constructor", "prototype"].includes(key))
}

function trustedOrigins(request: Request) {
  const origins = new Set(nativeOrigins)
  origins.add(new URL(request.url).origin)
  for (const value of [process.env.NEXT_PUBLIC_APP_URL, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!value) continue
    try { origins.add(new URL(value).origin) } catch { /* invalid deployment config is handled elsewhere */ }
  }
  return origins
}

function validUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}
