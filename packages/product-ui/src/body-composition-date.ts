export function bodyCompositionDateToIso(value: string, now = new Date()) {
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, Math.max(0, month - 1), day, 12, 0, 0, 0)
  if (!Number.isFinite(date.getTime()) || localCalendarDate(date) !== value) return now.toISOString()
  if (localCalendarDate(now) === value && date.getTime() > now.getTime()) return now.toISOString()
  return date.toISOString()
}

function localCalendarDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}
