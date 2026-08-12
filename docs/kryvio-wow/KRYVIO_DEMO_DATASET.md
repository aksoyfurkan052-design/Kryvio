# Kryvio Synthetic Demo Dataset

Status: specification only; fixture must be created and prevalidated in the
isolated Preview environment. It must never run in Production.

## Safety contract

- Synthetic records only; no real person, email, Health record, photo or
  payment method.
- Dedicated non-owner judge account with ordinary beta capabilities.
- Fixture is account-bound and environment-bound.
- Production builds cannot activate the fixture or Test Clock.
- Credentials live only in the private Devpost field or approved secret store.
- Seed and cleanup are idempotent and record a fixture version.
- Locale changes alter only system/reference aliases, never stored user text.
- No administrator, service-role or billing entitlement is exposed to judges.

## Fixture identity

| Field | Synthetic value |
| --- | --- |
| Display name | Alex |
| Locale | English |
| Time zone | Europe/Vienna |
| Age gate | Adult, synthetic |
| Goal | Improve strength while maintaining body weight |
| Training frequency | 4 sessions/week |
| Units | metric |
| Fixture ID | `kryvio-devpost-en-v1` |

The account email and password are intentionally excluded from this document.

## Body and goal state

| Signal | Synthetic state |
| --- | --- |
| Height | 178 cm |
| Current weight | 78.4 kg |
| Seven-day trend | stable within 0.3 kg |
| Target weight | 78 kg |
| Body-fat estimate | unavailable |
| Resting-energy model | available from accepted profile inputs |

The video should not imply medical accuracy or show body-fat precision when the
underlying value is unavailable.

## Fourteen-day training history

Create eight completed sessions across two weeks:

| Day | Session | Key evidence |
| --- | --- | --- |
| N-13 | Full Body A | Bench 3x8 at 70 kg, RIR 2 |
| N-11 | Full Body B | Squat 3x6 at 90 kg, RIR 2 |
| N-9 | Full Body A | Bench 3x8 at 70 kg, RIR 2 |
| N-7 | Full Body B | Squat 3x6 at 90 kg, RIR 2 |
| N-6 | Full Body A | Bench 3x8 at 70 kg, RIR 3 |
| N-4 | Full Body B | Squat 3x6 at 90 kg, RIR 2 |
| N-2 | Full Body A | Bench 3x8 at 70 kg, RIR 3 |
| N-1 | Recovery session | Mobility completed; no progression evidence |

The repeated comparable bench outcomes support one bounded demonstration
proposal, such as a small load increase, only if the canonical progression
engine produces it. The fixture must not insert a recommendation directly.

## Today state

- Planned session: Full Body A, approximately 40 minutes.
- One canonical focus: review a prepared bench-press progression.
- One primary action: review changes.
- Nutrition: breakfast and lunch already logged; a realistic protein gap
  remains.
- Check-in: completed with no red-flag symptom.
- Supplements: one completed, one open.
- Prepared activity: only real fixture-generated events.

If the engine does not produce this state after seeding, stop and fix the
fixture or choose another genuine state. Do not patch the UI or insert a fake
activity entry.

## Recovery state

- Sleep: synthetic 7 h 12 min, current.
- Resting heart rate: synthetic 54 bpm, inside the fixture baseline.
- HRV: intentionally missing for the primary recording variant.
- Subjective check-in: normal energy, mild quadriceps soreness 2/10.
- Result: usable but not falsely certain; missing HRV remains visible where
  relevant.

An alternate complete-data variant may be prepared for screenshots, but the
missing-HRV state is preferred because it demonstrates trust behavior.

## Nutrition day

| Meal | Components | Purpose |
| --- | --- | --- |
| Breakfast | oats, yogurt, berries | existing meal history |
| Lunch | rice, chicken, vegetables | existing meal history |
| Demo Food Scan | salmon, potatoes, green vegetables | reviewable scan flow |

Use a product-owned synthetic meal image. The scan result must come from the
real configured Preview provider. Before recording, verify analysis, editable
grams, confirmation, exactly-once quota behavior, reload and history. Keep a
manual-search fallback ready; never substitute a fake provider success.

## Coach action state

The preferred action explains the same Today recommendation and offers the same
bounded progression proposal. Required states:

1. proposal created;
2. before/after diff visible;
3. no mutation before confirmation;
4. apply exactly once;
5. applied state survives reload;
6. undo restores the exact original value;
7. replays do not create duplicate mutations.

Use the already implemented canonical proposal contract. Do not seed an
already-applied audit result as if it occurred during the recording.

## Recording variants

| Variant | Purpose |
| --- | --- |
| `clean-start` | Today and Morning Briefing before any demo action |
| `progression-ready` | stable exercise history and generated proposal |
| `missing-hrv` | confidence/evidence honesty |
| `nutrition-gap` | specific remaining protein action |
| `post-apply` | only for reload proof after an actual confirmed action |

Each variant must have an explicit reset command in private QA tooling. Reset
must be limited to the fixture account and Preview environment.

## Pre-recording acceptance

- [ ] Preview target guard passes.
- [ ] Fixture account is not owner/admin and has no real purchase.
- [ ] Seed is idempotent and cleanup succeeds.
- [ ] Today, Recovery and Coach share recommendation ID/version.
- [ ] Progression proposal is generated from evidence, not directly inserted.
- [ ] Food Scan provider path passes with the chosen image.
- [ ] No private notification, browser account, email or status-bar content is
      visible.
- [ ] Force stop/reload preserves the intended state.
- [ ] EN system copy is complete; no mixed locale frame.
- [ ] Production contains no fixture, Preview marker or Test Clock path.
