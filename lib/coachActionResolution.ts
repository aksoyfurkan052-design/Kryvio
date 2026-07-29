export type CanonicalRecommendationRef = {
  id: string
  version: string
  dateKey: string
}

export type StoredCoachProposal = {
  id: string
  action_type: string
  route: string
  payload: unknown
  status: string
  resolved_at?: string | null
}

export function recommendationRefFromRow(row: Record<string, unknown> | null | undefined): CanonicalRecommendationRef | null {
  if (!row || typeof row.id !== "string" || typeof row.date_key !== "string" || typeof row.rule_version !== "string" || typeof row.generated_at !== "string") return null
  return {
    id: row.id,
    dateKey: row.date_key,
    version: [row.id, row.rule_version, typeof row.model_version === "string" && row.model_version ? row.model_version : "rules", row.generated_at].join(":"),
  }
}

export function recommendationRefFromProposal(payloadValue: unknown): CanonicalRecommendationRef | null {
  const payload = recordValue(payloadValue)
  const id = stringValue(payload.recommendationId)
  const version = stringValue(payload.recommendationVersion)
  const dateKey = stringValue(payload.recommendationDateKey)
  return id && version && dateKey ? { id, version, dateKey } : null
}

export function proposalRecommendationState(payload: unknown, current: CanonicalRecommendationRef | null): "current" | "legacy" | "stale" {
  const expected = recommendationRefFromProposal(payload)
  if (!expected) return "legacy"
  if (!current) return "stale"
  return expected.id === current.id && expected.version === current.version && expected.dateKey === current.dateKey ? "current" : "stale"
}

export function replayCoachResolution(proposal: StoredCoachProposal, requestedStatus: "accepted" | "dismissed") {
  if (proposal.status !== requestedStatus) return null
  const payload = recordValue(proposal.payload)
  const mutatesTarget = proposal.action_type === "adjust_targets" && requestedStatus === "accepted"
  return {
    proposalId: proposal.id,
    status: requestedStatus,
    route: proposal.route,
    actionType: proposal.action_type,
    applied: mutatesTarget,
    before: mutatesTarget ? { caloriesTarget: numberValue(payload.before) } : null,
    after: mutatesTarget ? { caloriesTarget: numberValue(payload.after) } : null,
    replayed: true,
  }
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : ""
}

function numberValue(value: unknown) {
  const result = Number(value)
  return Number.isFinite(result) ? result : 0
}
