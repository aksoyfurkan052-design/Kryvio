export type GatewayFailureClassification =
  | "missing_configuration"
  | "invalid_configuration"
  | "provider_outage"
  | "rate_limit"
  | "unsupported_model"
  | "malformed_request"
  | "timeout"
  | "upstream_5xx"
  | "unknown"

export type GatewayFailureDiagnostics = {
  classification: GatewayFailureClassification
  reason: string
  errorName?: string
  errorCode?: string
  statusCode?: number
  retryAfterSeconds?: number
  providerRequestId?: string
  retryable: boolean
}

export function gatewayFailureDiagnostics(error: unknown): GatewayFailureDiagnostics {
  const source = diagnosticSource(error)
  const statusCode = finiteStatus(source.statusCode)
  const message = `${source.message ?? ""} ${source.responseBody ?? ""}`.trim()
  const classification = classifyFailure(statusCode, source.name, message)
  const errorName = safeIdentifier(source.name)
  const errorCode = safeIdentifier(source.code)
  const retryAfterSeconds = parseRetryAfter(headerValue(source.responseHeaders, "retry-after"))
  const providerRequestId = firstHeader(source.responseHeaders, [
    "x-ai-gateway-request-id",
    "x-request-id",
    "request-id",
    "x-vercel-id",
  ])

  return {
    classification,
    reason: failureReason(classification, statusCode),
    ...(errorName ? { errorName } : {}),
    ...(errorCode ? { errorCode } : {}),
    ...(statusCode === undefined ? {} : { statusCode }),
    ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
    ...(providerRequestId ? { providerRequestId } : {}),
    retryable: source.isRetryable === true
      || classification === "provider_outage"
      || classification === "rate_limit"
      || classification === "timeout"
      || classification === "upstream_5xx",
  }
}

function safeIdentifier(value: unknown) {
  if (typeof value !== "string") return undefined
  const normalized = value.trim()
  return /^[A-Za-z0-9_.:-]{1,80}$/.test(normalized) ? normalized : undefined
}

function classifyFailure(
  statusCode: number | undefined,
  name: string | undefined,
  message: string,
): GatewayFailureClassification {
  if (/api key.*(missing|required)|missing.*api key|not[ _]configured|configuration[ _].*missing/i.test(message)) {
    return "missing_configuration"
  }
  if (statusCode === 401 || statusCode === 402 || statusCode === 403) return "invalid_configuration"
  if (statusCode === 429) return "rate_limit"
  if (statusCode === 408 || /abort|timed?\s*out|timeout/i.test(`${name ?? ""} ${message}`)) return "timeout"
  if (
    statusCode === 404
    || statusCode === 400 && /model.*(invalid|unknown|unsupported|not found)|unsupported.*model/i.test(message)
  ) return "unsupported_model"
  if (statusCode === 400 || statusCode === 413 || statusCode === 415 || statusCode === 422) return "malformed_request"
  if (statusCode === 503 && /outage|overloaded|temporarily unavailable|service unavailable/i.test(message)) {
    return "provider_outage"
  }
  if (statusCode !== undefined && statusCode >= 500) return "upstream_5xx"
  return "unknown"
}

function failureReason(classification: GatewayFailureClassification, statusCode?: number) {
  if (classification === "missing_configuration") return "gateway_not_configured"
  if (classification === "invalid_configuration") return "gateway_authentication_failed"
  if (classification === "rate_limit") return "gateway_rate_limited"
  if (classification === "unsupported_model") return "gateway_model_invalid"
  if (classification === "malformed_request") return statusCode === 400 ? "gateway_request_invalid" : "gateway_payload_invalid"
  if (classification === "timeout") return "gateway_timeout"
  if (classification === "provider_outage" || classification === "upstream_5xx") return "gateway_unavailable"
  return "gateway_unavailable"
}

function diagnosticSource(error: unknown) {
  const queue = [error]
  const visited = new Set<unknown>()
  let fallback = recordValue(error)

  while (queue.length) {
    const candidate = queue.shift()
    if (!candidate || visited.has(candidate)) continue
    visited.add(candidate)
    const record = recordValue(candidate)
    if (Object.keys(record).length) fallback = record
    if (finiteStatus(record.statusCode) !== undefined || record.responseHeaders || record.responseBody) {
      return record
    }
    if (record.cause) queue.push(record.cause)
    if (record.lastError) queue.push(record.lastError)
    if (Array.isArray(record.errors)) queue.unshift(...[...record.errors].reverse())
  }

  return fallback
}

function recordValue(value: unknown): Record<string, any> {
  if (!value || typeof value !== "object") {
    return typeof value === "string" ? { message: value } : {}
  }
  return value as Record<string, any>
}

function finiteStatus(value: unknown) {
  const status = Number(value)
  return Number.isInteger(status) && status >= 100 && status <= 599 ? status : undefined
}

function firstHeader(headers: unknown, names: string[]) {
  for (const name of names) {
    const value = headerValue(headers, name)
    if (value) return value
  }
  return undefined
}

function headerValue(headers: unknown, name: string) {
  if (!headers || typeof headers !== "object") return undefined
  if (headers instanceof Headers) return headers.get(name) ?? undefined
  const entries = Object.entries(headers as Record<string, unknown>)
  const match = entries.find(([key]) => key.toLowerCase() === name.toLowerCase())
  return typeof match?.[1] === "string" && match[1].trim() ? match[1].trim() : undefined
}

function parseRetryAfter(value: string | undefined) {
  if (!value) return undefined
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds)
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return undefined
  return Math.max(0, Math.ceil((timestamp - Date.now()) / 1000))
}
