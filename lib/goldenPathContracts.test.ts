import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const mobileApi = readFileSync(new URL("../mobile/src/api.ts", import.meta.url), "utf8")
const mobileApp = readFileSync(new URL("../mobile/src/App.tsx", import.meta.url), "utf8")
const mealConfirm = readFileSync(new URL("../app/api/meals/confirm/route.ts", import.meta.url), "utf8")
const coachMealConfirm = readFileSync(new URL("../app/api/coach/meal-review/confirm/route.ts", import.meta.url), "utf8")
const bootstrap = readFileSync(new URL("../app/api/app/bootstrap/route.ts", import.meta.url), "utf8")
const workoutStart = readFileSync(new URL("../app/api/workouts/sessions/route.ts", import.meta.url), "utf8")
const workoutUpdate = readFileSync(new URL("../app/api/workouts/sessions/[id]/route.ts", import.meta.url), "utf8")
const coach = readFileSync(new URL("../app/api/ai/coach/route.ts", import.meta.url), "utf8")
const coachResolve = readFileSync(new URL("../app/api/coach/actions/[id]/resolve/route.ts", import.meta.url), "utf8")
const onboarding = readFileSync(new URL("../app/api/onboarding/complete/route.ts", import.meta.url), "utf8")
const onboardingMigration = readFileSync(new URL("../supabase/migrations/20260713125727_v41_consent_supplement_health_ui.sql", import.meta.url), "utf8")
const workoutDurabilityMigration = readFileSync(new URL("../supabase/migrations/20260727102000_workout_session_durability.sql", import.meta.url), "utf8")

describe("Golden Path server contracts", () => {
  it("routes search, barcode, and Food Scan saves through one reviewed meal confirmation", () => {
    expect(mobileApp).toContain("await addMeal(session, locale, selected.mealType as MealType, [selected])")
    expect(mobileApp).toContain('await addMeal(session, locale, "Mittagessen", scanDrafts)')
    expect(mobileApi).toContain("return addMeal(session, locale, meal as MealType, drafts)")
    expect(mobileApi).toContain('operationType: "meal_upsert"')
    expect(mealConfirm).toContain("requireIdempotency: true")
    expect(mealConfirm).toContain('admin.rpc("v38_confirm_meal_log"')
    expect(mealConfirm).toContain('runLiveReplan(operationContext, "meal_saved"')
  })

  it("keeps the Coach meal confirmation server-backed, idempotent, and live-replanned", () => {
    expect(coachMealConfirm).toContain("requireIdempotency: true")
    expect(coachMealConfirm).toContain('.eq("id", token.reviewId)')
    expect(coachMealConfirm).toContain('.eq("user_id", auth.user.id)')
    expect(coachMealConfirm).toContain('admin.rpc("v37_confirm_meal_review"')
    expect(coachMealConfirm).toContain('runLiveReplan(auth, "meal_saved"')
  })

  it("separates the current-day meal snapshot from retained history", () => {
    expect(bootstrap).toContain("const historyDate = addDaysToDayKey(dateKey, -30)")
    expect(bootstrap).toContain('context.supabase.from("meals").select("*").eq("user_id", userId).gte("created_at", historyIso)')
    expect(bootstrap).toContain("const mealsToday = (mealHistory.data ?? []).filter")
    expect(bootstrap).toContain("meals: mealsToday")
    expect(bootstrap).toContain("mealHistory: mealHistory.data ?? []")
  })

  it("requires idempotency for workout start/update and carries ordered mutation time", () => {
    expect(workoutStart).toContain("requireIdempotency: true")
    expect(workoutStart).toContain("startSessionFromTemplate(context, parsed.data, guard.context.requestId)")
    expect(workoutUpdate).toContain("requireIdempotency: true")
    expect(workoutUpdate).toContain("updateWorkoutSession(auth, id, parsed.data, guard.context.requestId)")
    expect(mobileApi).toContain("const mutationCreatedAt = orderedWorkoutMutationTimestamp()")
    expect(mobileApi).toContain('operationType: "workout_update"')
    expect(workoutDurabilityMigration).toContain("workouts_one_live_session_per_user_idx")
    expect(workoutDurabilityMigration).toContain("where status in ('active', 'paused')")
  })

  it("binds Coach proposals to canonical recommendations and rejects stale confirmation", () => {
    expect(coach).toContain("recommendationId: context.recommendation.id")
    expect(coach).toContain("recommendationVersion: context.recommendation.version")
    expect(coach).toContain("requiresConfirmation: true as const")
    expect(coachResolve).toContain("proposalRecommendationState(proposal.payload, current)")
    expect(coachResolve).toContain('"stale_recommendation"')
    expect(coachResolve).toContain("replayCoachResolution")
  })

  it("completes onboarding through one service RPC with deterministic upserts", () => {
    expect(onboarding).toContain("requireIdempotency: true")
    expect(onboarding).toContain('admin.rpc("v41_complete_onboarding"')
    expect(onboardingMigration).toContain("on conflict (id) do update")
    expect(onboardingMigration).toContain("on conflict (user_id) do update")
    expect(onboardingMigration).toContain("grant execute on function public.v41_complete_onboarding")
    expect(onboardingMigration).toContain("to service_role")
  })
})
