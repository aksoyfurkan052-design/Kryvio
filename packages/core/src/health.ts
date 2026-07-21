export type HealthSignalKey = "sleep" | "hrv" | "restingHeartRate" | "steps" | "activeEnergy"

export interface HealthSignalFreshness {
  updatedAt: string | null
  ageHours: number | null
  stale: boolean
  source: string | null
}

export interface HealthDashboardSnapshot extends Record<string, unknown> {
  date_key: string | null
  sleep_minutes: number | null
  hrv_ms: number | null
  hrv_method: string | null
  resting_heart_rate: number | null
  steps: number | null
  active_energy_kcal: number | null
  source: string | null
  source_updated_at: string | null
  available_signals: number
  total_signals: 5
  coverage: number
  has_data: boolean
  signal_freshness: Record<HealthSignalKey, HealthSignalFreshness>
}

type HealthRow = Record<string, unknown>

const emptyFreshness: HealthSignalFreshness = { updatedAt: null, ageHours: null, stale: false, source: null }

export function buildHealthDashboardSnapshot(rows: HealthRow[], now = new Date()): HealthDashboardSnapshot {
  const ordered = [...rows].sort((left, right) => rowTimestamp(right) - rowTimestamp(left))
  const sleep = pickSignal(ordered, ["sleep_minutes", "sleepMinutes"], now, 0, 1_440)
  const hrv = pickSignal(ordered, ["hrv_ms", "hrvMs"], now, 0, 500)
  const restingHeartRate = pickSignal(ordered, ["resting_heart_rate", "restingHeartRate"], now, 20, 250)
  const steps = pickSignal(ordered, ["steps"], now, 0, 200_000)
  const activeEnergy = pickSignal(ordered, ["active_energy_kcal", "activeEnergyKcal", "active_energy"], now, 0, 10_000)
  const selected = [sleep, hrv, restingHeartRate, steps, activeEnergy].filter((item) => item.value !== null)
  const latest = selected.sort((left, right) => right.timestamp - left.timestamp)[0]
  const availableSignals = selected.length

  return {
    date_key: latest?.row ? stringValue(latest.row.date_key ?? latest.row.dateKey) : null,
    sleep_minutes: sleep.value,
    hrv_ms: hrv.value,
    hrv_method: hrv.row ? stringValue(hrv.row.hrv_method ?? hrv.row.hrvMethod) : null,
    resting_heart_rate: restingHeartRate.value,
    steps: steps.value,
    active_energy_kcal: activeEnergy.value,
    source: latest?.row ? stringValue(latest.row.source) : null,
    source_updated_at: latest?.freshness.updatedAt ?? null,
    available_signals: availableSignals,
    total_signals: 5,
    coverage: availableSignals / 5,
    has_data: availableSignals > 0,
    signal_freshness: {
      sleep: sleep.freshness,
      hrv: hrv.freshness,
      restingHeartRate: restingHeartRate.freshness,
      steps: steps.freshness,
      activeEnergy: activeEnergy.freshness,
    },
  }
}

function pickSignal(rows: HealthRow[], keys: string[], now: Date, minimumExclusive: number, maximum: number) {
  for (const row of rows) {
    const value = keys.map((key) => numberValue(row[key])).find((candidate) => candidate !== null && candidate > minimumExclusive && candidate <= maximum)
    if (value === undefined) continue
    const timestamp = rowTimestamp(row)
    const ageHours = timestamp > 0 ? Math.max(0, (now.getTime() - timestamp) / 3_600_000) : null
    return {
      value,
      row,
      timestamp,
      freshness: {
        updatedAt: timestamp > 0 ? new Date(timestamp).toISOString() : null,
        ageHours: ageHours === null ? null : Math.round(ageHours * 10) / 10,
        stale: ageHours !== null && ageHours > 48,
        source: stringValue(row.source),
      } satisfies HealthSignalFreshness,
    }
  }
  return { value: null, row: null, timestamp: 0, freshness: { ...emptyFreshness } }
}

function rowTimestamp(row: HealthRow) {
  const candidates = [row.source_updated_at, row.sourceUpdatedAt, row.updated_at, row.updatedAt, row.created_at, row.createdAt]
  for (const candidate of candidates) {
    const timestamp = Date.parse(String(candidate ?? ""))
    if (Number.isFinite(timestamp)) return timestamp
  }
  const date = Date.parse(`${String(row.date_key ?? row.dateKey ?? "")}T12:00:00.000Z`)
  return Number.isFinite(date) ? date : 0
}

function numberValue(value: unknown) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function stringValue(value: unknown) {
  const result = String(value ?? "").trim()
  return result || null
}
