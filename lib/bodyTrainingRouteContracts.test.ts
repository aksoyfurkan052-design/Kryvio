import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const mutationRoutes = [
  "app/api/body-composition/route.ts",
  "app/api/body-composition/[id]/route.ts",
  "app/api/training/setup/route.ts",
  "app/api/training/setup/draft/route.ts",
  "app/api/training/setup/skip/route.ts",
  "app/api/training/sessions/start/route.ts",
]

describe("body composition and adaptive training route contracts", () => {
  const routes = mutationRoutes.map((file) => [file, readFileSync(resolve(process.cwd(), file), "utf8")] as const)

  it("authenticates every mutation and derives account and environment on the server", () => {
    for (const [file, source] of routes) {
      expect(source, file).toContain("authenticateRequest(request)")
      expect(source, file).toContain("resolveRuntimeUsageEnvironment()")
      expect(source, file).toContain("requireIdempotency: true")
      expect(source, file).not.toMatch(/body\.userId|body\.accountId|parsed\.data\.userId|parsed\.data\.environment/)
    }
  })

  it("uses service-only persistence for private body and plan state", () => {
    for (const file of ["app/api/body-composition/route.ts", "app/api/body-composition/[id]/route.ts", "app/api/training/setup/route.ts", "app/api/training/setup/draft/route.ts", "app/api/training/setup/skip/route.ts"]) {
      expect(routes.find(([candidate]) => candidate === file)?.[1] ?? "", file).toContain("getSupabaseAdmin")
    }
    const workoutServer = readFileSync(resolve(process.cwd(), "lib/workoutApi.ts"), "utf8")
    expect(workoutServer).toContain("startSessionFromAdaptivePlan")
    expect(workoutServer).toContain("getSupabaseAdmin()")
    expect(workoutServer).toContain("adjusted: true")
    expect(workoutServer).toContain('from("recovery_daily_states")')
    expect(workoutServer).toContain('from("daily_checkins")')
  })

  it("keeps preview non-mutating and confirmation explicit", () => {
    const preview = readFileSync(resolve(process.cwd(), "app/api/training/setup/preview/route.ts"), "utf8")
    expect(preview).toContain("persisted: false")
    expect(preview).not.toContain("v53_complete_training_setup")
    expect(routes.find(([file]) => file === "app/api/training/setup/route.ts")?.[1]).toContain("v53_complete_training_setup")
  })

  it("prefills first-entry training from confirmed onboarding without persisting it", () => {
    const setup = readFileSync(resolve(process.cwd(), "app/api/training/setup/route.ts"), "utf8")
    expect(setup).toContain('from("onboarding_calibrations").select("answers")')
    expect(setup).toContain("deriveTrainingProfileFromOnboarding")
    expect(setup).toContain("profile: storedProfile ?? prefillProfile")
  })

  it("does not report a durable body measurement as failed when only materialization is pending", () => {
    const route = readFileSync(resolve(process.cwd(), "app/api/body-composition/route.ts"), "utf8")
    expect(route).toContain("intelligenceMaterializationPending = true")
    expect(route).toContain("intelligenceMaterializationPending,")
    expect(route).not.toMatch(/catch\s*\{\s*return nativeJson\(request, \{ error: "intelligence_materialization_pending"/)
  })
})
