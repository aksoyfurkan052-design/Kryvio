import { dayKeyAt } from "@kryvio/core"

export function currentHealthSyncDayKey(timeZone: string, now = new Date()) {
  return dayKeyAt(now, timeZone)
}
