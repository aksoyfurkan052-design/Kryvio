import type { CanonicalCoachContextRef, DailyDecisionViewModel, DailyIntelligenceViewModel, DailyPlanRowViewModel, DecisionEvidenceViewModel, ReadinessSummaryViewModel } from "./daily-intelligence"

export interface CoachExperienceViewModel {
  contextRef: CanonicalCoachContextRef
  decision: DailyDecisionViewModel
  readiness: ReadinessSummaryViewModel
  evidence: DecisionEvidenceViewModel
  openTask: DailyPlanRowViewModel | null
}

export function buildCoachExperienceView(view: DailyIntelligenceViewModel): CoachExperienceViewModel {
  return {
    contextRef: view.coachContextRef,
    decision: view.decision,
    readiness: view.readiness,
    evidence: view.evidence,
    openTask: view.dailyPlan.find((row) => row.tone === "attention") ?? null,
  }
}

export function coachActionMatchesDecision(actionRoute: string, decision: DailyDecisionViewModel) {
  const actionCategory = categoryForRoute(actionRoute)
  if (decision.category === "data" || decision.category === "recovery" || decision.category === "safety") {
    return actionCategory === "recovery"
  }
  return actionCategory === decision.category
}

function categoryForRoute(route: string): "nutrition" | "training" | "recovery" | "routine" | null {
  const normalized = route.trim().toLowerCase()
  if (normalized.startsWith("/nutrition")) return "nutrition"
  if (normalized.startsWith("/workouts")) return "training"
  if (normalized.startsWith("/recovery") || normalized.startsWith("/dashboard?checkin")) return "recovery"
  if (normalized.startsWith("/supplements")) return "routine"
  return null
}
