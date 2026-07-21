import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateRequest, getEntitlement } from "@/lib/serverAuth";
import {
  mapUserRecipeRow,
  toUserRecipeInsert,
  userRecipeDraftSchema,
} from "@/lib/userRecipes";
import { validateApiRequest } from "@/lib/apiSecurity";

const idSchema = z.object({ id: z.string().uuid() });

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" });
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });
  const context = await authenticateRequest(request);
  if (!context)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const entitlement = await getEntitlement(context);
  if (!entitlement.cookbook)
    return NextResponse.json(
      { error: "upgrade_required", entitlement },
      { status: 403 },
    );

  const { data, error } = await context.supabase
    .from("user_recipes")
    .select(
      "id,title,locale,ingredient_payload,macro_payload,steps,source,created_at,updated_at",
    )
    .eq("user_id", context.user.id)
    .order("created_at", { ascending: false });

  if (error)
    return NextResponse.json({ error: "recipes_read_failed" }, { status: 500 });
  try {
    return NextResponse.json({
      recipes: (data ?? []).map((row) => mapUserRecipeRow(row)),
      entitlement,
    });
  } catch {
    return NextResponse.json({ error: "recipe_data_invalid" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 96_000, requireIdempotency: true });
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });
  const context = await authenticateRequest(request);
  if (!context)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const entitlement = await getEntitlement(context);
  if (!entitlement.cookbook)
    return NextResponse.json(
      { error: "upgrade_required", entitlement },
      { status: 403 },
    );

  const body = userRecipeDraftSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success)
    return NextResponse.json({ error: "invalid_recipe" }, { status: 400 });
  if (body.data.source === "ai" && !entitlement.aiRecipes) {
    return NextResponse.json(
      { error: "ultra_required", entitlement },
      { status: 403 },
    );
  }

  const { data, error } = await context.supabase
    .from("user_recipes")
    .insert(toUserRecipeInsert(context.user.id, body.data))
    .select(
      "id,title,locale,ingredient_payload,macro_payload,steps,source,created_at,updated_at",
    )
    .single();

  if (error || !data)
    return NextResponse.json({ error: "recipe_write_failed" }, { status: 500 });
  return NextResponse.json(
    { recipe: mapUserRecipeRow(data), entitlement },
    { status: 201 },
  );
}

export async function PUT(request: Request) {
  const guard = validateApiRequest(request, { methods: "PUT", contentTypes: ["application/json"], maxBytes: 96_000, requireIdempotency: true });
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });
  const context = await authenticateRequest(request);
  if (!context)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const entitlement = await getEntitlement(context);
  if (!entitlement.cookbook)
    return NextResponse.json(
      { error: "upgrade_required", entitlement },
      { status: 403 },
    );

  const raw = await request.json().catch(() => null);
  const body = z
    .object({ id: z.string().uuid(), recipe: userRecipeDraftSchema })
    .safeParse(raw);
  if (!body.success)
    return NextResponse.json({ error: "invalid_recipe" }, { status: 400 });
  if (body.data.recipe.source === "ai" && !entitlement.aiRecipes) {
    return NextResponse.json(
      { error: "ultra_required", entitlement },
      { status: 403 },
    );
  }

  const insert = toUserRecipeInsert(context.user.id, body.data.recipe);
  const { user_id: _userId, ...changes } = insert;
  const { data, error } = await context.supabase
    .from("user_recipes")
    .update(changes)
    .eq("id", body.data.id)
    .eq("user_id", context.user.id)
    .select(
      "id,title,locale,ingredient_payload,macro_payload,steps,source,created_at,updated_at",
    )
    .single();

  if (error || !data)
    return NextResponse.json(
      { error: "recipe_update_failed" },
      { status: 500 },
    );
  return NextResponse.json({ recipe: mapUserRecipeRow(data), entitlement });
}

export async function DELETE(request: Request) {
  const guard = validateApiRequest(request, { methods: "DELETE", contentTypes: ["application/json"], maxBytes: 2_048, requireIdempotency: true });
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });
  const context = await authenticateRequest(request);
  if (!context)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const entitlement = await getEntitlement(context);
  if (!entitlement.cookbook)
    return NextResponse.json(
      { error: "upgrade_required", entitlement },
      { status: 403 },
    );
  const body = idSchema.safeParse(await request.json().catch(() => null));
  if (!body.success)
    return NextResponse.json({ error: "invalid_recipe" }, { status: 400 });

  const { error } = await context.supabase
    .from("user_recipes")
    .delete()
    .eq("id", body.data.id)
    .eq("user_id", context.user.id);
  if (error)
    return NextResponse.json(
      { error: "recipe_delete_failed" },
      { status: 500 },
    );
  return NextResponse.json({ id: body.data.id, deleted: true });
}
