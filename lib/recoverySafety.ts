import { z } from "zod"
import {
  bodyConcernSymptoms,
  bodyRegions,
  concernDurations,
  concernTrends,
  urgentRecoverySignals,
  type BodyConcern,
  type RecoverySafetyInput,
} from "@kryvio/core"

export const bodyConcernSchema = z.object({
  id: z.string().trim().min(1).max(80),
  region: z.enum(bodyRegions),
  symptom: z.enum(bodyConcernSymptoms),
  intensity: z.number().int().min(0).max(10),
  duration: z.enum(concernDurations),
  trend: z.enum(concernTrends),
  suddenEvent: z.boolean(),
  movementRestricted: z.boolean(),
  visibleSwellingOrDeformity: z.boolean(),
  numbnessOrWeakness: z.boolean(),
}).strict()

export const recoverySafetyInputSchema = z.object({
  bodyConcerns: z.array(bodyConcernSchema).max(bodyRegions.length).default([]),
  urgentSignals: z.array(z.enum(urgentRecoverySignals)).max(urgentRecoverySignals.length).default([]),
}).strict()

export function safetyInputFromRow(row: Record<string, unknown>): RecoverySafetyInput {
  const parsed = recoverySafetyInputSchema.safeParse({
    bodyConcerns: Array.isArray(row.body_concerns) ? row.body_concerns : [],
    urgentSignals: Array.isArray(row.urgent_signals) ? row.urgent_signals : [],
  })
  return parsed.success ? parsed.data : { bodyConcerns: [], urgentSignals: [] }
}

export function bodyConcernsFromUnknown(value: unknown): BodyConcern[] {
  const parsed = z.array(bodyConcernSchema).max(bodyRegions.length).safeParse(value)
  return parsed.success ? parsed.data : []
}

