import { readFile } from "node:fs/promises"
import { describe, expect, it } from "vitest"

const routePaths = [
  "app/api/intelligence/v1/decisions/[id]/confirm/route.ts",
  "app/api/intelligence/v1/outcomes/route.ts",
  "app/api/intelligence/v1/personalization/route.ts",
  "app/api/intelligence/v1/personalization/[id]/route.ts",
  "app/api/intelligence/v1/personalization/reset/route.ts",
  "app/api/intelligence/v1/personalization/state/route.ts",
] as const

describe("Intelligence runtime integration boundary", () => {
  it("keeps runtime environment ownership independent from AI usage policy", async () => {
    const runtime = await readFile("lib/intelligenceRuntime.ts", "utf8")
    const server = await readFile("lib/intelligenceV1Server.ts", "utf8")
    const productTruth = await readFile("lib/intelligence/server.ts", "utf8")

    expect(runtime).toContain("@/lib/environment/runtimeEnvironment")
    expect(runtime).not.toContain("@/lib/ai/usagePolicy")
    expect(server).toContain('import type { UsageEnvironment } from "@/lib/environment/runtimeEnvironment"')
    expect(productTruth).toContain('resolveIntelligenceV1Runtime } from "@/lib/intelligenceRuntime"')
    expect(productTruth).not.toContain('resolveIntelligenceV1Runtime } from "@/lib/intelligenceV1Server"')
  })

  it("keeps every productive route authenticated and server scoped", async () => {
    for (const path of routePaths) {
      const source = await readFile(path, "utf8")
      expect(source, path).toContain("authenticateRequest(request)")
      expect(source, path).toContain("resolveIntelligenceV1Runtime()")
      expect(source, path).toContain("auth.user.id")
      expect(source, path).not.toMatch(/parsed\.data\.(?:userId|accountId|environment)/)
      expect(source, path).not.toMatch(/console\.(?:log|warn|error)/)
    }
  })
})
