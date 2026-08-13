# Kryvio Devpost Submission Final Correction Draft

Status date: 2026-08-13

Status: prepared locally; not applied to Devpost. The public project is present
in the OpenAI Build Week gallery at `https://devpost.com/software/kryvio` and
already embeds an older public YouTube video. The official submission window
is closed and the organizer states that submission materials and repository
links must not be changed without permission. This draft requires explicit
administrator approval before use.

## Project Name

Kryvio

## Tagline

Kryvio removes the guesswork from getting in shape.

## One-line Hook

You track everything. Kryvio tells you what to do next.

## Inspiration

Most fitness products collect one kind of data. Calorie trackers record food,
training apps record sets, and wearables report recovery. The user still has
to interpret everything and decide what matters today.

Kryvio began with a different question: what if the product organized the day
first, then showed one explainable action while leaving the final decision
with the user?

## What Kryvio Does

Kryvio connects nutrition, training, recovery and body context through a
shared Product Truth. Today presents one current focus, the reason behind it
and a direct next action. Recovery explains what available signals mean and
keeps missing evidence visible. Training can prepare a bounded progression
from comparable outcomes, show the exact diff, wait for confirmation and
support undo.

Coach starts from the same current decision and readiness. Generated text is
strictly structured, checked against canonical state and replaced by a
deterministic fallback when verification fails. The proposed public media uses
Coach Home only because the bounded live provider publication matrix did not
approve all five questions.

The loop is: capture, understand, preview, confirm, act and learn.

## How It Works

1. Account-bound data is loaded into one canonical daily snapshot.
2. Deterministic rules calculate nutrition totals, readiness ranges,
   freshness, safety states and eligible plan changes.
3. Recommendations are ranked and tied to versioned evidence.
4. Kryvio presents one action with recommendation-scoped confidence.
5. Persistent changes are shown as a before/after diff and require
   confirmation.
6. Idempotency, audit records and undo protect the action path.
7. Provider-generated Coach text is verified after generation and cannot
   authorize persistence.

## What Makes It Different

Tracking products report what happened. Kryvio is designed as the decision and
control layer across those domains: one current action, evidence that explains
it, visible uncertainty and explicit user control.

The value is not more charts or more AI messages. It is less daily
interpretation work.

## How We Built It

Kryvio uses a shared TypeScript domain layer across responsive web and Android.
Next.js route handlers provide the server boundary, Supabase provides
account-scoped persistence and RLS, and Capacitor bridges the Android runtime.
Presentation components consume canonical Product Truth view models instead
of recalculating recommendations independently.

Codex supported repository analysis, implementation, testing, security and
privacy review, clean-chain verification and documentation. Product direction,
safety boundaries, acceptance decisions and public claims remained
human-controlled. Exact GPT-5.6 development evidence has not been verified and
must not be claimed from the available records.

## Technical Architecture

- Next.js 15, React 19 and TypeScript for web and API routes.
- Capacitor 8 and Vite for the Android application shell.
- Shared Product Truth, readiness, intelligence, entitlement, safety and
  formatting contracts.
- Shared product UI for Today, Recovery, Coach, nutrition and system states.
- Supabase Postgres, Auth, Storage and RLS for account-scoped persistence.
- Strict AI Gateway/provider schemas plus a deterministic Coach grounding
  verifier and fallback.
- Optional Android Health Connect reads with per-signal permission,
  availability and freshness reporting.

## Accomplishments

- A connected daily-decision loop across nutrition, training, recovery and
  body context.
- Server-authoritative, confirmable and reversible training progression.
- Canonical Today, Recovery and Coach presentation with stale-context rejection.
- Account/environment isolation and exactly-once replay coverage.
- English, German and Turkish system copy.
- Over 1,100 automated tests on the grounded source chain.
- Passing Next, mobile, Capacitor and Android builds plus the documented
  Samsung smoke matrix.

## Challenges and Learnings

Trust improves when confidence is scoped to the current recommendation, not
the user's entire health state. Missing data should remain missing. A useful
adaptive system needs a diff, confirmation, idempotency, auditability and undo.
Generated language also needs a deterministic semantic boundary; a prompt by
itself is not sufficient.

## What's Next

- Finalize signed Android distribution and Google Play Internal Testing.
- Complete account-deletion, Data Safety, legal/operator and support gates.
- Evaluate the one-action model with a controlled closed beta before making
  outcome claims.
- Replace or omit every public asset whose ownership is not documented.

## Built With

Next.js, React, TypeScript, Capacitor, Vite, Supabase, PostgreSQL, Vercel AI SDK,
AI Gateway, Zod, Vitest, ESLint, Android Health Connect and Codex-assisted
development/evaluation.

Do not include `GPT-5.6` unless the exact qualifying evidence and session ID are
verified and the administrator authorizes the correction.

## Qualified Food Scan wording

If Food Scan is described without public meal media, use only:

> In Preview, Food Scan identified visible components for user review before
> saving.

Provider availability and user confirmation remain explicit boundaries.

## Privacy / Health Boundary

Kryvio is a wellness and fitness product, not a medical service. It does not
diagnose disease or injury, guarantee safe training or replace professional
advice. Estimated values remain labeled, missing signals are not replaced with
zero and persistent plan changes require confirmation.

## Links

- Public project: `https://devpost.com/software/kryvio`
- Existing embedded video: `https://www.youtube.com/watch?v=K1QNSeE-Nnk`
- Replacement RC1 video: `[OWNER: insert only after approval and upload]`
- Repository: `https://github.com/aksoyfurkan052-design/Kryvio`

The existing video is not the new grounded RC1 export. No replacement is
authorized while the deadline lock remains.

## Approved Screenshot Captions

1. **One clear decision:** Today turns Product Truth into one focus and one
   action.
2. **Preview before change:** The exact training diff is visible before
   confirmation.
3. **Current training plan:** Synthetic plan structure and next session are
   visible without private data.
4. **Missing data stays missing:** Recovery keeps unavailable HRV visible.
5. **One shared context:** Coach Home starts from Today's decision and
   readiness; no generated-answer claim is shown.
6. **Estimate provenance:** Optional body context is labeled as an estimate.
7. **Training history:** Complete synthetic session values support the
   progression story without empty placeholders.

Food Scan media is omitted because the meal-image license is unknown. The two
technically weak training screenshots were replaced with current synthetic
captures; the superseded files are not publication candidates.

## Administrator permission

The exact request and per-field permission matrix are prepared in
`KRYVIO_DEVPOST_ADMIN_PERMISSION_REQUEST.md` and
`KRYVIO_DEVPOST_POST_DEADLINE_PERMISSION_MATRIX.md`. They have not been sent.
No Devpost edit is authorized without a written, item-specific reply.
