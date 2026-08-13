# Kryvio RC1 Release Gap Matrix

Status date: 2026-08-13

Frozen RC1 source: `1a50362409b01fbe6bffe9e455588ea2555608c3`.
Grounded Coach source implementation:
`3bbbe7f700f5fb92acdacd416b711493d1068392`.

## Current verdicts

- Source and clean-chain: **PASS**
- Devpost: **PARTIAL**
- Closed Beta: **PARTIAL**
- Public Paid Launch: **NOT READY**

## Current gap matrix

| Priority | Gate | Current evidence | Missing action | Status |
| --- | --- | --- | --- | --- |
| P0 | Source/build | 1,124/1,124 tests across 202 files; all web/mobile/Capacitor/Android builds pass | none for committed source | PASS |
| P0 | Coach grounding | Canonical context, strict schema, semantic verifier, bounded regeneration and fallback | none for runtime safety boundary | PASS |
| P0 | Generated-answer media | Five-question live matrix approved 2/5 question-specific runs; final two were rate-limited | omit answer or later reverify under a new authorized workblock | OMITTED |
| P0 | Devpost screenshots | 5 approve, 2 replace, 1 remove | owner approval; optional replacement captures | PARTIAL |
| P0 | Meal-media rights | Git history and metadata do not prove rights | owner source/license or owned replacement | BLOCKED FOR FOOD MEDIA |
| P0 | Review videos | Safe 80.03 s and 30.03 s silent H.264 drafts decode; zero black segments | owner narration, final export and review | BLOCKED |
| P0 | GPT-5.6 evidence | Codex work supported; exact model/session proof absent | qualifying evidence and `/feedback` ID | BLOCKED |
| P0 | Devpost timing | Public submission and older video confirmed; official lock forbids changes | written administrator permission | BLOCKED |
| P1 | Android signing | Release/debug builds pass; release artifact unsigned | owner key, signed AAB and artifact verification | BLOCKED |
| P1 | Play Internal Testing | Billing contracts exist; public purchases disabled | end-to-end store matrix | BLOCKED |
| P1 | Account deletion | Protected route and cleanup contract exist | owner-authorized disposable-account E2E | BLOCKED |
| P1 | Data Safety/Health | Optional read-only posture documented | final AAB audit and declarations | BLOCKED |
| P1 | Legal/operator | Draft pack and release guard exist | operator completion and professional review | BLOCKED |
| P1 | Closed-beta operations | Technical core and stop conditions exist | signed hosted artifact, support and rollback ownership | BLOCKED |

## Current evidence

| Evidence | Result |
| --- | --- |
| Focused Coach tests | 71/71 across 5 files |
| Full suite | 1,124/1,124 across 202 files |
| TypeScript / ESLint | PASS / PASS |
| Dependency audit | 0 known vulnerabilities at audit time |
| Next Production / Preview | PASS / PASS |
| Production / Preview graph | PASS / PASS |
| Mobile Production / QA | PASS / PASS |
| Capacitor Production / QA | PASS / PASS |
| Android Release / Debug | PASS / PASS |
| Clean fresh clone | PASS |
| Source push | Normal fast-forward; post-push 0/0 |
| Production mutation/deployment | NONE |

## Media package

- Five public screenshot candidates use only product UI.
- Food Scan media is removed because the meal-image license is unknown.
- Coach Home is approved for owner review; generated answer is omitted.
- Safe silent owner-review videos and external English SRT files exist outside
  Git.
- Thumbnail technical/claim review passes; owner approval remains open.
- Existing public Devpost video remains unchanged.

## Historical RC1 evidence

The original 1,085-test RC1 manifest and APK hashes remain valid historical
snapshots. They do not override the grounded 1,124-test source-chain result.

## Exact next sequence

1. Owner obtains post-deadline administrator permission.
2. Owner provides exact GPT-5.6 and `/feedback` evidence or requests removal of
   the existing unsupported tag.
3. Owner records and approves narration.
4. Final videos are mixed, exported and reviewed end to end.
5. Only within written permission, update YouTube/Devpost and verify access.
6. Separately close signing, store, account deletion, legal and operational
   gates before any public paid launch.
