export type PreviewTargetEnv = {
  VERCEL_ENV?: string
  KRYVIO_EXPECTED_PREVIEW_PROJECT_REF?: string
  NEXT_PUBLIC_SUPABASE_URL?: string
}

export function isExpectedPreviewTarget(
  env: PreviewTargetEnv = {
    VERCEL_ENV: process.env.VERCEL_ENV,
    KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: process.env.KRYVIO_EXPECTED_PREVIEW_PROJECT_REF,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  },
) {
  if (env.VERCEL_ENV !== "preview") return false
  const expectedRef = env.KRYVIO_EXPECTED_PREVIEW_PROJECT_REF?.trim()
  const configuredUrl = env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  if (!expectedRef || !configuredUrl) return false
  try {
    return new URL(configuredUrl).hostname.split(".")[0] === expectedRef
  } catch {
    return false
  }
}
