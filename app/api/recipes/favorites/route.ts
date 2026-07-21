import { z } from "zod"
import { authenticateRequest, getEntitlement } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { validateApiRequest } from "@/lib/apiSecurity"

const bodySchema = z.object({ slug: z.string().min(1).max(120) })

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const entitlement = await getEntitlement(context)
  if (!entitlement.cookbook) return nativeJson(request, { error: "upgrade_required" }, { status: 403 })
  const { data, error } = await context.supabase.from("recipe_favorites").select("recipes(slug)").eq("user_id", context.user.id)
  if (error) return nativeJson(request, { error: "favorites_read_failed" }, { status: 500 })
  const favorites = (data ?? []).map((row: any) => row.recipes?.slug).filter(Boolean)
  return nativeJson(request, { favorites })
}

export async function POST(request: Request) {
  return changeFavorite(request, "add")
}

export async function DELETE(request: Request) {
  return changeFavorite(request, "remove")
}

async function changeFavorite(request: Request, action: "add" | "remove") {
  const guard = validateApiRequest(request, { methods: action === "add" ? "POST" : "DELETE", contentTypes: ["application/json"], maxBytes: 2_048, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const entitlement = await getEntitlement(context)
  if (!entitlement.cookbook) return nativeJson(request, { error: "upgrade_required" }, { status: 403 })
  const body = bodySchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return nativeJson(request, { error: "invalid_recipe" }, { status: 400 })
  const { data: recipe } = await context.supabase.from("recipes").select("id").eq("slug", body.data.slug).maybeSingle()
  if (!recipe?.id) return nativeJson(request, { error: "recipe_not_found" }, { status: 404 })
  const operation = action === "add"
    ? context.supabase.from("recipe_favorites").upsert({ user_id: context.user.id, recipe_id: recipe.id }, { onConflict: "user_id,recipe_id" })
    : context.supabase.from("recipe_favorites").delete().eq("user_id", context.user.id).eq("recipe_id", recipe.id)
  const { error } = await operation
  if (error) return nativeJson(request, { error: "favorite_write_failed" }, { status: 500 })
  return nativeJson(request, { slug: body.data.slug, favorite: action === "add" })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, POST, DELETE, OPTIONS")
}
