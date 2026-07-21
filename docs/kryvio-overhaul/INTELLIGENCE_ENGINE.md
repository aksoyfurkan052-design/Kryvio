# Kryvio V47 Intelligence Engine

## Rule

AI explains a calculated result. It does not calculate readiness, macros, score, baseline or plan changes.

## Evidence

Each signal carries:

- key, value and unit
- source and measurement method
- measured/imported time
- freshness and quality
- availability and permission state

## Baselines

- Default window: 28 valid days.
- Personalization begins at seven valid days.
- Robust center/range is used instead of a simple mean where supported.
- HRV methods are never mixed.
- Insufficient data produces a wider range and lower confidence.

## Recommendation Ranking

Stable score components:

1. Safety gate.
2. Relevance to the current day.
3. Time urgency.
4. Confidence/evidence coverage.
5. Actionability.
6. Completion and suppression state.

Safety recommendations always win. Completed, dismissed or expired recommendations cannot become the Today primary action.

## Invalidation Scopes

- Meal: nutrition totals, decision, meal feedback.
- Weight: expenditure trend and long-term insights.
- Workout: training load, recovery, decision and weekly review.
- Check-in: recovery, safety, decision and training suggestion.
- Health sync: baselines, recovery, decision and health diagnostics.
- Supplement log: routine progress and weekly review only.

## Persistent Adjustments

Calories, protein target and saved training-plan changes require explicit confirmation. A recommendation may preview the before/after values, but cannot apply itself.

## Weekly Review Guardrails

- Every insight references real aggregates and coverage.
- No cross-domain causal claim without a supported rule.
- Low coverage returns a data-building focus rather than a hidden pattern.
- Reviews are versioned and can be regenerated idempotently.
