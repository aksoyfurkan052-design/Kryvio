import { z } from "zod";
import type {
  Locale,
  RecipeIngredient,
  UserRecipe,
  UserRecipeDraft,
} from "@/lib/types";

export const recipeIngredientSchema = z.object({
  name: z.string().trim().min(1).max(120),
  amount: z.number().positive().max(5000),
  unit: z.enum(["g", "ml", "piece", "tbsp", "tsp"]),
  calories: z.number().min(0).max(10000),
  protein: z.number().min(0).max(1000),
  carbs: z.number().min(0).max(2000),
  fat: z.number().min(0).max(1000),
});

export const userRecipeDraftSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(320).default(""),
  locale: z.enum(["de", "en", "tr"]),
  servings: z.number().int().min(1).max(12),
  minutes: z.number().int().min(1).max(360),
  ingredients: z.array(recipeIngredientSchema).min(1).max(24),
  steps: z.array(z.string().trim().min(1).max(360)).min(1).max(16),
  source: z.enum(["manual", "ai"]),
  confidence: z.number().min(0).max(1).optional(),
  warnings: z.array(z.string().trim().min(1).max(240)).max(6).default([]),
});

export const aiRecipeRequestSchema = z.object({
  locale: z.enum(["de", "en", "tr"]),
  prompt: z.string().trim().min(3).max(600),
  servings: z.number().int().min(1).max(8).default(2),
  targetCalories: z.number().int().min(150).max(1800).optional(),
  proteinTarget: z.number().int().min(5).max(180).optional(),
});

export function calculateRecipeMacros(
  ingredients: RecipeIngredient[],
  servings: number,
) {
  const divisor = Math.max(1, servings);
  const totals = ingredients.reduce(
    (sum, ingredient) => ({
      calories: sum.calories + ingredient.calories,
      protein: sum.protein + ingredient.protein,
      carbs: sum.carbs + ingredient.carbs,
      fat: sum.fat + ingredient.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return {
    calories: Math.round(totals.calories / divisor),
    protein: roundMacro(totals.protein / divisor),
    carbs: roundMacro(totals.carbs / divisor),
    fat: roundMacro(totals.fat / divisor),
  };
}

export function prepareUserRecipe(input: UserRecipeDraft) {
  const parsed = userRecipeDraftSchema.parse(input);
  return {
    ...parsed,
    ...calculateRecipeMacros(parsed.ingredients, parsed.servings),
  };
}

export function mapUserRecipeRow(row: Record<string, unknown>): UserRecipe {
  const ingredients = z
    .array(recipeIngredientSchema)
    .parse(row.ingredient_payload);
  const metadata = metadataSchema.parse(row.macro_payload);
  const steps = z.array(z.string()).parse(row.steps);
  return {
    id: String(row.id),
    title: String(row.title),
    description: metadata.description,
    locale: normalizeLocale(row.locale),
    servings: metadata.servings,
    minutes: metadata.minutes,
    calories: metadata.calories,
    protein: metadata.protein,
    carbs: metadata.carbs,
    fat: metadata.fat,
    ingredients,
    steps,
    source: row.source === "ai" ? "ai" : "manual",
    confidence: metadata.confidence,
    warnings: metadata.warnings,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function toUserRecipeInsert(userId: string, input: UserRecipeDraft) {
  const recipe = prepareUserRecipe(input);
  return {
    user_id: userId,
    title: recipe.title,
    locale: recipe.locale,
    ingredient_payload: recipe.ingredients,
    macro_payload: {
      description: recipe.description,
      servings: recipe.servings,
      minutes: recipe.minutes,
      calories: recipe.calories,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fat: recipe.fat,
      confidence: recipe.confidence,
      warnings: recipe.warnings,
    },
    steps: recipe.steps,
    source: recipe.source,
  };
}

const metadataSchema = z.object({
  description: z.string().default(""),
  servings: z.number().int().min(1).default(1),
  minutes: z.number().int().min(1).default(15),
  calories: z.number().min(0).default(0),
  protein: z.number().min(0).default(0),
  carbs: z.number().min(0).default(0),
  fat: z.number().min(0).default(0),
  confidence: z.number().min(0).max(1).optional(),
  warnings: z.array(z.string()).default([]),
});

function normalizeLocale(value: unknown): Locale {
  return value === "en" || value === "tr" ? value : "de";
}

function roundMacro(value: number) {
  return Number(value.toFixed(1));
}
