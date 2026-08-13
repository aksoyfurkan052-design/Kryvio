import type { MetadataRoute } from "next"
import { isIndexablePublicRelease, publicReleaseOrigin } from "@/lib/publicRelease"

export default function robots(): MetadataRoute.Robots {
  const origin = publicReleaseOrigin(process.env.NEXT_PUBLIC_APP_URL)
  if (!isIndexablePublicRelease(process.env.KRYVIO_RELEASE_MODE)) {
    return { rules: { userAgent: "*", disallow: "/" } }
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/", "/auth/", "/dashboard", "/nutrition", "/workouts", "/recovery", "/community",
        "/profile", "/settings", "/supplements", "/premium", "/setup", "/developer", "/launch", "/demo",
      ],
    },
    sitemap: `${origin}/sitemap.xml`,
  }
}
