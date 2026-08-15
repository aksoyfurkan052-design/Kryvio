const VALID_TARGETS = new Set(["production", "preview"])
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"])
const PUBLIC_AUTH_MODES = new Set(["email_and_google", "google_only"])

export class BuildEnvironmentError extends Error {
  constructor(code) {
    super(code)
    this.name = "BuildEnvironmentError"
  }
}

export function normalizeBuildTarget(value) {
  const target = String(value || "").trim().toLowerCase()
  if (!VALID_TARGETS.has(target)) throw new BuildEnvironmentError("build_target_missing_or_invalid")
  return target
}

export function resolveBuildTarget(explicitTarget, env = process.env) {
  const configuredTarget = String(env.KRYVIO_BUILD_TARGET || "").trim().toLowerCase()
  const target = normalizeBuildTarget(explicitTarget || configuredTarget)
  if (explicitTarget && configuredTarget && configuredTarget !== target) {
    throw new BuildEnvironmentError("build_target_label_mismatch")
  }
  return target
}

export function validateBuildEnvironment(targetInput, env = process.env, options = {}) {
  const target = normalizeBuildTarget(targetInput)
  const configuredTarget = String(env.KRYVIO_BUILD_TARGET || "").trim().toLowerCase()
  if (configuredTarget !== target) throw new BuildEnvironmentError("build_target_label_mismatch")
  if (String(env.VERCEL_ENV || "").trim().toLowerCase() !== target) {
    throw new BuildEnvironmentError("vercel_environment_mismatch")
  }

  const providerTarget = String(env.VERCEL_TARGET_ENV || "").trim().toLowerCase()
  if (providerTarget && providerTarget !== target) {
    throw new BuildEnvironmentError("vercel_target_environment_mismatch")
  }

  const expectedRef = required(env, "KRYVIO_EXPECTED_SUPABASE_PROJECT_REF")
  const configuredRef = supabaseProjectRef(required(env, "NEXT_PUBLIC_SUPABASE_URL"))
  if (configuredRef !== expectedRef) throw new BuildEnvironmentError("supabase_project_ref_mismatch")
  const publishableKey = required(env, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")
  const serviceRoleKey = required(env, "SUPABASE_SERVICE_ROLE_KEY")
  assertPublicSupabaseKey(publishableKey)
  assertServiceRoleKey(serviceRoleKey)
  if (publishableKey === serviceRoleKey) throw new BuildEnvironmentError("supabase_key_role_collision")

  const releaseMode = required(env, "KRYVIO_RELEASE_MODE")
  if (!new Set(["closed_beta", "public_beta", "paid"]).has(releaseMode)) {
    throw new BuildEnvironmentError("release_mode_invalid")
  }

  const expectedPreviewRef = String(env.KRYVIO_EXPECTED_PREVIEW_PROJECT_REF || "").trim()
  if (target === "preview" && (!expectedPreviewRef || expectedPreviewRef !== expectedRef)) {
    throw new BuildEnvironmentError("preview_project_ref_mismatch")
  }
  if (target === "production" && expectedPreviewRef && expectedPreviewRef === expectedRef) {
    throw new BuildEnvironmentError("production_points_to_preview")
  }

  const appUrl = required(env, "NEXT_PUBLIC_APP_URL")
  const siteUrl = String(env.NEXT_PUBLIC_SITE_URL || appUrl).trim()
  const appOrigin = publicOrigin(appUrl)
  const siteOrigin = publicOrigin(siteUrl)
  if (appOrigin !== siteOrigin) throw new BuildEnvironmentError("public_origin_mismatch")

  const qaOverlayReady = String(env.KRYVIO_QA_ROUTE_OVERLAY_READY || "") === "1"
  if (options.requireQaOverlay === true) {
    if (target === "preview" && !qaOverlayReady) throw new BuildEnvironmentError("qa_route_overlay_missing")
    if (target === "production" && qaOverlayReady) throw new BuildEnvironmentError("qa_route_overlay_in_production")
  }

  const authMode = String(env.NEXT_PUBLIC_KRYVIO_AUTH_MODE || "").trim().toLowerCase()
  if (target === "production" && !authMode) {
    throw new BuildEnvironmentError("required_environment_missing:NEXT_PUBLIC_KRYVIO_AUTH_MODE")
  }
  if (authMode && !PUBLIC_AUTH_MODES.has(authMode)) {
    throw new BuildEnvironmentError("public_auth_mode_invalid")
  }

  return Object.freeze({ target, appOrigin, releaseMode, authMode: authMode || "email_and_google" })
}

function required(env, key) {
  const value = String(env[key] || "").trim()
  if (!value) throw new BuildEnvironmentError(`required_environment_missing:${key}`)
  return value
}

function supabaseProjectRef(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) {
      throw new Error("invalid_supabase_url")
    }
    const ref = url.hostname.slice(0, -".supabase.co".length)
    if (!ref || ref.includes(".")) throw new Error("invalid_supabase_ref")
    return ref
  } catch {
    throw new BuildEnvironmentError("supabase_url_invalid")
  }
}

function publicOrigin(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" || LOCAL_HOSTS.has(url.hostname.toLowerCase()) || url.username || url.password) {
      throw new Error("invalid_public_origin")
    }
    return url.origin
  } catch {
    throw new BuildEnvironmentError("public_origin_invalid")
  }
}

function assertPublicSupabaseKey(value) {
  if (value.startsWith("sb_secret_") || jwtRole(value) === "service_role") {
    throw new BuildEnvironmentError("supabase_secret_exposed_to_client")
  }
}

function assertServiceRoleKey(value) {
  if (value.startsWith("sb_publishable_") || jwtRole(value) === "anon") {
    throw new BuildEnvironmentError("supabase_service_role_invalid")
  }
}

function jwtRole(value) {
  const parts = String(value).split(".")
  if (parts.length !== 3) return null
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"))?.role ?? null
  } catch {
    return null
  }
}
