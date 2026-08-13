# Kryvio Devpost Submission Draft

Status: historical draft superseded by `DEVPOST_SUBMISSION_FINAL.md`. Generated
Coach-answer claims in this file are not approved after the fresh grounding
mismatch.

Submission category: Apps for Your Life
Existing-project disclosure: required

This draft is intentionally factual. Replace the marked owner fields, verify
the final media, and rewrite in the founder's natural voice before submitting.

## Project name

Kryvio

## Tagline

Kryvio turns training, nutrition, recovery and body feedback into one clear,
adaptive next action.

## One-sentence pitch

You track everything. Kryvio tells you what to do next, explains the evidence,
and asks before changing the plan.

## Inspiration

Fitness products are good at collecting data, but the user is still left to
combine a food diary, workout log, body feedback and wearable dashboard into a
decision. Kryvio started from a simpler question: can a product reduce that
daily interpretation work without hiding uncertainty or taking control away
from the person using it?

## What it does

Kryvio connects nutrition, training, recovery, Health Connect summaries,
supplements and body check-ins into a shared Product Truth.

- Today presents one prioritized focus and one matching action.
- Recovery explains the meaning, evidence, freshness and missing signals.
- Training can prepare a bounded progression or recovery adjustment.
- Food Scan identifies visible meal components, exposes uncertainty and waits
  for review before saving.
- Coach explains the same canonical recommendation and can prepare a reversible
  action that requires explicit confirmation.
- Personal learning uses prior outcomes while keeping the decision versioned,
  account-bound and environment-bound.

Kryvio does not invent missing Health data, diagnose an injury, or silently
apply a permanent plan change.

## How it works

`data -> Product Truth -> deterministic intelligence -> explanation -> user confirmation -> outcome -> personal learning`

In practical terms, Kryvio first normalizes the available inputs and records
freshness and missing evidence. Deterministic rules rank one bounded decision.
The product then explains that exact decision, previews any state change and
waits for confirmation. The outcome can feed later personal learning without
rewriting the original evidence.

## How it was built

The responsive web product uses Next.js 15, React 19 and TypeScript. Android
uses the same product layer through Capacitor 8 and Vite, with native adapters
for Health Connect, camera, barcode scanning, notifications, secure storage,
deep links and billing.

Shared packages contain deterministic Product Truth, readiness,
recommendations, nutrition scaling, progression, entitlements, safety,
formatting and presentation contracts. Supabase provides Postgres, Auth,
Storage and row-level security. Authenticated Next.js route handlers perform
server-authoritative operations. Structured AI outputs are schema-validated;
state-changing actions remain bounded, confirm-first and reversible.

## How Codex was used

Codex was used for repository audits, implementation, refactoring, runtime
diagnosis, Android verification, test generation, security and privacy review,
migration review, release checks and documentation. The owner defined the
product direction, accepted or rejected changes, controlled Preview access,
set safety boundaries and retained final release authority.

## GPT-5.6 disclosure gate

`OWNER CONTENT REQUIRED`: add one exact, timestamped, material task that was
actually completed with GPT-5.6, including the resulting files or commit and
tests. Do not publish a generic statement such as "GPT-5.6 built the
intelligence engine." The current repository proves Codex-assisted work but
does not independently prove the exact GPT-5.6 model used for a material task.

## Challenges

- Keeping Today, Recovery and Coach on the same recommendation, readiness,
  confidence and evidence versions.
- Representing missing, stale or denied Health signals without fake zeros.
- Making AI-assisted meal capture reviewable instead of presenting estimates
  as nutrition truth.
- Preserving account and environment isolation across offline queues, retries,
  logout and process death.
- Making progression useful while requiring a preview, explicit confirmation
  and an exact undo path.
- Separating an existing product foundation from eligible Build Week work.

## Accomplishments

