import "server-only"

import { nutrientProfileFromServing, type NutrientKey, type NutrientProfile } from "@kryvio/core"
import { nutrientAmounts, nutrientProfileFromSearchResult } from "@/lib/nutritionProfile"
import { signReviewToken, verifyReviewToken } from "@/lib/reviewToken"
import type { FoodSearchResult, NutritionReference } from "@/lib/types"

type NutritionTokenPayload = {
  userId: string
  profile: NutrientProfile
  foodName?: string
}

const PURPOSE = "nutrition_reference_v1"

export function signNutritionReferenceToken(userId: string, profile: NutrientProfile, foodName?: string) {
  return signReviewToken({ userId, profile, foodName }, { purpose: PURPOSE, ttlMs: 7 * 24 * 60 * 60 * 1000 })
}

export function verifyNutritionReferenceToken(token: string, userId: string) {
  const payload = verifyNutritionReferencePayload(token, userId)
  return payload?.profile ?? null
}

export function verifyNutritionReferencePayload(token: string, userId: string) {
  const payload = verifyReviewToken<NutritionTokenPayload>(token, PURPOSE)
  if (!payload || payload.userId !== userId || !payload.profile) return null
  return payload
}

export function tokenizeFoodSearchResult(userId: string, result: FoodSearchResult): FoodSearchResult {
  const unsigned = nutrientProfileFromSearchResult(result)
  const token = signNutritionReferenceToken(userId, unsigned, result.name)
  const profile = { ...unsigned, referenceToken: token }
  return { ...result, nutrientProfile: profile, referenceToken: token }
}

export function tokenizeNutritionReference(userId: string, reference: NutritionReference, foodName?: string): NutritionReference {
  const unsigned = nutrientProfileFromServing({
    servingGrams: 100,
    amounts: nutrientAmounts({ ...reference.per100g, micros: reference.micros }),
    availableNutrients: reference.availableNutrients as NutrientKey[] | undefined,
    source: reference.source,
    sourceFoodId: reference.sourceFoodId,
    sourceLabel: reference.sourceLabel,
    quality: reference.quality,
    visual: reference.visual,
  })
  const token = signNutritionReferenceToken(userId, unsigned, foodName)
  return { ...reference, nutrientProfile: { ...unsigned, referenceToken: token }, referenceToken: token }
}
