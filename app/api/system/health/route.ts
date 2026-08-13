import { NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildSystemHealthSnapshot, type SystemHealthSnapshot } from "@/lib/systemHealth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

let cached: { expiresAt: number; snapshot: SystemHealthSnapshot } | null = null

export async function GET() {
  const now = Date.now()
  const snapshot = cached && cached.expiresAt > now ? cached.snapshot : await probe()
  cached = { snapshot, expiresAt: now + 15_000 }
  return NextResponse.json(snapshot, {
    status: snapshot.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  })
}

async function probe() {
  return buildSystemHealthSnapshot(async () => {
    const admin = getSupabaseAdmin()
    if (!admin) throw new Error("database_unavailable")
    const result = await admin.from("profiles").select("id", { head: true }).limit(1)
    if (result.error) throw result.error
  })
}
