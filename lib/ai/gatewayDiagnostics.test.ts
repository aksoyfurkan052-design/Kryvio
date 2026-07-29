import { afterEach, describe, expect, it, vi } from "vitest"
import { gatewayFailureDiagnostics } from "./gatewayDiagnostics"

afterEach(() => {
  vi.useRealTimers()
})

describe("AI gateway failure diagnostics", () => {
  it("classifies an expired Preview credential without exposing a response body", () => {
    const diagnostics = gatewayFailureDiagnostics({
      name: "AI_APICallError",
      message: "Gateway authentication failed",
      statusCode: 401,
      responseBody: "{\"error\":{\"code\":\"authentication_error\",\"secret\":\"must-not-leak\"}}",
      responseHeaders: { "x-request-id": "provider-request-1" },
      isRetryable: false,
    })

    expect(diagnostics).toEqual({
      classification: "invalid_configuration",
      reason: "gateway_authentication_failed",
      errorName: "AI_APICallError",
      statusCode: 401,
      providerRequestId: "provider-request-1",
      retryable: false,
    })
    expect(JSON.stringify(diagnostics)).not.toContain("must-not-leak")
  })

  it("retains only safe machine-readable error identifiers", () => {
    expect(gatewayFailureDiagnostics({
      name: "AI_LoadAPIKeyError",
      code: "gateway_key_missing",
      message: "configuration unavailable",
    })).toMatchObject({
      errorName: "AI_LoadAPIKeyError",
      errorCode: "gateway_key_missing",
    })
    expect(gatewayFailureDiagnostics({
      name: "unsafe name with spaces",
      code: "secret=value",
    })).not.toHaveProperty("errorName")
  })

  it("unwraps retried provider failures and preserves Retry-After", () => {
    const diagnostics = gatewayFailureDiagnostics({
      name: "RetryError",
      errors: [{
        statusCode: 429,
        responseHeaders: { "Retry-After": "12", "x-ai-gateway-request-id": "gateway-request-2" },
        isRetryable: true,
      }],
    })

    expect(diagnostics).toMatchObject({
      classification: "rate_limit",
      reason: "gateway_rate_limited",
      statusCode: 429,
      retryAfterSeconds: 12,
      providerRequestId: "gateway-request-2",
      retryable: true,
    })
  })

  it.each([
    [{ statusCode: 404, message: "model not found" }, "unsupported_model"],
    [{ statusCode: 415, message: "unsupported media type" }, "malformed_request"],
    [{ statusCode: 503, message: "upstream proxy failure" }, "upstream_5xx"],
    [{ statusCode: 503, message: "service temporarily unavailable" }, "provider_outage"],
    [{ name: "AbortError", message: "request aborted" }, "timeout"],
    [{ message: "API key is missing" }, "missing_configuration"],
    [{ message: "review_signing_not_configured" }, "missing_configuration"],
  ])("classifies %j as %s", (error, classification) => {
    expect(gatewayFailureDiagnostics(error).classification).toBe(classification)
  })

  it("turns an HTTP-date Retry-After into bounded seconds", () => {
    vi.useFakeTimers()
    vi.setSystemTime("2026-07-27T12:00:00.000Z")
    const diagnostics = gatewayFailureDiagnostics({
      statusCode: 503,
      responseHeaders: { "retry-after": "Mon, 27 Jul 2026 12:00:05 GMT" },
    })
    expect(diagnostics.retryAfterSeconds).toBe(5)
  })
})
