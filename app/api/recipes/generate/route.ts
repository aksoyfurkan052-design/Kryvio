import { generateText, gateway, Output } from "ai";
import { NextResponse } from "next/server";
import { aiRecipeOutputSchema } from "@/lib/ai/contracts";
import { gatewayModelProviderOptions } from "@/lib/ai/gatewayPolicy";
import { validateApiRequest } from "@/lib/apiSecurity";
import {
  authenticateAiRequest,
  checkAiAllowance,
  gatewayFailureReason,
} from "@/lib/ai/server";
import { getEntitlement } from "@/lib/serverAuth";
import type { Locale, RecipeIngredient, UserRecipeDraft } from "@/lib/types";
import { aiRecipeRequestSchema, prepareUserRecipe } from "@/lib/userRecipes";

export const runtime = "nodejs";
export const maxDuration = 20;

export async function POST(request: Request) {
  const guard = validateApiRequest(request, {
    methods: "POST",
    contentTypes: ["application/json"],
    maxBytes: 24_000,
    requireIdempotency: true,
  });
  if (!guard.ok)
    return NextResponse.json(
      { error: guard.error },
      { status: guard.status },
    );
  const auth = await authenticateAiRequest(request);
  if (!auth)
    return NextResponse.json(
      { error: "authentication_required" },
      { status: 401 },
    );
  const entitlement = await getEntitlement(auth);
  if (!entitlement.aiRecipes)
    return NextResponse.json(
      { error: "ultra_required", entitlement },
      { status: 403 },
    );

  const body = aiRecipeRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success)
    return NextResponse.json(
      { error: "invalid_recipe_request" },
      { status: 400 },
    );
  const fallback = createFallback(body.data.locale, body.data.servings);
  const allowance = await checkAiAllowance(
    auth,
    "recipe",
    guard.context.requestId,
  );
  if (!allowance.allowed) {
    const error = "reason" in allowance && allowance.reason ? allowance.reason : "ai_limit_reached"
    return NextResponse.json(
      {
        error,
        dailyUsed: allowance.dailyUsed,
        dailyLimit: allowance.dailyLimit,
      },
      { status: error === "upgrade_required" ? 403 : error === "quota_unavailable" ? 503 : 429 },
    );
  }

  const model = process.env.AI_GATEWAY_FOOD_MODEL;
  if (!model)
    return NextResponse.json(
      responsePayload(fallback, "fallback", "gateway_not_configured"),
    );

  try {
    const { output } = await generateText({
      model: gateway(model),
      output: Output.object({
        schema: aiRecipeOutputSchema,
        name: "KryvioRecipeProposal",
        description:
          "A practical recipe proposal with ingredient-level nutrition estimates.",
      }),
      system: systemPrompt(body.data.locale),
      prompt: JSON.stringify({
        request: body.data.prompt,
        servings: body.data.servings,
        targetCaloriesPerServing: body.data.targetCalories,
        proteinTargetPerServing: body.data.proteinTarget,
      }),
      maxOutputTokens: 1800,
      timeout: 14000,
      providerOptions: gatewayModelProviderOptions(model, {
          user: auth.user.id,
          tags: [
            "feature:ai-recipe",
            `tier:${allowance.plan}`,
            `env:${process.env.VERCEL_ENV || "local"}`,
          ],
        }),
    });
    const proposal = prepareUserRecipe({
      title: output.title,
      description: output.description,
      locale: body.data.locale,
      servings: body.data.servings,
      minutes: output.minutes,
      ingredients: output.ingredients,
      steps: output.steps,
      source: "ai",
      confidence: output.confidence,
      warnings: output.warnings,
    });
    return NextResponse.json(responsePayload(proposal, "ai"));
  } catch (error) {
    return NextResponse.json(
      responsePayload(fallback, "fallback", gatewayFailureReason(error)),
    );
  }
}

function responsePayload(
  proposal: ReturnType<typeof prepareUserRecipe>,
  generationSource: "ai" | "fallback",
  fallbackReason?: string,
) {
  return {
    proposal,
    generationSource,
    confirmationRequired: true,
    generatedAt: new Date().toISOString(),
    ...(fallbackReason ? { fallbackReason } : {}),
  };
}

