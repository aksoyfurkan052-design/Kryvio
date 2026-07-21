import type { Session } from "@supabase/supabase-js"

const DEFAULT_REFRESH_SKEW_SECONDS = 90

export function sessionNeedsRefresh(
  session: Pick<Session, "expires_at"> | null | undefined,
  nowSeconds = Math.floor(Date.now() / 1000),
  skewSeconds = DEFAULT_REFRESH_SKEW_SECONDS,
) {
  if (!session?.expires_at) return true
  return session.expires_at <= nowSeconds + Math.max(0, skewSeconds)
}
