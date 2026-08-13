# Kryvio Synthetic Demo Dataset

Status: created and verified in isolated Preview. The canonical current record
is [KRYVIO_DEMO_DATASET_FINAL.md](./KRYVIO_DEMO_DATASET_FINAL.md).

## Safety contract

- Synthetic non-owner account only; no real user, private Health record,
  payment method or owner identity.
- Credentials, account IDs and complete project references remain outside Git.
- Fixture and tooling are account-bound and environment-bound.
- Preview target guard must pass and Production must be distinct.
- No administrator, service-role or billing credential is exposed to judges.
- Locale changes do not mutate stored user/provider content.
- Production builds cannot activate the fixture or a Test Clock.

## Verified identity and state

| Field | Current synthetic state |
| --- | --- |
| Display name | Alex |
| Locale | English |
| Time zone | Europe/Vienna |
| Goal context | strength-oriented maintenance context |
| Training | active Upper/Lower plan, four sessions/week |
| Recovery | personalized 66-82 range; HRV intentionally missing |
| Body composition | manual estimate, low confidence, estimate visible |
| Nutrition | current meals logged; 5.5 g protein remains at verification |
| Fixture ID | `kryvio-devpost-en-v1` |

## Progression evidence

Three comparable sessions at 55 kg produced `10/10/9`, `11/10/10` and
`12/12/12`. The canonical engine prepared a medium-confidence proposal from
55 kg to 57.5 kg with an 8-10 rep target. Confirmation is required. Apply,
reload, replay, outcome, undo and undo replay passed exactly-once checks. The
recording state remains confirmation-ready rather than pre-applied.

## Provider paths

- Food Scan: real Preview provider path passed again with the repository
  synthetic meal scene; the fresh review remained unsaved. Publication license
  still needs owner verification.
- Coach: the earlier matching response is historical. Fresh provider answers
  contradicted canonical workout/HRV state, so generated-answer publication is
  blocked; only canonical Coach home is approved as a candidate.
- No fake provider output may be substituted.

## Rehearsal result

The canonical read path passed 5/5 runs with one stable Today recommendation,
the same progression proposal, the same recovery range, visible body-estimate
provenance and logged nutrition. No broken navigation or stale canonical-state
mismatch was observed.

## Capture boundary

Public media may show only the synthetic values documented in the final
dataset. It must not show credentials, email, IDs, full project references,
local paths, browser profiles, tokens, logs, private notifications or real
Health Connect data.
