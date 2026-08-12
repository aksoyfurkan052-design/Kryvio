# Kryvio Devpost Demo Script

Status: recording draft. Owner voice, verified GPT-5.6 evidence and final
fixture rehearsal are required before recording.

## Recommended 75-second script

### 0:00-0:07 - Problem

**Visual:** clean Today open, no notifications or Preview labels.

**Voice:** "You track your meals, workouts and recovery, but you still have to
decide what all that data means. Kryvio prepares one next action."

### 0:07-0:18 - Today

**Visual:** Today focus, reason, primary action and compact readiness.

**Voice:** "Today uses one shared Product Truth to show the priority, the
reason and the action. It does not turn the first screen into another metrics
dashboard."

### 0:18-0:34 - Training progression

**Visual:** tap Review changes; show evidence and before/after diff; confirm.

**Voice:** "Here, repeated comparable sessions support a small progression.
Kryvio shows the evidence and the exact change first. Nothing is applied until
I confirm it, and the action can be undone."

### 0:34-0:44 - Recovery trust

**Visual:** Recovery meter and Why Today; show missing HRV.

**Voice:** "Recovery explains meaning before the score. HRV is missing, so it
stays missing, and confidence is scoped to this recommendation rather than my
entire health state."

### 0:44-0:50 - Body context

**Visual:** open Body Composition/check-in summary; show the synthetic, normal
state without saving a new complaint.

**Voice:** "Body feedback is another input to the same decision, not a medical
diagnosis."

### 0:50-1:02 - Nutrition and Food Scan

**Visual:** protein gap, Food Scan review, edit grams; do not wait on a live
provider in the final take unless the rehearsed result is deterministic.

**Voice:** "Nutrition turns the remaining gap into an action. Food Scan finds
visible components, but I review portions and confirm before anything is
saved."

### 1:02-1:12 - Coach

**Visual:** ask "Why am I not progressing today?" and show the structured Coach
answer using the same decision and action.

**Voice:** "Coach explains the same recommendation and can prepare the same
bounded action. It is an explanation layer, not a second source of truth."

### 1:12-1:20 - Proof and close

**Visual:** brief code/test proof, then return to updated Today.

**Voice:** "Codex helped build and verify this across Next.js, Capacitor,
Supabase and Android, with 1,085 automated tests. [Insert one verified GPT-5.6
contribution here.] Kryvio removes the guesswork without removing user
control."

## Production map

| Time | Screen | User action | Transition | On-screen text | Fallback shot |
| --- | --- | --- | --- | --- | --- |
| 0:00-0:07 | Today opening | none | direct cut from hook | `You track everything. What now?` | clean Today still |
| 0:07-0:18 | Today | open Why, then back | short product crossfade | `One focus. One action.` | Evidence still |
| 0:18-0:34 | Training proposal | review and confirm once | native sheet open/close | `Preview. Confirm. Undo.` | stop at proposal |
| 0:34-0:44 | Recovery | open Why Today | root-tab transition, then sheet | `Missing data stays missing` | Recovery still |
| 0:44-0:50 | Body | open summary/disclosure | detail push | `Body context, not diagnosis` | Body still |
| 0:50-1:02 | Nutrition/Food Scan | open review and edit grams | root tab, then scanner result | `AI-assisted. User-reviewed.` | manual food search |
| 1:02-1:12 | Coach | direct-send the prepared question | root tab, structured reveal | `Same Product Truth` | canonical Evidence sheet |
| 1:12-1:20 | proof and Today | show test proof, return to Today | clean cut | `1085 tests. Web + Android.` | RC manifest still |

## 30-second fallback

- **0:00-0:05:** "Fitness apps give you data. Kryvio gives you one next action."
- **0:05-0:13:** Show Today focus, reason and readiness.
- **0:13-0:22:** Show progression evidence, before/after diff and confirmation.
- **0:22-0:27:** Show missing-HRV evidence and Food Scan review.
- **0:27-0:30:** "One Product Truth, reversible actions, and 1,085 tests across
  web and Android."

The 30-second version does not satisfy any separate requirement to explain a
verified GPT-5.6 contribution unless that evidence is included in voice or
caption.

## Recording rules

- Use the synthetic non-owner fixture in `KRYVIO_DEMO_DATASET.md`.
- Record at 1080p or higher with readable type and reviewed captions.
- Show one coherent decision loop, not a feature montage.
- Keep recording under three minutes even if the 75-second cut is expanded.
- Never show a personal account, notification, Health value, photo, email,
  token, Project Ref, browser profile or payment information.
- Do not call an unsigned APK a store release.
- Do not call Preview Production.
- Do not claim medical accuracy, injury prevention or automatic adaptation.
- Do not claim GPT-5.6 work until the exact contribution is verified.
- Mention that Kryvio existed before Build Week and identify the eligible
  extension in the final description or recording.

## Stable fallback plan

| Live step | Fallback if unstable | Claim boundary |
| --- | --- | --- |
| Morning Briefing | open compact Today state | do not claim a fresh briefing run |
| Progression apply | show prevalidated proposal and stop before apply | say "can prepare," not "applied" |
| Food Scan provider | use manual food search | do not show a recorded fake scan result |
| Health Connect | use honest missing-data state | do not seed wearable values on device |
| Coach provider | show canonical evidence sheet | do not present cached text as a live answer |
| Network | use cached Today marked stale | do not describe cached data as current |

## Exact golden path

1. Launch the exact recorded build into the synthetic `clean-start` account.
2. On Today, pause on the focus and tap `Why`.
3. Close Evidence and open the Training row.
4. Tap `Review changes`; show inputs, confidence and before/after values.
5. Confirm once; show the applied state and available undo without repeating
   the mutation.
6. Open Recovery; show the same decision/readiness and missing HRV evidence.
7. Open Body context; show the synthetic non-red-flag check-in summary.
8. Open Nutrition; show the specific remaining protein state.
9. Open Food Scan review, change one portion and stop before confirm if provider
   rehearsal is not stable.
10. Open Coach and direct-send `Why am I not progressing today?`.
11. Show the structured answer and action tied to the same recommendation.
12. Return to Today and show the resulting canonical state.

Auth, Preview server and provider availability are checked before the take. If
auth fails, use the already authenticated rehearsal capture; if Preview is
unreachable, use prerecorded clean footage. Never switch to a personal owner
account on camera.

## Audio and caption review

- Voice must be louder than optional licensed background audio.
- Captions must spell Kryvio, Product Truth, HRV and Capacitor correctly.
- Remove filler words and unverified superlatives.
- Final frame should contain the product name and literal value proposition,
  not a generic "AI-powered fitness" claim.
