# Kryvio Before and During Build Week

## Evidence Standard

The official Submission Period is **2026-07-13 09:00 PT through 2026-07-21 17:00 PT**. The rules require pre-existing projects to distinguish prior work from meaningful extensions and provide timestamped Codex sessions, dated commit history, or equivalent evidence.

This local checkout has no usable Git history. The sections below therefore separate:

- facts visible in the current working copy;
- candidate Build Week work that still requires commit/session verification;
- work performed in the present Codex preparation task but not yet committed.

File names, migration prefixes, documentation dates, and file modification times are supporting clues only. They are **not commit evidence**.

## Before Build Week

The working copy contains artifacts that clearly describe a project predating July 13, including V16-V40 design/repair documents and migrations dated July 1-12. Without Git history, the exact prior state cannot be reconstructed, but the following foundations should be treated as pre-existing unless a restored history proves otherwise:

| Area | Working-copy evidence | Attribution status |
| --- | --- | --- |
| Next.js/React application shell | Legacy V16-V40 documents, existing pages/components | Pre-existing candidate; commit proof required |
| Supabase auth and schema foundation | `supabase/schema.sql`, migrations dated July 1-12 | Pre-existing candidate; commit proof required |
| Nutrition, barcode, and early AI scan | V18-V40 documents and migrations | Pre-existing candidate; commit proof required |
| Training and workout foundation | V20-V40 code/docs | Pre-existing candidate; commit proof required |
| Initial recovery/readiness | V21-V40 code/docs and migrations | Pre-existing candidate; commit proof required |
| Capacitor Android shell | mobile project and earlier device artifacts | Pre-existing candidate; commit proof required |
| Closed beta, feedback, supplements, onboarding | migrations through V40 | Pre-existing candidate; commit proof required |

These items must not be presented as Build Week inventions without dated evidence.

## Candidate Work During the Submission Period

The current tree contains the following meaningful extensions with filenames or internal documents dated within the official period. They remain **candidates** until matched to commits or timestamped Codex sessions.

| Candidate extension | Earlier state described in local docs | Current state | User impact | Primary evidence to verify |
| --- | --- | --- | --- | --- |
| Recovery safety and Body Check-in | Basic recovery/check-in existed | Structured safety rules and body-region handling | Conservative training guidance without diagnosis | `20260714190002_recovery_safety_checkin.sql`, core safety tests, commit/session |
| Data-first intelligence | Separate dashboard data | Analytics API, legal gate state, trends, product-truth inputs | More explainable daily context | `20260715185547_v45_data_first_intelligence.sql`, commit/session |
| English-first locale contract | Device/browser could force German | selected -> profile -> storage -> English | Stable EN/DE/TR behavior | `20260716205819_v45_english_locale_default.sql`, locale tests, commit/session |
| Removal of legacy health fixtures | Risk of fixture-like values | Production path avoids legacy fixture data | Missing signals remain honest | `20260717173500_v46_remove_legacy_health_fixtures.sql`, commit/session |
| Adaptive Performance OS contracts | Coarser capabilities/intelligence | baselines, recommendations, adjustments, weekly reviews, billing metadata | One explainable daily decision | `20260717220000_v47_adaptive_performance_os.sql`, shared core tests, commit/session |
| Service grants hardening | Broader server/data grants | tighter service-only writes and indexes | Better account/data isolation | July 18 migrations, RLS tests, commit/session |
| Intelligence activity | No trusted prepared-work stream | source-backed recommendation/adjustment activity | Honest "Prepared by Kryvio" UI | `20260718134500_v48_intelligence_activity_source.sql`, tests, commit/session |
| Product-truth and Today/Recovery pass | Repeated screen calculations and card-heavy hierarchy | `BootstrapPayloadV8.truth`, shared view models, Morning Briefing, Evidence, Readiness meter | Less interpretation work for the user | `docs/kryvio-wow`, shared core/product-ui files, commit/session |
| Legal/privacy/protection pass | Partial legal/account controls | versioned acceptance, export V2, reauth delete, analytics allowlist | Stronger consent and account controls | `20260721120000_legal_privacy_protection.sql`, 397-test local baseline, commit/session |

### Required fields after history recovery

For each verified row, add:

- commit hash and ISO timestamp;
- exact before state from the parent commit;
- files changed;
- Codex `/feedback` session evidence;
- exact GPT-5.6 task, if any;
- command/test evidence produced after the change;
- status: complete, partial, or blocked.

## Work Performed in This Submission-Preparation Task

The following changes were made locally on July 21, 2026 using Codex:

- audited repository structure, stack, routes, migrations, scripts, local artifacts, and release documentation;
- verified the local Git metadata failure without reconstructing history;
- performed a value-redacted environment and secret scan;
- hardened inner and outer ignore rules;
- expanded `.env.example` without credentials;
- rewrote the root README with truthful setup, architecture, limitations, and disclosure;
- created the Build Week evidence, judge, video, Devpost, test, and checklist documents.

These changes are uncommitted in this working copy. The owner must review them and decide whether to commit.

## Codex Contribution

Verifiable in this current task:

- repository and rules analysis;
- secret-safe file and environment review;
- documentation generation and consistency checks;
- execution and recording of local validation commands;
- identification of missing provenance and submission evidence.

Earlier Codex contributions are described throughout `docs/kryvio-wow`, but their session IDs and timestamps must be verified before being used as competition evidence.

## GPT-5.6 Contribution

No trustworthy model identifier for earlier work is present in the repository or locally available task metadata. A GPT-5.6 contribution must be verified from the primary Codex session or another accepted timestamped record before submission. Until then, public text must not claim a specific GPT-5.6-built feature.

## Human Control

The developer supplied product direction, prioritized the Recovery/Today experience, set safety and privacy boundaries, accepted or rejected proposed work, provided device access for earlier QA, and remains responsible for final claims, testing credentials, repository access, and submission.

## Status

The current code suggests meaningful work during the period, but the eligibility boundary is not yet submission-grade because commit and model evidence are missing.