- One canonical daily decision across Today, Recovery and Coach.
- Server-authoritative, reversible Coach and progression actions.
- Meaning-first readiness with scoped confidence and explicit missing signals.
- Reviewable Food Scan with deterministic gram and nutrient scaling.
- Account-scoped offline durability and safe cached startup behavior.
- DE, EN and TR system copy with atomic runtime locale transitions.
- Fresh RC verification: 200/200 test files and 1085/1085 tests, TypeScript,
  ESLint, Production/Preview web, Production/QA mobile, Capacitor and Android
  Debug/Release builds all passed.
- Fresh Samsung smoke: all five root tabs, force-stop session persistence,
  cached offline Today, reconnect, locale switching and Android Back passed;
  crash/ANR/uncaught TypeError counts were 0/0/0.

These are closed-beta accomplishments. They are not a claim of store approval,
medical validity, completed legal review or public paid-launch readiness.

## Technical proof

- 200/200 test files and 1085/1085 tests in the fresh RC clone.
- Next Production/Preview, Mobile Production/QA, Capacitor Production/QA and
  Android Debug/Release builds passed.
- Android and responsive web share canonical product contracts.
- DE, EN and TR system copy; atomic locale transition contracts.
- Server-authoritative and reversible actions with account/environment scope.
- Account-bound offline durability and exactly-once replay coverage.
- Dependency audit reported zero known vulnerabilities.
- Controlled Samsung RC smoke reported zero crash, ANR or uncaught TypeError.

## What we learned

The most useful recommendation is not the one with the most metrics. It states
what matters, explains why, names what is missing and gives the user a
reversible next action. Language models are most useful as constrained
recognition and explanation layers; entitlement, quota, safety and state
changes require deterministic and testable server boundaries.

## What is next

- Record and publish the final public demo video with reviewed captions.
- Validate the dedicated synthetic judge fixture against the exact recorded
  build.
- Attach verified GPT-5.6 contribution evidence.
- Complete signed Android distribution and Google Play Internal Testing.
- Complete disposable-account deletion E2E, Data Safety, Health Apps and
  professional legal/operator review before a public paid launch.

## Built with

`next.js`, `react`, `typescript`, `capacitor`, `android`, `supabase`,
`postgresql`, `vercel`, `vercel-ai-sdk`, `ai-gateway`, `zod`,
`health-connect`, `open-food-facts`, `usda-fooddata-central`, `vitest`,
`eslint`, `vite`, `tailwind-css`

## Links

- Repository: <https://github.com/aksoyfurkan052-design/Kryvio>
- Public demo video: `OWNER CONTENT REQUIRED`
- Public app build: `VERIFY EXACT DEPLOYED COMMIT BEFORE INSERTING`

## Judge instructions

Use a dedicated, synthetic, non-owner Preview account supplied only through
Devpost's private testing field. The recommended path is Today -> Why ->
Recovery -> Training progression preview -> Nutrition/Food Scan -> Coach.
Health Connect and store purchases are not required for the core judge flow.
The `/demo` route is synthetic and non-persistent; it is orientation, not
backend or AI-provider evidence.

## Existing-project disclosure

Kryvio existed before OpenAI Build Week. Only meaningful extensions completed
during the official submission period should be evaluated. The final entry
must identify those extensions from dated commits or timestamped task evidence
and must not present the entire repository as Build Week output.

## Safety and limitations

Kryvio is a wellness and fitness product. It does not diagnose disease or
injury and does not replace medical, nutrition, therapeutic or other
professional advice. Food, Health and AI-assisted outputs can be incomplete or
incorrect and require user review. Public billing remains disabled, the RC
release APK is unsigned, and external legal/store gates remain open.

## Publication checklist

- [ ] Founder rewrote the final copy in their own voice.
- [ ] Exact Build Week contribution boundary is verified.
- [ ] Exact GPT-5.6 task, files/commit and tests are verified.
- [ ] Final video is public on YouTube, has audio and is under three minutes.
- [ ] Final screenshots contain no Preview label, notification, private account
      or real Health/body/meal data.
- [ ] Judge account is synthetic, non-owner and prevalidated.
- [ ] Final URLs work while signed out.
- [ ] Entrant/guardian and official-rule eligibility are owner-reviewed.
