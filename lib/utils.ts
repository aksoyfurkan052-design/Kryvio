import { dayKeyAt, runtimeTimeZone } from "@kryvio/core"

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ")
}

export function id(prefix = "id") {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`
}

export function number(value: number) {
  return new Intl.NumberFormat("de-AT").format(Math.round(value))
}

export function todayKey(date = new Date(), timeZone?: string) {
  return dayKeyAt(date, timeZone || runtimeTimeZone())
}

export function timeZoneHeaders() {
  return { "X-Kryvio-Timezone": runtimeTimeZone() }
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function ageMultiplier(age: number) {
  if (age < 16) return 0.72
  if (age < 18) return 0.84
  if (age < 23) return 0.94
  if (age < 36) return 1
  if (age < 46) return 0.94
  if (age < 56) return 0.86
  return 0.76
}

export function estimateOneRepMax(weight: number, reps: number) {
  if (reps <= 1) return weight
  return Math.round(weight * (1 + reps / 30))
}

export function percent(value: number, target: number) {
  if (!target) return 0
  return Math.min(100, Math.round((value / target) * 100))
}
