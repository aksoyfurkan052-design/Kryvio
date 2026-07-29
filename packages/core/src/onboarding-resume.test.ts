import { describe, expect, it } from "vitest"
import { createDefaultOnboardingDraft } from "./personalization"
import { createOnboardingResumeSnapshot, parseOnboardingResumeSnapshot } from "./onboarding-resume"

describe("onboarding process-death resume", () => {
  it("restores the exact account-scoped draft and step", () => {
    const fallback = createDefaultOnboardingDraft("en")
    const draft = { ...fallback, name: "QA Account", weightKg: 82 }
    const stored = createOnboardingResumeSnapshot(draft, 4)

    expect(parseOnboardingResumeSnapshot(stored, fallback, "en")).toEqual({
      version: 1,
      step: 4,
      draft,
    })
  })

  it("migrates a legacy draft without inventing a later step", () => {
    const fallback = createDefaultOnboardingDraft("de")
    const restored = parseOnboardingResumeSnapshot({ ...fallback, name: "QA Legacy", goal: "Performance" }, fallback, "de")

    expect(restored.step).toBe(0)
    expect(restored.draft.name).toBe("QA Legacy")
    expect(restored.draft.goal).toBe("Performance")
  })

  it("keeps the active presentation locale atomic without translating user input", () => {
    const fallback = createDefaultOnboardingDraft("tr")
    const restored = parseOnboardingResumeSnapshot({
      version: 1,
      step: 3,
      draft: { ...createDefaultOnboardingDraft("de"), name: "Eigener Name", foodDislikes: "Eigener Eintrag" },
    }, fallback, "tr")

    expect(restored.draft.locale).toBe("tr")
    expect(restored.draft.name).toBe("Eigener Name")
    expect(restored.draft.foodDislikes).toBe("Eigener Eintrag")
  })

  it("clamps corrupted step values to the supported calibration range", () => {
    const fallback = createDefaultOnboardingDraft("en")
    expect(parseOnboardingResumeSnapshot({ version: 1, step: 99, draft: fallback }, fallback, "en").step).toBe(6)
    expect(parseOnboardingResumeSnapshot({ version: 1, step: -4, draft: fallback }, fallback, "en").step).toBe(0)
  })
})
