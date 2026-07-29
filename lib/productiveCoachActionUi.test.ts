import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const web = readFileSync(new URL("../components/screens/AiScreen.tsx", import.meta.url), "utf8")
const mobile = readFileSync(new URL("../mobile/src/App.tsx", import.meta.url), "utf8")
const mobileApi = readFileSync(new URL("../mobile/src/api.ts", import.meta.url), "utf8")
const shared = readFileSync(new URL("../packages/product-ui/src/coach-experience.tsx", import.meta.url), "utf8")
const provider = readFileSync(new URL("../components/providers/FitCoreProvider.tsx", import.meta.url), "utf8")

describe("productive Coach action clients", () => {
  it("uses one shared before/after, effect, duration, applied, and undo presentation", () => {
    expect(shared).toContain("export function CoachProductiveActionDetails")
    expect(shared).toContain("export function CoachProductiveActionResult")
    expect(web).toContain("<CoachProductiveActionDetails")
    expect(web).toContain("<CoachProductiveActionResult")
    expect(mobile).toContain("<CoachProductiveActionDetails")
    expect(mobile).toContain("<CoachProductiveActionResult")
  })

  it("waits for a server result and exposes the same resolve and undo endpoints on web and mobile", () => {
    expect(web).toContain("/resolve")
    expect(web).toContain("/undo")
    expect(web).toContain("await response.json()")
    expect(mobileApi).toContain("/resolve")
    expect(mobileApi).toContain("/undo")
    expect(mobile).toContain("await resolveCoachAction")
    expect(mobile).toContain("await undoCoachAction")
  })

  it("does not navigate after applying the productive mutation", () => {
    expect(web).toContain('proposal.actionType !== "adjust_calorie_target"')
    expect(mobile).toContain('action.actionType !== "adjust_calorie_target"')
  })

  it("does not claim a client-side target mutation", () => {
    const reducerCase = provider.slice(provider.indexOf('case "resolveCoachProposal"'), provider.indexOf('case "dismissEvent"'))
    expect(reducerCase).not.toContain("caloriesTarget:")
    expect(reducerCase).not.toContain("proteinTarget:")
  })
})
