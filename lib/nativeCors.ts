import { NextResponse } from "next/server"

const nativeOrigins = new Set(["https://localhost", "capacitor://localhost"])

function headersFor(request: Request, methods: string) {
  const origin = request.headers.get("origin") || ""
  if (!nativeOrigins.has(origin)) return null
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Idempotency-Key, X-Request-ID, X-Kryvio-Platform, X-Kryvio-Timezone, X-Kryvio-Test-Now",
    "Access-Control-Allow-Methods": methods,
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  }
}

export function nativeJson(request: Request, body: unknown, init?: ResponseInit, methods = "GET, POST, PUT, OPTIONS") {
  const response = NextResponse.json(body, init)
  return withNativeCors(request, response, methods)
}

export function withNativeCors(request: Request, response: NextResponse, methods = "GET, POST, PUT, OPTIONS") {
  const headers = headersFor(request, methods)
  if (headers) Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
  return response
}

export function nativePreflight(request: Request, methods: string) {
  const headers = headersFor(request, methods)
  if (!headers) return new NextResponse(null, { status: 204 })
  return new NextResponse(null, { status: 204, headers })
}
