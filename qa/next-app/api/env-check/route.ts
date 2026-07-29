import { NextRequest, NextResponse } from "next/server"
import { isExpectedPreviewTarget } from "@/lib/environment/previewTarget"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production" && !process.env.VERCEL_ENV) {
    return NextResponse.json({ error: "not_found" }, { status: 404 })
  }

  return NextResponse.json({
    version: "Kryvio",
    hasSupabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    hasPublishableKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    hasCoachModel: Boolean(process.env.AI_GATEWAY_COACH_MODEL),
    hasFoodModel: Boolean(process.env.AI_GATEWAY_FOOD_MODEL),
    hasVercelOidc: Boolean(request.headers.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN),
    previewTargetConfirmed: isExpectedPreviewTarget(),
  })
}
