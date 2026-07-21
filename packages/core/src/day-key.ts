export const DEFAULT_TIME_ZONE = "UTC"

export interface DayContext {
  dayKey: string
  timeZone: string
  startAt: string
  endAt: string
}

export function normalizeTimeZone(value: unknown, fallback = DEFAULT_TIME_ZONE): string {
  const candidate = typeof value === "string" ? value.trim() : ""
  if (isTimeZone(candidate)) return candidate
  return isTimeZone(fallback) ? fallback : DEFAULT_TIME_ZONE
}

export function runtimeTimeZone(): string {
  try {
    return normalizeTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  } catch {
    return DEFAULT_TIME_ZONE
  }
}

export function isDayKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function dayKeyAt(value: Date | string | number = new Date(), timeZone = DEFAULT_TIME_ZONE): string {
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) throw new RangeError("invalid_date")
  const parts = dateParts(date, normalizeTimeZone(timeZone))
  return `${parts.year}-${two(parts.month)}-${two(parts.day)}`
}

export function hourAt(value: Date | string | number = new Date(), timeZone = DEFAULT_TIME_ZONE): number {
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) throw new RangeError("invalid_date")
  const hour = new Intl.DateTimeFormat("en-US", { timeZone: normalizeTimeZone(timeZone), hour: "2-digit", hourCycle: "h23" })
    .formatToParts(date)
    .find((part) => part.type === "hour")?.value
  return Number(hour ?? 0)
}

export function resolveDayKey(input: { explicitDayKey?: unknown; now?: Date | string | number; timeZone?: unknown }): string {
  if (isDayKey(input.explicitDayKey)) return input.explicitDayKey
  return dayKeyAt(input.now ?? new Date(), normalizeTimeZone(input.timeZone))
}

export function addDaysToDayKey(dayKey: string, days: number): string {
  if (!isDayKey(dayKey) || !Number.isInteger(days)) throw new RangeError("invalid_day_key")
  const [year, month, day] = dayKey.split("-").map(Number)
  const value = new Date(Date.UTC(year, month - 1, day + days))
  return `${value.getUTCFullYear()}-${two(value.getUTCMonth() + 1)}-${two(value.getUTCDate())}`
}

export function dayBoundsUtc(dayKey: string, timeZone = DEFAULT_TIME_ZONE): { start: Date; end: Date } {
  if (!isDayKey(dayKey)) throw new RangeError("invalid_day_key")
  const zone = normalizeTimeZone(timeZone)
  return {
    start: firstInstantOfDay(dayKey, zone),
    end: firstInstantOfDay(addDaysToDayKey(dayKey, 1), zone),
  }
}

export function createDayContext(input: { explicitDayKey?: unknown; now?: Date | string | number; timeZone?: unknown } = {}): DayContext {
  const timeZone = normalizeTimeZone(input.timeZone)
  const dayKey = resolveDayKey({ explicitDayKey: input.explicitDayKey, now: input.now, timeZone })
  const bounds = dayBoundsUtc(dayKey, timeZone)
  return { dayKey, timeZone, startAt: bounds.start.toISOString(), endAt: bounds.end.toISOString() }
}

function firstInstantOfDay(dayKey: string, timeZone: string) {
  const [year, month, day] = dayKey.split("-").map(Number)
  const anchor = Date.UTC(year, month - 1, day)
  let low = anchor - 36 * 60 * 60 * 1000
  let high = anchor + 36 * 60 * 60 * 1000
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (dayKeyAt(middle, timeZone) < dayKey) low = middle + 1
    else high = middle
  }
  return new Date(low)
}

function dateParts(date: Date, timeZone: string) {
  const result: Record<string, number> = {}
  for (const part of new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)) {
    if (part.type === "year" || part.type === "month" || part.type === "day") result[part.type] = Number(part.value)
  }
  return { year: result.year, month: result.month, day: result.day }
}

function isTimeZone(value: string) {
  if (!value || value.length > 100) return false
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(0)
    return true
  } catch {
    return false
  }
}

function two(value: number) {
  return String(value).padStart(2, "0")
}
