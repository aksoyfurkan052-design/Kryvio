import type { MetadataRoute } from "next"
import { isIndexablePublicRelease, publicReleaseOrigin } from "@/lib/publicRelease"

const publicRoutes = [
  "", "/support", "/kontakt", "/datenschutz", "/terms", "/agb", "/impressum", "/fair-use",
  "/subscription-terms", "/health-ai", "/security", "/privacy-request", "/account-deletion", "/billing-support", "/widerruf",
]

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isIndexablePublicRelease(process.env.KRYVIO_RELEASE_MODE)) return []
  const origin = publicReleaseOrigin(process.env.NEXT_PUBLIC_APP_URL)
  return publicRoutes.map((route) => ({ url: `${origin}${route}`, changeFrequency: route ? "monthly" : "weekly", priority: route ? 0.5 : 1 }))
}
