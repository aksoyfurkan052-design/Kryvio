import { createClient, type Session } from "@supabase/supabase-js"
import { secureStorage } from "./secureStorage"
import { sessionNeedsRefresh } from "./sessionFreshness"

export const mobileConfigured = Boolean(__SUPABASE_URL__ && __SUPABASE_PUBLISHABLE_KEY__)
export const supabase = mobileConfigured ? createClient(__SUPABASE_URL__, __SUPABASE_PUBLISHABLE_KEY__, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce", storage: secureStorage },
}) : null

export async function getFreshMobileSession(candidate?: Session | null, force = false): Promise<Session | null> {
  if (!supabase) return null
  let current = candidate
  if (!current) {
    const stored = await supabase.auth.getSession()
    if (stored.error) throw stored.error
    current = stored.data.session
  }
  if (!current) return null
  if (!force && !sessionNeedsRefresh(current)) return current

  const refreshed = await supabase.auth.refreshSession()
  if (refreshed.error) throw refreshed.error
  return refreshed.data.session
}
