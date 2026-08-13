import type { BetaAccess, BetaAccessStatus, IntroState } from "./contracts"

type BetaAccessRow = {
  status?: unknown
  plan?: unknown
  source?: unknown
  expires_at?: unknown
  expiresAt?: unknown
  accepted_at?: unknown
  acceptedAt?: unknown
} | null | undefined

const accessStatuses = new Set<BetaAccessStatus>(["owner", "invited", "accepted", "public", "expired", "denied"])

export function normalizeBetaAccess(row: BetaAccessRow, now = new Date()): BetaAccess {
  if (!row) return deniedAccess()

  const rawStatus = typeof row.status === "string" && accessStatuses.has(row.status as BetaAccessStatus)
    ? row.status as BetaAccessStatus
    : "denied"
  const expiresAt = stringValue(row.expires_at) ?? stringValue(row.expiresAt)
  const acceptedAt = stringValue(row.accepted_at) ?? stringValue(row.acceptedAt)
  const expired = Boolean(expiresAt && Number.isFinite(Date.parse(expiresAt)) && Date.parse(expiresAt) <= now.getTime())
  const status: BetaAccessStatus = expired ? "expired" : rawStatus
  const granted = !expired && (status === "owner" || status === "invited" || status === "accepted" || status === "public")
  const plan = granted && row.plan === "pro" ? "pro" : granted && row.plan === "ultra" ? "ultra" : "free"
  const source = status === "owner" ? "owner" : status === "public" ? "public" : granted ? "invite" : "none"

  return {
    granted,
    status,
    plan,
    source,
    ...(expiresAt ? { expiresAt } : {}),
    ...(acceptedAt ? { acceptedAt } : {}),
  }
}

export function deniedAccess(): BetaAccess {
  return { granted: false, status: "denied", plan: "free", source: "none" }
}

export function publicAccess(): BetaAccess {
  return { granted: true, status: "public", plan: "free", source: "public" }
}

export function createIntroState(version: string, seenVersion: string | null, reducedMotion: boolean): IntroState {
  return { version: version.trim() || "unknown", seenVersion, reducedMotion }
}

export function shouldShowSignatureIntro(state: IntroState): boolean {
  return !state.reducedMotion && state.version !== state.seenVersion
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value : undefined
}
