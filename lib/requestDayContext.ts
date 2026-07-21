import { createDayContext, normalizeTimeZone, type DayContext } from "@kryvio/core"

export const KRYVIO_TIME_ZONE_HEADER = "x-kryvio-timezone"

export function requestTimeZone(request: Request): string {
  return normalizeTimeZone(request.headers.get(KRYVIO_TIME_ZONE_HEADER))
}

export function dayContextForRequest(request: Request, explicitDayKey?: unknown, now: Date | string | number = new Date()): DayContext {
  return createDayContext({ explicitDayKey, now, timeZone: requestTimeZone(request) })
}
