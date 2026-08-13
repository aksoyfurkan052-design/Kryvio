import "server-only"

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js"
import { deniedAccess, normalizeBetaAccess, resolveProductCapabilities, type BetaAccess } from "@kryvio/core"
import type { Entitlement, PlanTier } from "@/lib/types"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { requestTimeZone } from "@/lib/requestDayContext"
import { resolveSubscriptionAccess } from "@/lib/billing/subscriptionAccess"
import { accessForMissingInvite } from "@/lib/beta"

export type AuthenticatedRequest = {
  user: User
  supabase: SupabaseClient
  timeZone: string
  security: {
    owner: boolean
    currentLevel: "aal1" | "aal2"
    nextLevel: "aal1" | "aal2"
  }
}

export async function authenticateRequest(request: Request, options: { allowOwnerAal1?: boolean } = {}): Promise<AuthenticatedRequest | null> {
  const header = request.headers.get("authorization")
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : ""
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!token || !url || !key) return null

  const supabase = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return null
  let owner = false
  const admin = getSupabaseAdmin()
  const email = data.user.email?.trim().toLowerCase()
  if (admin && email) {
    const { data: invite, error: inviteError } = await admin.from("beta_invites").select("status").eq("email_normalized", email).maybeSingle()
    if (inviteError) return null
    owner = invite?.status === "owner"
  }
  const { data: assurance, error: assuranceError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(token)
  if (assuranceError) return null
  const currentLevel = assurance.currentLevel === "aal2" ? "aal2" : "aal1"
  const nextLevel = assurance.nextLevel === "aal2" ? "aal2" : "aal1"
  if (owner && currentLevel !== "aal2" && !options.allowOwnerAal1) return null
  return { user: data.user, supabase, timeZone: requestTimeZone(request), security: { owner, currentLevel, nextLevel } }
}

export async function getBetaAccess(context: AuthenticatedRequest): Promise<BetaAccess> {
  const admin = getSupabaseAdmin()
  const email = context.user.email?.trim().toLowerCase()
  if (!admin || !email) return deniedAccess()

  const { data: invite, error } = await admin
    .from("beta_invites")
    .select("id,status,plan,expires_at,accepted_at,accepted_by")
    .eq("email_normalized", email)
    .maybeSingle()
  if (error) return deniedAccess()
  if (!invite) return accessForMissingInvite(process.env.KRYVIO_RELEASE_MODE)

  const expired = invite.expires_at && Date.parse(String(invite.expires_at)) <= Date.now()
  if (expired || invite.status === "revoked") {
    return normalizeBetaAccess({ status: expired ? "expired" : "denied", plan: invite.plan, source: "none", expires_at: invite.expires_at, accepted_at: invite.accepted_at })
  }
  if (invite.accepted_by && invite.accepted_by !== context.user.id) return deniedAccess()

  let acceptedAt = invite.accepted_at
  let status = invite.status
  if (!invite.accepted_by) {
    acceptedAt = acceptedAt || new Date().toISOString()
    status = status === "owner" ? "owner" : "accepted"
    const { error: updateError } = await admin.from("beta_invites").update({
      accepted_by: context.user.id,
      accepted_at: acceptedAt,
      status,
      updated_at: new Date().toISOString(),
    }).eq("id", invite.id).is("accepted_by", null)
    if (updateError) return deniedAccess()
  }

  return normalizeBetaAccess({
    status,
    plan: invite.plan,
    source: status === "owner" ? "owner" : "invite",
    expires_at: invite.expires_at,
    accepted_at: acceptedAt,
  })
}

export async function sessionAal(context: AuthenticatedRequest) {
  return { currentLevel: context.security.currentLevel, nextLevel: context.security.nextLevel }
}

export async function getEntitlement(context: AuthenticatedRequest, betaAccess?: BetaAccess): Promise<Entitlement> {
  const access = betaAccess ?? await getBetaAccess(context)
  if (access.granted && access.source !== "public") {
    const plan: PlanTier = access.plan === "pro" ? "pro" : "ultra"
    const capabilities = resolveProductCapabilities({ plan })
    return {
      plan,
      status: "trialing",
      cookbook: capabilities.cookbook,
      deviceSync: capabilities.deviceSync,
      adaptiveMobility: capabilities.adaptiveMobility,
      aiRecipes: capabilities.aiRecipes,
      currentPeriodEnd: access.expiresAt,
    }
  }

  const { data } = await context.supabase
    .from("subscriptions")
    .select("plan,status,current_period_end")
    .eq("user_id", context.user.id)
    .maybeSingle()

  const accessState = resolveSubscriptionAccess({ plan: data?.plan, status: data?.status, currentPeriodEnd: data?.current_period_end })
  const plan = accessState.plan
  const capabilities = resolveProductCapabilities({ plan })
  return {
    plan,
    status: accessState.status,
    cookbook: capabilities.cookbook,
    deviceSync: capabilities.deviceSync,
    adaptiveMobility: capabilities.adaptiveMobility,
    aiRecipes: capabilities.aiRecipes,
    currentPeriodEnd: accessState.currentPeriodEnd,
  }
}
