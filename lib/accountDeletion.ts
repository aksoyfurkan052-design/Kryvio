export function hasRecentAuthentication(lastSignInAt: string | null | undefined, now = Date.now(), maxAgeMs = 15 * 60_000) {
  if (!lastSignInAt) return false
  const timestamp = Date.parse(lastSignInAt)
  return Number.isFinite(timestamp) && timestamp <= now && now - timestamp <= maxAgeMs
}
