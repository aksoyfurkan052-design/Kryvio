# Kryvio Recovery Safety Architecture

## User Flow

1. Confirm explicit personalization consent. Wearable access remains optional and is requested separately on the Devices screen.
2. Load the latest Health summary and show signal freshness, coverage, and missing data.
3. Collect the manual check-in: sleep, energy, stress, and general soreness.
4. Let the user select affected body regions and describe only the fitness-relevant facts needed to adapt training.
5. Evaluate deterministic safety rules before Recovery or training rules.
6. If a warning signal is present, block normal training and show the non-diagnostic escalation message.
7. Otherwise calculate Training Readiness, exclude affected regions, and explain every adjustment from the supplied signals.
8. Save the structured check-in, recalculate Recovery and Daily Decision, and keep the evening reflection unchanged.

## Screen Structure

- Consent gate
- Signal quality and wearable status
- Four-signal morning check-in
- Accessible front/back body-region selector
- Concern details for each selected region
- Urgent-signal confirmation
- Safety result and transparent recommendation basis
- Today decision with Readiness range, confidence, freshness, missing signals, and non-medical notice

## Component Architecture

- `packages/core/recovery-safety`: pure schemas, safety evaluation, body-region mapping, and Coach output validation
- `packages/product-ui/RecoveryCheckInFlow`: shared Web/Android collection UI
- Web `DailyCheckInSheet`: shell, API/state integration, and no domain rules
- Android `MobileCheckInSheet`: native shell, API/state integration, and no domain rules
- `/api/daily-loop/check-in`: validates and persists structured input, then invokes the existing daily-loop recalculation
- `/api/ai/coach`: pre-model red-flag guard and post-model output guard
- Workout session service: server-side safety gate and affected-region exclusion

## Data Models

- `BodyConcern`: region, symptom, intensity, duration, trend, event, movement restriction, swelling/deformity, numbness/weakness
- `RecoverySafetyInput`: body concerns plus urgent systemic signals
- `RecoverySafetyAssessment`: `clear`, `modify`, or `stop`; reasons; excluded regions; training permission
- `DailyCheckIn`: existing signals plus sleep quality, sleep regularity, body concerns, urgent signals, and safety assessment

## Decision Pseudocode

```text
validatedInput = parse(checkIn)
safety = assessRecoverySafety(validatedInput)

if safety.disposition == "stop":
  block normal and adapted workouts
  persist non-diagnostic reasons
  dailyDecision = pause training and seek professional assessment
else:
  recovery = calculateReadinessFromAvailableSignalsOnly()
  if safety.disposition == "modify":
    workout = removeExercisesFor(safety.excludedRegions)
  dailyDecision = chooseOneAction(recovery, nutritionGap, workout)

always show:
  used data, missing data, freshness, confidence, and recommendation basis
```

## Safety Priority

Safety evaluation always runs before Recovery scoring, AI explanation, Coach actions, or workout creation. It never diagnoses a cause. Severe, sudden, worsening, accident-related, movement-limiting, neurological, chest, breathing, fainting, or similarly acute signals produce a deterministic training stop. AI output is rejected when it diagnoses, promises safety, minimizes symptoms, prescribes medication, or claims treatment.

