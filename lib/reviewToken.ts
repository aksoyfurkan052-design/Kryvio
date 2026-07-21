import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"

export function signReviewToken(payload: Record<string, unknown>, options: { ttlMs?: number; purpose?: string } = {}) {
  const body = Buffer.from(JSON.stringify({ ...payload, purpose: options.purpose, exp: Date.now() + (options.ttlMs ?? 20 * 60 * 1000) })).toString("base64url")
  return `${body}.${signature(body)}`
}

export function verifyReviewToken<T extends Record<string, unknown>>(token: string, expectedPurpose?: string): T | null {
  const [body, supplied] = token.split(".")
  if (!body || !supplied) return null
  const expected = signature(body)
  const a = Buffer.from(supplied)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & { exp?: number }
    if (typeof parsed.exp !== "number" || parsed.exp <= Date.now()) return null
    if (expectedPurpose && parsed.purpose !== expectedPurpose) return null
    return parsed
  } catch {
    return null
  }
}

function signature(body: string) {
  const secret = process.env.COACH_REVIEW_SIGNING_SECRET
  if (!secret || secret.length < 32) throw new Error("review_signing_not_configured")
  return createHmac("sha256", secret).update(body).digest("base64url")
}
