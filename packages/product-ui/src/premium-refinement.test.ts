import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const readSource = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8")

const screens = readSource("packages/product-ui/src/screens.tsx")
const productCopy = readSource("packages/product-ui/src/copy.ts")
const dailyCopy = readSource("packages/product-ui/src/daily-copy.ts")
const analytics = readSource("packages/product-ui/src/data-viz.tsx")
const mobileApp = readSource("mobile/src/App.tsx")
const mobileSecondary = readSource("mobile/src/secondary.tsx")
const productStyles = readSource("packages/product-ui/src/tokens.css")
const webCoach = readSource("components/screens/AiScreen.tsx")
const webNutrition = readSource("components/screens/NutritionScreen.tsx")
const webTraining = readSource("components/screens/WorkoutsScreen.tsx")
const webSupplements = readSource("components/screens/SupplementsScreen.tsx")
const publicDemo = readSource("components/demo/DemoExperience.tsx")
const publicFoodDemoSeed = readSource("components/demo/foodDemoSeed.ts")

describe("premium refinement contracts", () => {
  it("keeps Nutrition metric-first and removes the empty calorie ring from its header", () => {
    const nutritionHeader = screens.slice(
      screens.indexOf("export function NutritionProductHeader"),
      screens.indexOf("export function TrainingProductHeader"),
    )

    expect(nutritionHeader).toContain('className="kui-nutrition-focus"')
    expect(nutritionHeader).toContain("caloriesRemaining")
    expect(nutritionHeader).toContain("proteinRemaining")
    expect(nutritionHeader).toContain("nutritionToday.remaining.calories")
    expect(nutritionHeader).toContain('className="kui-nutrition-primary-action"')
    expect(nutritionHeader).toContain('className="kui-nutrition-secondary-actions"')
    expect(nutritionHeader).toContain('className="kui-nutrition-empty-copy"')
    expect(nutritionHeader).not.toContain("Math.max(0, caloriesTarget - calories)")
    expect(nutritionHeader).not.toContain("NutritionIntelligence")
    expect(nutritionHeader).not.toContain("<MetricRing")
  })

  it("localizes the Nutrition empty state and keeps detail nutrition below meals", () => {
    expect(productCopy).toContain('nutritionEmptyTitle: "Noch nichts erfasst"')
    expect(productCopy).toContain('nutritionEmptyTitle: "Nothing logged yet"')
    expect(productCopy).toContain('nutritionEmptyTitle: "Henüz bir şey kaydedilmedi"')
    expect(webNutrition.indexOf("nutrition-meals-section")).toBeLessThan(webNutrition.indexOf("<NutritionIntelligence"))
    expect(mobileApp.indexOf('className="meal-list"')).toBeLessThan(mobileApp.indexOf("<NutritionIntelligence"))
    expect(mobileApp).toContain("searchOpen || query.trim().length > 0")
  })

  it("uses concrete product language instead of the retired marketing headings", () => {
    const visibleCopy = `${productCopy}\n${dailyCopy}`

    for (const retiredPhrase of ["Fuel for your day", "Training with context", "Important today"]) {
      expect(visibleCopy).not.toContain(retiredPhrase)
    }
    expect(visibleCopy).toContain("Today's focus")
    expect(visibleCopy).toContain("Heute im Fokus")
    expect(visibleCopy).toContain("Bugünün odağı")
  })

  it("presents one featured analytics metric and discloses secondary metrics", () => {
    expect(analytics).toContain('className="kui-analytics-featured"')
    expect(analytics).toContain('className="kui-analytics-details"')
    expect(analytics).toContain("secondaryMetrics.map")
    expect(productStyles).toContain(".kui-analytics-featured")
    expect(productStyles).toContain(".kui-analytics-details")
  })

  it("makes Coach prompts direct actions and avoids completed zero-minute sessions", () => {
    expect(mobileApp).toContain("onQuestion={(prompt) => void sendCoachMessage(prompt)}")
    expect(mobileApp).toContain("coachRequestInFlightRef.current")
    expect(mobileApp).toContain("c.incomplete")
    expect(mobileApp).not.toContain("`${Math.round((workout.elapsedSeconds || 0) / 60)} min`")
    expect(webCoach).toContain("onQuestion={(prompt) => void sendMessage(prompt)}")
    expect(webCoach).toContain("requestInFlightRef.current")
    expect(webTraining).toContain("actualDuration >= 60 ? formatTime(actualDuration) : c.incomplete")
  })

  it("keeps Nutrition and Supplements compact while preserving actionable states", () => {
    expect(webNutrition).toContain("divide-y divide-white/[0.07] border-t")
    expect(webNutrition).not.toContain('aria-label="Delete"')
    expect(webSupplements).toContain("<Skeleton")
    expect(webSupplements).toContain('kind="error" compact')
    expect(webSupplements).toContain("actionLabel={copy.retry}")
  })

  it("keeps account capabilities reachable through the focused membership entry", () => {
    expect(mobileSecondary).toContain("<AccountSection title={account.sections.membership}>")
    expect(mobileSecondary).toContain("label={account.rows.managePlan}")
    expect(mobileSecondary).toContain('onClick={() => onOpen("premium")}')
  })

  it("uses unframed hierarchy for the daily decision and recovery meaning", () => {
    expect(productStyles).toContain(".kui-daily-decision,")
    expect(productStyles).toContain(".kui-recovery-meaning-hero")
    expect(productStyles).toContain("background: transparent")
  })

  it("keeps the public demo localized across DE, EN, and TR", () => {
    expect(publicDemo).not.toContain(">One Daily Decision<")
    expect(publicDemo).not.toContain(">Optimal<")
    expect(publicDemo).not.toContain(">AI estimate<")
    expect(publicDemo).toContain('focus: "Heute im Fokus"')
    expect(publicDemo).toContain('focus: "Today\'s focus"')
    expect(publicDemo).toContain('focus: "Bugünün odağı"')
    expect(publicFoodDemoSeed).toContain('de: "Gegrilltes Hähnchen"')
    expect(publicFoodDemoSeed).toContain('en: "Grilled chicken"')
    expect(publicFoodDemoSeed).toContain('tr: "Izgara tavuk"')
    expect(publicFoodDemoSeed).toContain('persistence: "none"')
    expect(publicDemo).toContain("publicFoodDemoSeed(locale)")
    expect(publicDemo).toContain('kicker: "Fokussierte Einheit"')
    expect(publicDemo).toContain('sleepValue: "7,8 Std."')
    expect(publicDemo).toContain('alt={c.imageAlt}')
  })
})
