import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { publicFoodDemoSeed } from "./foodDemoSeed"

describe("synthetic food demo policy", () => {
  it("provides clearly synthetic locale-specific public demo data", () => {
    expect(publicFoodDemoSeed("de").items.map((item) => item.name)).toEqual([
      "Gegrilltes Hähnchen",
      "Basmatireis",
      "Tomatensalat",
    ])
    expect(publicFoodDemoSeed("en").items.map((item) => item.name)).toEqual([
      "Grilled chicken",
      "Basmati rice",
      "Tomato salad",
    ])
    expect(publicFoodDemoSeed("tr").items.map((item) => item.name)).toEqual([
      "Izgara tavuk",
      "Basmati pirinci",
      "Domates salatası",
    ])
    expect(publicFoodDemoSeed("en")).toMatchObject({
      synthetic: true,
      persistence: "none",
      datasetId: "kryvio-public-food-demo-v1",
    })
  })

  it("keeps the synthetic seed out of authenticated production data paths", () => {
    const authenticatedSources = [
      "components/providers/FitCoreProvider.tsx",
      "components/screens/NutritionScreen.tsx",
      "lib/coreLoop.ts",
      "mobile/src/App.tsx",
      "app/api/app/bootstrap/route.ts",
      "app/api/meals/confirm/route.ts",
    ]
    for (const file of authenticatedSources) {
      expect(readFileSync(resolve(process.cwd(), file), "utf8"), file)
        .not.toContain("foodDemoSeed")
    }
  })

  it("contains no account, admin, provider, or persistence fields", () => {
    const serialized = JSON.stringify(publicFoodDemoSeed("en"))
    expect(serialized).not.toMatch(/user_id|account|admin|supabase|provider|persisted/i)
    expect(serialized).toContain('"persistence":"none"')
  })
})
