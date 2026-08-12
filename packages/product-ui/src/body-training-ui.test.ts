import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const body = readFileSync(resolve(process.cwd(), "packages/product-ui/src/body-composition.tsx"), "utf8")
const training = readFileSync(resolve(process.cwd(), "packages/product-ui/src/training-os.tsx"), "utf8")
const tokens = readFileSync(resolve(process.cwd(), "packages/product-ui/src/tokens.css"), "utf8")
const webTraining = readFileSync(resolve(process.cwd(), "components/screens/WorkoutsScreen.tsx"), "utf8")
const mobileTraining = readFileSync(resolve(process.cwd(), "mobile/src/App.tsx"), "utf8")
const webProfile = readFileSync(resolve(process.cwd(), "components/screens/ProfileScreen.tsx"), "utf8")
const mobileProfile = readFileSync(resolve(process.cwd(), "mobile/src/secondary.tsx"), "utf8")

describe("body composition and adaptive training presentation", () => {
  it("shows source, date, confidence and history without photo estimation", () => {
    expect(body).toContain("Body composition")
    expect(body).toContain("Körperzusammensetzung")
    expect(body).toContain("Vücut kompozisyonu")
    expect(body).toContain("snapshot.currentMeasurement.confidenceClass")
    expect(body).toContain("formatDate(item.measuredAt")
    expect(body).not.toMatch(/camera|photo|image upload|body scan/i)
  })

  it("requires preview and explicit confirmation before persistence", () => {
    expect(training).toContain("onPreview")
    expect(training).toContain("onConfirm")
    expect(training).toContain("Nothing has been saved yet")
    expect(training).toContain("onDraftChange")
    expect(training).toContain("canSkip")
    expect(training).toContain('profile.source === "onboarding" ? "training_setup" : "user_review"')
    expect(training).toContain("diffTrainingPlans(previousPlan, plan)")
  })

  it("uses the same shared flow on web and mobile", () => {
    for (const source of [webTraining, mobileTraining]) {
      expect(source).toContain("<TrainingSetupFlow")
      expect(source).toContain("<AdaptiveTrainingHome")
      expect(source).toContain("onDraftChange")
      expect(source).toContain("trainingSetupInProgress")
      expect(source).toMatch(/currentPlan=\{(?:trainingSystem|canonicalTrainingSystem)\.activePlan\}/)
    }
  })

  it("does not invent a body-fat value for an empty measurement form", () => {
    expect(body).toContain('useState<number | "">')
    expect(body).not.toMatch(/currentMeasurement\?\.bodyFatPercent\s*\?\?\s*20/)
  })

  it("retains accessible touch targets and reduced motion", () => {
    expect(tokens).toMatch(/kui-training[\s\S]*min-height:\s*48px/)
    expect(tokens).toMatch(/\.kui-product-header \.kui-tabs button\s*\{[^}]*min-height:\s*var\(--control-min-size\)/)
    expect(tokens).toContain("prefers-reduced-motion: reduce")
    expect(tokens).toMatch(/\.kui-exercise-draft header button\s*\{[^}]*width:\s*var\(--control-min-size\)[^}]*height:\s*var\(--control-min-size\)/)
    expect(webTraining).toContain("grid h-12 w-12 place-items-center")
    expect(webTraining).not.toContain("grid h-9 w-9 place-items-center")
    expect(training).toContain('aria-current={index === step ? "step"')
    expect(training).toContain('aria-busy={busy}')
    expect(body).toContain('aria-labelledby="body-composition-title"')
    expect(body).toContain('aria-busy={busy}')
  })

  it("uses the shared modal contract for body-composition entry", () => {
    expect(body).toContain("<AppModal")
    expect(body).toContain('className="kui-body-composition-modal"')
    expect(body).toContain("closeLabel={c.close}")
    expect(body).toContain('close: "Close", cancel: "Cancel"')
    expect(body).toContain("dismissOnBackdrop={!busy}")
    expect(body).toContain("dismissOnEscape={!busy}")
    expect(body).not.toContain('{editing && <form className="kui-body-form"')
  })

  it("keeps the adaptive plan as the single training start source", () => {
    for (const source of [webTraining, mobileTraining]) {
      expect(source).toContain("adaptiveNextSession")
      expect(source).toContain("headerRecommendation")
    }
    expect(webTraining).not.toContain("plan={trainingSystem.activePlan} onStart=")
    expect(mobileTraining).not.toContain("plan={canonicalTrainingSystem.activePlan} onStart=")
  })

  it("does not leave body composition behind an endless loading skeleton", () => {
    expect(webProfile).toContain('<ProductState kind="error"')
    expect(webProfile).toContain("bodyLoading ? <Skeleton")
    expect(webProfile).toContain('className="account-body-composition-disclosure"')
    expect(mobileProfile).toContain('className="account-body-composition-disclosure"')
    expect(webProfile).toContain("accountCopy.rows.bodyCompositionDetail")
    expect(mobileProfile).toContain("account.rows.bodyCompositionDetail")
    expect(mobileProfile).toContain("setBodyData(await loadMobileBodyComposition(session))")
    expect(tokens).toContain(".account-body-composition-disclosure:not([open]) > .account-body-composition-content { display: none; }")
  })
})
