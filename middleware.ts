import { NextResponse, type NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  if (process.env.VERCEL_ENV === "production" && /^\/(debug|developer|launch)(?:\/|$)/.test(request.nextUrl.pathname)) {
    return new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } })
  }
  const nonce = btoa(crypto.randomUUID())
  const preview = process.env.VERCEL_ENV !== "production"
  const dev = process.env.NODE_ENV !== "production"
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https://*.supabase.co https://images.openfoodfacts.org https://static.openfoodfacts.org",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.posthog.com https://*.i.posthog.com https://*.vercel-insights.com",
    "media-src 'self' blob: https://*.supabase.co",
    "frame-src https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(preview ? [] : ["upgrade-insecure-requests"]),
  ]
  const policy = directives.join("; ")
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-nonce", nonce)
  requestHeaders.set("Content-Security-Policy", policy)
  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set(preview ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", policy)
  return response
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif)$).*)", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] }],
}
