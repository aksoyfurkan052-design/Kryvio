import { describe, expect, it } from "vitest"
import { createDayContext } from "@kryvio/core"
import { KRYVIO_TEST_NOW_HEADER, resolveQaRequestClock } from "./testClock"

const previewEnv = {
  VERCEL_ENV: "preview",
  KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: "preview-ref",
  NEXT_PUBLIC_SUPABASE_URL: "https://preview-ref.supabase.co",
}

function request(testNow: string, platform = "android") {
  return new Request("https://preview.kryvio.test/api/app/bootstrap", {
    headers: {
      [KRYVIO_TEST_NOW_HEADER]: testNow,
      "X-Kryvio-Platform": platform,
    },
  })
}

describe("Preview request test clock", () => {
  it("accepts a bounded Android clock only on the expected Preview target", () => {
    const actualNow = new Date("2026-07-27T21:58:00.000Z")
    const clock = resolveQaRequestClock(request("2026-07-28T00:02:00.000Z"), { actualNow, env: previewEnv })
    expect(clock).toEqual({ now: new Date("2026-07-28T00:02:00.000Z"), active: true })
  })

  it("is disabled for Production, a mismatched project and non-Android requests", () => {
    const actualNow = new Date("2026-07-27T21:58:00.000Z")
    expect(resolveQaRequestClock(request("2026-07-28T00:02:00.000Z"), {
      actualNow,
      env: { ...previewEnv, VERCEL_ENV: "production" },
    })).toEqual({ now: actualNow, active: false })
    expect(resolveQaRequestClock(request("2026-07-28T00:02:00.000Z"), {
      actualNow,
      env: { ...previewEnv, NEXT_PUBLIC_SUPABASE_URL: "https://another-ref.supabase.co" },
    })).toEqual({ now: actualNow, active: false })
    expect(resolveQaRequestClock(request("2026-07-28T00:02:00.000Z", "web"), {
      actualNow,
      env: previewEnv,
    })).toEqual({ now: actualNow, active: false })
  })

  it("rejects invalid and unbounded offsets without changing the system clock", () => {
    const actualNow = new Date("2026-07-27T21:58:00.000Z")
    expect(resolveQaRequestClock(request("not-a-date"), { actualNow, env: previewEnv }).active).toBe(false)
    expect(resolveQaRequestClock(request("2026-08-05T00:00:00.000Z"), { actualNow, env: previewEnv }).active).toBe(false)
    expect(actualNow.toISOString()).toBe("2026-07-27T21:58:00.000Z")
  })

  it.each([
    ["Europe/Vienna", "2026-03-28T22:59:00.000Z", "2026-03-28"],
    ["Europe/Vienna", "2026-03-28T23:01:00.000Z", "2026-03-29"],
    ["Europe/Vienna", "2026-10-24T21:59:00.000Z", "2026-10-24"],
    ["Europe/Vienna", "2026-10-24T22:01:00.000Z", "2026-10-25"],
    ["America/New_York", "2026-07-28T03:59:00.000Z", "2026-07-27"],
    ["America/New_York", "2026-07-28T04:01:00.000Z", "2026-07-28"],
  ])("keeps day boundaries timezone- and DST-aware for %s at %s", (timeZone, now, dayKey) => {
    expect(createDayContext({ now, timeZone }).dayKey).toBe(dayKey)
  })
})
