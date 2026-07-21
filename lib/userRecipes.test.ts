import { describe, expect, it } from "vitest";
import {
  calculateRecipeMacros,
  mapUserRecipeRow,
  prepareUserRecipe,
  userRecipeDraftSchema,
} from "@/lib/userRecipes";
import type { RecipeIngredient } from "@/lib/types";

const ingredients: RecipeIngredient[] = [
  {
    name: "Chicken",
    amount: 300,
    unit: "g",
    calories: 495,
    protein: 93,
    carbs: 0,
    fat: 10.8,
  },
  {
    name: "Rice",
    amount: 400,
    unit: "g",
    calories: 520,
    protein: 10.8,
    carbs: 112,
    fat: 1.2,
  },
];

describe("user recipes", () => {
  it("calculates per-serving macros from ingredient totals", () => {
    expect(calculateRecipeMacros(ingredients, 2)).toEqual({
      calories: 508,
      protein: 51.9,
      carbs: 56,
      fat: 6,
    });
  });

  it("requires structured ingredients and preparation steps", () => {
    const result = userRecipeDraftSchema.safeParse({
      title: "Incomplete",
      description: "",
      locale: "en",
      servings: 1,
      minutes: 10,
      ingredients: [],
      steps: [],
      source: "manual",
      warnings: [],
    });
    expect(result.success).toBe(false);
  });

  it("maps persisted payloads without trusting client macro totals", () => {
    const prepared = prepareUserRecipe({
      title: "Chicken rice",
      description: "Simple meal",
      locale: "en",
      servings: 2,
      minutes: 25,
      ingredients,
      steps: ["Cook fully", "Divide into servings"],
      source: "manual",
      warnings: [],
    });
    const mapped = mapUserRecipeRow({
      id: "91dc30ad-63e4-4210-ab3d-3470545022ec",
      title: prepared.title,
      locale: prepared.locale,
      ingredient_payload: prepared.ingredients,
      macro_payload: prepared,
      steps: prepared.steps,
      source: prepared.source,
      created_at: "2026-07-02T10:00:00.000Z",
      updated_at: "2026-07-02T10:00:00.000Z",
    });
    expect(mapped.calories).toBe(508);
    expect(mapped.protein).toBe(51.9);
    expect(mapped.ingredients).toHaveLength(2);
  });
});
