import { createClient, type SupabaseClient } from "@supabase/supabase-js"

let browserClient: SupabaseClient | null = null

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return { url, anon, ready: Boolean(url && anon) }
}

export function getSupabaseClient() {
  const env = getSupabaseEnv()
  if (!env.ready || !env.url || !env.anon) return null
  if (!browserClient) {
    browserClient = createClient(env.url, env.anon, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        flowType: "pkce",
        detectSessionInUrl: false,
      },
    })
  }
  return browserClient
}
