# Kryvio Devpost Submission Final Draft

Status: content-complete draft; not submitted. Eight screenshot candidates,
one thumbnail and silent review videos exist outside Git. Final publication is
blocked by the closed submission window, missing owner narration/public video,
the Coach grounding mismatch and unverified GPT-5.6 evidence.

## Project Name

Kryvio

## Tagline

Kryvio removes the guesswork from getting in shape.

## One-line Hook

You track everything. Kryvio tells you what to do next.

## Inspiration

Most fitness products are good at collecting one kind of data. Calorie
trackers record food, training apps record sets, and wearables report recovery.
The user still has to interpret everything and decide what matters today.

Kryvio began with a different question: what if the product did the daily
organization first, then showed one explainable action while leaving the final
decision with the user?

## Problem

Training, nutrition, recovery, body feedback and health signals often live in
separate dashboards. Their numbers can be individually correct but still leave
the user uncertain. Missing or stale data makes that decision harder, while
generic AI advice can contradict the actual plan.

## What Kryvio Does

Kryvio connects those domains into a shared Product Truth. Today presents one
current focus, the reason behind it and a direct next action. Recovery explains
what the available signals mean and keeps missing evidence visible. Nutrition
updates the daily gap after a confirmed meal. Training can prepare a bounded
progression from comparable outcomes. Coach starts from the same canonical
decision and readiness; generated explanations remain review-only and are not
approved for this submission until the fresh grounding mismatch is fixed.

The result is a simple loop: capture data, understand the current state,
preview a decision, confirm an action and learn from the outcome.

## How It Works

1. Account-bound data is loaded into one canonical daily snapshot.
2. Deterministic rules calculate nutrition totals, readiness ranges, freshness,
   safety states and eligible plan changes.
3. Recommendations are ranked and tied to versioned evidence.
4. Kryvio presents one action with recommendation-scoped confidence.
5. Any persistent plan change is shown as a before/after diff and requires
   confirmation.
6. Idempotency, audit records and undo protect the action path.

## What Makes It Different

Calorie trackers tell you what you ate. Training loggers record what you
lifted. Recovery products show signals. Generic coaches answer questions.
Kryvio connects these areas into one explicit next action and keeps the reason,
missing data and user control attached to that action.

The core value is not more charts or more AI messages. It is less daily
interpretation work.

## How We Built It

Kryvio uses a shared TypeScript domain layer across responsive web and Android.
Next.js route handlers provide the server boundary, Supabase provides account-
scoped persistence and RLS, and Capacitor bridges the Android runtime. The UI
consumes canonical Product Truth and presentation view models rather than
recalculating recommendations on each screen.

Codex supported repository analysis, implementation review, test execution,
security/privacy checks and documentation. Product direction, safety
boundaries, acceptance decisions and public claims remained human-controlled.
Exact GPT-5.6 model evidence is not included in this draft and must be resolved
before submission under the official rules.

## Technical Architecture

- Next.js 15, React 19 and TypeScript for web and API routes.
- Capacitor 8 and Vite for the Android application shell.
- Shared `packages/core` Product Truth, readiness, intelligence, entitlement,
  safety and formatting contracts.
- Shared product UI for Today, Recovery, evidence, nutrition and system states.
- Supabase Postgres, Auth, Storage and RLS for account-scoped persistence.
- AI Gateway/provider calls with structured validation for reviewable Food
  Scan and Coach responses. Fresh public media includes only the canonical
  Coach home because the generated-answer grounding gate is open.
- Optional Android Health Connect reads with per-signal permission, availability
  and freshness reporting.

## Challenges

- Keeping Today, Recovery and Coach on the same recommendation and evidence
  version.
- Showing uncertainty without inventing precision when HRV or other signals
  are missing.
- Making offline writes durable without leaking a queue across accounts or
  environments.
- Turning training history into a bounded, reversible proposal rather than an
  automatic plan mutation.
- Preserving a calm mobile experience while the underlying system spans many
  domains.

## Accomplishments

- A connected daily-decision loop across nutrition, training, recovery and body
  context.
- Server-authoritative, confirmable and reversible training progression.
- Reviewable Food Scan in isolated Preview and a canonical Coach home that
  shares Today decision/readiness context.
- Account/environment isolation and exactly-once replay coverage.
- English, German and Turkish system copy.
- 1,085 automated tests across 200 test files at the frozen RC1 baseline.
- Passing Next, mobile, Capacitor and Android builds, plus a Samsung smoke test
  of the documented core runtime matrix.

## What We Learned

Trust improves when confidence is scoped to the current recommendation, not to
the user's entire health state. Missing data should remain missing. A useful
adaptive system also needs a diff, confirmation, idempotency, auditability and
undo; a recommendation alone is not enough.

## What's Next

- Finalize signed Android distribution and Google Play Internal Testing.
- Complete the account-deletion, Data Safety, legal/operator and support gates.
- Expand controlled beta evaluation with synthetic and disposable QA accounts.
- Measure whether the one-action model reduces decision effort and improves
  adherence before making outcome claims.

## Built With

Next.js, React, TypeScript, Capacitor, Vite, Supabase, PostgreSQL, Vercel AI SDK,
AI Gateway, Zod, Vitest, ESLint, Android Health Connect and Codex-assisted
development/evaluation.

## Privacy / Health Boundary

Kryvio is a wellness and fitness product, not a medical service. It does not
diagnose disease or injury, guarantee safe training or replace professional
advice. AI-recognized foods and estimated portions require user review. Health
permissions are optional, missing data is not replaced with zero and permanent
plan changes require confirmation.

## Demo Link

`[OWNER: insert verified public YouTube URL]`

## Repository Link

[Kryvio repository](https://github.com/aksoyfurkan052-design/Kryvio)

If the repository remains private, the owner must grant the official reviewer
accounts listed in the rules access before judging.

## Screenshot Captions

1. **One clear decision:** Today turns the current Product Truth into one focus
   and one action.
2. **Bounded progression:** Current and proposed loads are separated from the
   apply action.
3. **Preview before change:** The exact before/after diff is visible before
   confirmation.
4. **Missing data stays missing:** Recovery explains the 66-82 range and keeps
   missing HRV visible.
5. **AI-assisted, user-reviewed:** The provider result remains in review and no
   meal is saved before confirmation.
6. **One shared context:** Coach starts from the same current decision and
   readiness as Today. No generated-answer claim is included.
7. **Estimate provenance:** Body composition distinguishes a manual estimate
   from a measured value.
8. **Outcome closes the loop:** Confirmed workout outcomes feed the next
   reversible progression decision.

## Tagline Alternatives

- Your data. One clear next action.
- You track everything. Kryvio tells you what to do next.
- Train, eat and recover with one adaptive decision system.
- Less daily guesswork. More deliberate action.
- Kryvio removes the guesswork from getting in shape. **Recommended.**
