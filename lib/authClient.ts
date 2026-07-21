import type { Session, SupabaseClient } from "@supabase/supabase-js"
import { withOperationDeadline } from "@kryvio/core"
import { resolvePostAuthDestination, type PostAuthDestination } from "@/lib/auth"

type SessionOperationResult = {
  data: { session?: Session | null }
  error: unknown | null
}

export async function runAuthSessionOperation(
  supabase: SupabaseClient,
  operation: () => PromiseLike<SessionOperationResult>,
): Promise<Session> {
  try {
    const result = await withOperationDeadline(operation())
    if (result.error) throw result.error
    if (result.data.session) return result.data.session
  } catch (error) {
    const current = await withOperationDeadline(supabase.auth.getSession()).catch(() => null)
    if (current?.data.session) return current.data.session
    throw error
  }

  const current = await withOperationDeadline(supabase.auth.getSession())
  if (current.error) throw current.error
  if (!current.data.session) throw { code: "missing_session" }
  return current.data.session
}

export async function postAuthDestination(
  supabase: SupabaseClient,
  options: { flow?: "default" | "recovery"; next?: string | null } = {},
): Promise<PostAuthDestination> {
  if (options.flow === "recovery") return "/auth/update-password"

  const { data: authData, error: authError } = await withOperationDeadline(supabase.auth.getUser())
  if (authError) throw authError
  if (!authData.user) {
    throw { code: "missing_session" }
  }

  const { data, error } = await withOperationDeadline(supabase
    .from("profiles")
    .select("onboarding_done")
    .eq("id", authData.user.id)
    .maybeSingle())

  if (error) throw error

  return resolvePostAuthDestination({
    flow: options.flow,
    next: options.next,
    profileExists: Boolean(data),
    onboardingDone: Boolean(data?.onboarding_done),
  })
}
