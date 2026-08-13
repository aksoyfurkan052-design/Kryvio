export type PublicReleaseMode = "closed_beta" | "public_beta" | "paid"

export function publicReleaseMode(value: string | undefined): PublicReleaseMode {
  return value === "public_beta" || value === "paid" ? value : "closed_beta"
}

export function isIndexablePublicRelease(releaseMode: string | undefined) {
  return publicReleaseMode(releaseMode) !== "closed_beta"
}

export function publicReleaseOrigin(value: string | undefined) {
  try {
    const url = new URL(String(value || ""))
    if (url.protocol !== "https:" || url.username || url.password) throw new Error("invalid")
    return url.origin
  } catch {
    return "https://kryvio-v24-adaptive-i18n.vercel.app"
  }
}
