# Kryvio Data Trust Model

## Canonical flow

`signal -> validation -> baseline -> recovery state -> ranked recommendation -> presenter`

UI components never calculate recovery, AI confidence or recommendation
category. The readiness presenter may calculate a midpoint only for visual
progress geometry; user-facing values remain the canonical server range.

## Canonical readiness view

One selector must provide:

- current score or null
- readiness range or null
- previous score or null
- band
- confidence level
- coverage
- missing signals
- freshness
- calculated timestamp
- rule version

Today, Recovery, Training and Coach consume this selector without local midpoint,
rounding or stale-cache rules.

## Confidence policy

- Internal confidence is bounded and calibrated by domain evidence.
- User-facing adaptive confidence is `low`, `medium` or `high`.
- Estimated AI recognition never communicates absolute certainty.
- Missing, stale or low-quality evidence can only reduce confidence.
- A score of `1` from an external model or deterministic identity match is not
  rendered as `100% confidence` for a meal or health decision.

## Recommendation integrity

Title, summary, reason, evidence, actions, timestamps and source events share one
recommendation ID and category. The presenter cannot mix fields from separate
recommendations. Category-action and category-evidence invariants are tested.

## Expiry and refresh

Meal, check-in, workout, health, weight and supplement events invalidate only
the scopes documented in `docs/kryvio-overhaul/INTELLIGENCE_ENGINE.md`. Stale
recommendations are never promoted as current.
