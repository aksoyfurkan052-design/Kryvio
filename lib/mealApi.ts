import { mealConfirmationItems, type FoodReviewDraft, type MealLogResult } from "@kryvio/core"
import type { Session } from "@supabase/supabase-js"
import type { Locale, MealType } from "@/lib/types"

export async function confirmMealDrafts(input: { session: Session; locale: Locale; mealType: MealType; drafts: Array<FoodReviewDraft & { estimatedGrams?: number }>; idempotencyKey?: string }): Promise<MealLogResult> {
  const response = await fetch("/api/meals/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${input.session.access_token}`, "Idempotency-Key": input.idempotencyKey || crypto.randomUUID() },
    body: JSON.stringify({ locale: input.locale, mealType: input.mealType, items: mealConfirmationItems(input.drafts) }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "meal_save_failed")
  return payload as MealLogResult
}

export async function updateMealDraft(input: { session: Session; mealId: string; locale: Locale; draft: FoodReviewDraft; favorite?: boolean }): Promise<MealLogResult> {
  const item = mealConfirmationItems([input.draft])[0]
  const response = await fetch(`/api/meals/${encodeURIComponent(input.mealId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${input.session.access_token}`, "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ locale: input.locale, name: item.name, mealType: input.draft.mealType, grams: item.grams, favorite: input.favorite, referenceToken: item.referenceToken, correctedPer100g: item.correctedPer100g, availableNutrients: item.availableNutrients }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "meal_update_failed")
  return payload as MealLogResult
}

export async function deleteMealById(session: Session, mealId: string) {
  const response = await fetch(`/api/meals/${encodeURIComponent(mealId)}`, { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() } })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "meal_delete_failed")
  return payload
}
