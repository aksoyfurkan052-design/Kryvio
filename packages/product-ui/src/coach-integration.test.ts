import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8")
const coachUi = source("packages/product-ui/src/coach-experience.tsx")
const dailyExperience = source("packages/product-ui/src/daily-experience.tsx")
const coachCopy = source("packages/product-ui/src/coach-copy.ts")
const webCoach = source("components/screens/AiScreen.tsx")
const webCoachView = source("components/coach/useCoachDailyView.ts")
const webToday = source("components/screens/DashboardScreen.tsx")
const webRecovery = source("components/screens/RecoveryScreen.tsx")
const mobileApp = source("mobile/src/App.tsx")
const mobileCoach = mobileApp.slice(mobileApp.indexOf("function CoachScreen"), mobileApp.indexOf("function updateCoachMealItem"))
const styles = source("packages/product-ui/src/tokens.css")

describe("Coach trust and interaction integration", () => {
  it("derives Web Coach from the same V8 Product Truth pipeline as Today and Recovery", () => {
    expect(webCoachView).toContain('fetch("/api/app/bootstrap"')
    expect(webCoachView).toContain("payload.version !== 8")
    expect(webCoachView).toContain("buildDailyIntelligenceView")
    expect(webCoachView).toContain("buildCoachExperienceView(dailyView)")
    expect(webToday).toContain("buildDailyIntelligenceView")
    expect(webRecovery).toContain("buildDailyIntelligenceView")
  })

  it("uses the canonical Coach view on Web and Android without a second confidence renderer", () => {
    expect(webCoach).toContain("useCoachDailyView(session, locale)")
    expect(webCoach).toContain("<CoachStructuredResponse")
    expect(webCoach).not.toContain("latestTodayDecision")
    expect(webCoach).not.toContain("buildDailyDecision")
    expect(webCoach).not.toContain("confidenceLabel")
    expect(mobileCoach).toContain("buildDailyIntelligenceView")
    expect(mobileCoach).toContain("buildCoachExperienceView")
    expect(mobileCoach).toContain("<CoachStructuredResponse")
    expect(mobileCoach).not.toContain("confidenceLabel")
    expect(coachUi).toContain("<RecommendationEvidenceSummary")
    expect(dailyExperience).toContain("evidence.confidenceLabel")
    expect(coachUi).not.toContain("100%")
  })

  it("sends quick questions in one tap and synchronously blocks double taps", () => {
    expect(webCoach).toContain("onQuestion={(prompt) => void sendMessage(prompt)}")
    expect(webCoach).toContain("if (!clean || requestInFlightRef.current) return")
    expect(webCoach).toContain("requestInFlightRef.current = true")
    expect(mobileCoach).toContain("onQuestion={(prompt) => void sendCoachMessage(prompt)}")
    expect(mobileCoach).toContain("const coachActionRef = useRef(new ActionGate(recordQaAction))")
    expect(mobileCoach).toContain("if (coachFlightRef.current) return coachFlightRef.current")
    expect(mobileCoach).toContain("if (!clean || coachRequestInFlightRef.current) return")
    expect(mobileCoach).toContain("coachRequestInFlightRef.current = true")
    expect(coachUi).toContain("disabled={busy}")
  })

  it("keeps context visible through real loading, offline, and retry states", () => {
    expect(webCoach).toContain("<CoachProcessingState")
    expect(webCoach).toContain("requestFailureKind")
    expect(webCoach).toContain('context="coach"')
    expect(webCoach).toContain("lastAttemptRef.current")
    expect(mobileCoach).toContain("<CoachProcessingState")
    expect(mobileCoach).toContain("coachFailureKind")
    expect(mobileCoach).toContain('context="coach"')
    expect(mobileCoach).toContain("lastCoachPromptRef.current")
    expect(coachUi).not.toContain("setTimeout(")
    expect(coachUi).not.toContain("Math.random(")
  })

  it("keeps evidence secondary, accessible, localized, and reduced-motion safe", () => {
    expect(coachUi).toContain("<details")
    expect(coachUi).toContain("<summary>")
    expect(coachUi).toContain('role="status"')
    expect(coachUi).toContain('aria-live="polite"')
    expect(coachCopy).toContain('confidence: "Sicherheit dieser Empfehlung"')
    expect(coachCopy).toContain('confidence: "Confidence in this recommendation"')
    expect(coachCopy).toContain('confidence: "Bu öneriye duyulan güven"')
    expect(styles).toContain("@media (prefers-reduced-motion: reduce)")
    expect(styles).toContain(".kui-coach-processing")
  })

  it("retains Android Back handling for Coach-owned overlays", () => {
    expect(mobileCoach).toContain("useNativeBackHandler(coachLayerOpen")
    expect(mobileCoach).toContain("setPhotoSourceOpen(false)")
    expect(mobileCoach).toContain('setCapturedImage("")')
  })
})
