import { isExpectedPreviewTarget } from "@/lib/environment/previewTarget"

export const KRYVIO_TEST_NOW_HEADER = "X-Kryvio-Test-Now"
const MAX_QA_CLOCK_OFFSET_MS = 3 * 24 * 60 * 60 * 1000

type QaClockEnvironment = {
  VERCEL_ENV?: string
  KRYVIO_EXPECTED_PREVIEW_PROJECT_REF?: string
  NEXT_PUBLIC_SUPABASE_URL?: string
}

export type QaRequestClock = {
  now: Date
  active: boolean
}

export function resolveQaRequestClock(
  request: Request,
  options: { actualNow?: Date; env?: QaClockEnvironment } = {},
): QaRequestClock {
  const actualNow = options.actualNow ?? new Date()
  const requestedNow = request.headers.get(KRYVIO_TEST_NOW_HEADER)
  if (!requestedNow) return { now: actualNow, active: false }

  const env = options.env ?? {
    VERCEL_ENV: process.env.VERCEL_ENV,
    KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: process.env.KRYVIO_EXPECTED_PREVIEW_PROJECT_REF,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  }
  const platform = request.headers.get("X-Kryvio-Platform")
  if (platform !== "android" || !isExpectedPreviewTarget(env)) return { now: actualNow, active: false }

  const parsed = new Date(requestedNow)
  if (Number.isNaN(parsed.getTime())) return { now: actualNow, active: false }
  if (Math.abs(parsed.getTime() - actualNow.getTime()) > MAX_QA_CLOCK_OFFSET_MS) {
    return { now: actualNow, active: false }
  }
  return { now: parsed, active: true }
}
