# Kryvio Final Synthetic Judge Dataset

Status date: 2026-08-13

Environment: isolated Preview only
Fixture identity: `kryvio-devpost-en-v1`

Credentials, account identifiers and full project references are intentionally
excluded. The private fixture tooling and its secrets remain outside Git.

## Safety result

- Synthetic non-owner account named Alex.
- English locale, Europe/Vienna day context and metric units.
- Preview target guard passed and Production was confirmed distinct.
- Ultra beta capability was assigned without billing or a store purchase.
- No private owner data, real Health Connect source, payment data or account
  deletion was used.
- Account-B reads were denied/hidden and foreign row counts were unchanged.
- A second fixture run produced zero new body, weight, health, check-in and
  manual-meal writes.

## Current connected state

### Today and nutrition

- Two synthetic logged-meal days are available.
- Current totals: 1,636.6 kcal and 135.5 g protein.
- Current remainder: 911.4 kcal and 5.5 g protein.
- Food Scan previously completed through the real Preview provider, produced
  four reviewable components and was confirmed once without a duplicate.
- The rerun recognized the existing verified result and did not consume a
  second provider action.

### Recovery

- Personalized baseline coverage: nine valid days.
- Readiness range: 66-82, balanced.
- Signals used: sleep, energy, stress, soreness and resting heart rate.
- HRV is intentionally missing and remains visibly missing.
- Fixture-level confidence is high for the recovery assessment; recommendation
  confidence shown elsewhere remains scoped to that recommendation.
- No diagnosis or medical claim is generated.

### Body composition

- Current body-composition source: manual estimate.
- Confidence: low.
- The value remains marked as an estimate rather than a measured device value.
- Sixteen synthetic weight entries and two synthetic composition entries
  support trends without presenting wearable provenance.

### Training and progression

- Active Upper/Lower plan with four sessions per week.
- Three comparable completed sets at 55 kg produced rep outcomes of
  `10/10/9`, `11/10/10` and `12/12/12`.
- Canonical proposal: increase load from 55 kg to 57.5 kg and reset the target
  rep range to 8-10.
- Recommendation confidence: medium.
- Explicit confirmation is required and the action is reversible.
- Apply, reload, replay, outcome, undo and undo replay passed exactly-once
  checks in the synthetic Preview environment.
- The retained recording state is confirmation-ready; it is not pre-applied.

### Coach

- Historical fixture rehearsal: one provider question matched the current
  Today recommendation at that snapshot.
- Fresh media capture: two provider answers contradicted canonical state by
  referring to completed training, and one also referred to HRV trends while
  HRV was missing.
- Current publication rule: show only the canonical Coach home. Do not publish
  or narrate a generated-answer claim until a fresh grounding E2E passes.

## Dataset counts

| Category | Synthetic records |
| --- | ---: |
| Meal item rows | 12 |
| Completed workout rows | 15 |
| Weight entries | 16 |
| Body-composition measurements | 2 |
| Health daily summaries | 9 |
| Daily check-ins | 2 |

These counts describe the fixture at verification time and are not public user
metrics.

## Five-run rehearsal

The canonical read-only demo path passed 5/5 runs. Every run retained:

- one stable Today recommendation;
- progression 55 kg to 57.5 kg, rep range 8-10;
- medium recommendation confidence;
- confirmation and reversibility;
- recovery range 66-82;
- visible body-estimate provenance;
- logged nutrition;
- no broken navigation or stale canonical-state mismatch.

Food Scan is a prerecorded candidate because its provider adds network
variance. Coach generated answers are blocked; the canonical Coach home is a
static candidate. Today, progression, Recovery and Body are suitable for the
live path. Health Connect is represented only by an honest static/missing-data
state.

## Public-data boundary

The final media may show the display name Alex and the synthetic values above.
It must not show credentials, emails, IDs, full project references, local file
paths, browser profiles, notifications, tokens, internal logs or provider
request metadata.