function systemPrompt(locale: Locale) {
  const language =
    locale === "de" ? "German" : locale === "tr" ? "Turkish" : "English";
  return [
    "You create practical Kryvio recipes for ambitious adult self-coaches.",
    `Write title, description, ingredient names, warnings and steps in ${language}.`,
    "Use familiar food ingredients and realistic household amounts.",
    "Estimate calories, protein, carbs and fat for the full amount of every ingredient.",
    "Do not diagnose, prescribe, or make medical claims.",
    "Mention common uncertainty or allergy concerns in warnings when relevant.",
    "Do not use markdown. The user must review and explicitly confirm the proposal before it is saved.",
  ].join(" ");
}

function createFallback(
  locale: Locale,
  servings: number,
): ReturnType<typeof prepareUserRecipe> {
  const text = {
    de: {
      title: "Protein-Reis Bowl",
      description:
        "Eine kontrollierbare Bowl aus einfachen Zutaten. Mengen und Makros vor dem Speichern prüfen.",
      ingredients: ["Hähnchenbrust", "Gekochter Reis", "Brokkoli", "Olivenöl"],
      steps: [
        "Zutaten abwiegen und vorbereiten.",
        "Hähnchen vollständig garen und Brokkoli schonend dämpfen.",
        "Mit Reis und Olivenöl auf die Portionen verteilen.",
      ],
      warning:
        "Nährwerte sind lokale Schätzungen und können je nach Produkt abweichen.",
    },
    en: {
      title: "Protein Rice Bowl",
      description:
        "A controllable bowl made from simple ingredients. Review amounts and macros before saving.",
      ingredients: ["Chicken breast", "Cooked rice", "Broccoli", "Olive oil"],
      steps: [
        "Weigh and prepare the ingredients.",
        "Cook the chicken fully and steam the broccoli.",
        "Divide with rice and olive oil across the servings.",
      ],
      warning: "Nutrition values are local estimates and may vary by product.",
    },
    tr: {
      title: "Proteinli Pirinç Kasesi",
      description:
        "Basit malzemelerden oluşan kontrollü bir kase. Kaydetmeden önce miktarları ve makroları kontrol et.",
      ingredients: ["Tavuk göğsü", "Pişmiş pirinç", "Brokoli", "Zeytinyağı"],
      steps: [
        "Malzemeleri tart ve hazırla.",
        "Tavuğu tamamen pişir ve brokoliyi buharda pişir.",
        "Pirinç ve zeytinyağıyla porsiyonlara böl.",
      ],
      warning: "Besin değerleri yerel tahminlerdir ve ürüne göre değişebilir.",
    },
  }[locale];
  const multiplier = Math.max(1, servings);
  const ingredients: RecipeIngredient[] = [
    ingredient(
      text.ingredients[0],
      160 * multiplier,
      "g",
      264 * multiplier,
      49.6 * multiplier,
      0,
      5.8 * multiplier,
    ),
    ingredient(
      text.ingredients[1],
      180 * multiplier,
      "g",
      234 * multiplier,
      4.9 * multiplier,
      50.4 * multiplier,
      0.5 * multiplier,
    ),
    ingredient(
      text.ingredients[2],
      120 * multiplier,
      "g",
      42 * multiplier,
      2.9 * multiplier,
      8.6 * multiplier,
      0.5 * multiplier,
    ),
    ingredient(
      text.ingredients[3],
      8 * multiplier,
      "g",
      72 * multiplier,
      0,
      0,
      8 * multiplier,
    ),
  ];
  const draft: UserRecipeDraft = {
    title: text.title,
    description: text.description,
    locale,
    servings,
    minutes: 28,
    ingredients,
    steps: text.steps,
    source: "ai",
    confidence: 0.58,
    warnings: [text.warning],
  };
  return prepareUserRecipe(draft);
}

function ingredient(
  name: string,
  amount: number,
  unit: RecipeIngredient["unit"],
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
): RecipeIngredient {
  return { name, amount, unit, calories, protein, carbs, fat };
}
