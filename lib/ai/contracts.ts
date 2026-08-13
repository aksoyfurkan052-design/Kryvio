import { z } from "zod";
import { recipeIngredientSchema } from "@/lib/userRecipes";

export const coachGeneratedActionSchema = z.object({
  title: z.string().min(1).max(120),
  summary: z.string().min(1).max(320),
  actionType: z.enum([
    "open_nutrition",
    "start_workout",
    "recovery_checkin",
  ]),
}).strict();

export const coachActionSchema = z.object({
  title: z.string().min(1).max(120),
  summary: z.string().min(1).max(320),
  actionType: z.enum([
    "open_nutrition",
    "start_workout",
    "adjust_targets",
    "adjust_calorie_target",
    "recovery_checkin",
  ]),
  route: z.enum(["/nutrition", "/workouts", "/dashboard?checkin=1"]),
  payload: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .default({}),
}).strict();

export const coachOutputSchema = z.object({
  answer: z.string().trim().min(1).max(1200),
  decisionId: z.string().trim().min(1).max(180).nullable(),
  decisionVersion: z.string().trim().min(1).max(420).nullable(),
  usedInputKeys: z.array(z.enum([
    "decision",
    "readiness",
    "recovery_evidence",
    "training_status",
    "nutrition_gap",
    "body_context",
  ])).max(6),
  missingEvidenceKeys: z.array(z.string().trim().min(1).max(80)).max(12),
  knowledgeSourceIds: z.array(z.string().trim().min(1).max(160)).max(8),
  confidence: z.enum(["low", "medium", "high"]),
  proposedActionId: z.string().trim().min(1).max(80).nullable(),
  confirmationRequired: z.boolean(),
  safetyBoundary: z.enum(["none", "medical", "insufficient_evidence", "unavailable"]),
}).strict();

export const foodScanItemSchema = z.object({
  name: z.string().min(1).max(120),
  canonicalName: z.string().min(1).max(120).optional(),
  role: z.enum(["protein", "plant", "carb", "fat", "sauce", "mixed"]),
  estimatedGrams: z.number().min(0.1).max(3000),
  minGrams: z.number().min(0.1).max(3000),
  maxGrams: z.number().min(0.1).max(3000),
  portionConfidence: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  hiddenIngredientsLikely: z.boolean(),
  uncertaintyReasons: z.array(z.string().min(1).max(160)).max(3),
});

export const foodScanOutputSchema = z.object({
  dishName: z.string().min(1).max(120),
  items: z.array(foodScanItemSchema).max(8),
  assumption: z.object({
    ingredientKey: z.enum(["added_oil", "sauce"]),
    name: z.string().min(1).max(80),
    reason: z.string().min(1).max(180),
  }).nullable(),
  summary: z.string().min(1).max(240),
  warnings: z.array(z.string().max(240)).max(4),
  confidence: z.number().min(0).max(1),
  imageQuality: z.enum(["good", "dark", "blurry", "no_food", "unsupported"]),
  needsRetake: z.boolean(),
});

export const aiRecipeOutputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(1).max(320),
  minutes: z.number().int().min(1).max(360),
  ingredients: z.array(recipeIngredientSchema).min(2).max(20),
  steps: z.array(z.string().trim().min(1).max(360)).min(2).max(14),
  confidence: z.number().min(0).max(1),
  warnings: z.array(z.string().trim().min(1).max(240)).max(5),
});

export type CoachAction = z.infer<typeof coachActionSchema>;
export type CoachGeneratedAction = z.infer<typeof coachGeneratedActionSchema>;
export type CoachOutput = z.infer<typeof coachOutputSchema>;
export type FoodScanItem = z.infer<typeof foodScanItemSchema>;
export type FoodScanOutput = z.infer<typeof foodScanOutputSchema>;
export type AiRecipeOutput = z.infer<typeof aiRecipeOutputSchema>;

export type CoachResponse = {
  output: string;
  basis: string[];
  confidence: number;
  actions: Array<CoachAction & {
    actionId: string;
    proposalId: string;
    requiresConfirmation: true;
    status?: "pending" | "proposed";
    expiresAt?: string;
    resultVersion?: number;
  }>;
  source: "ai" | "fallback";
  generatedAt: string;
  fallbackReason?: string;
  safety: { disposition: "clear" | "stop"; trainingAllowed: boolean };
  dailyUsed?: number;
  dailyLimit?: number;
};

export type { FoodScanResultV3 as FoodScanResult } from "@/lib/types";
