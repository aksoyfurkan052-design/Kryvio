# Kryvio Coach Grounding Contract

Status date: 2026-08-13

## Purpose

Generated Coach text is explanatory output. It is not a source of Product
Truth, an entitlement decision, a plan mutation, or proof that an action
occurred. The server remains authoritative for context, safety, actions and
persistence.

## Canonical request reference

Web and Android send a minimal `coachContextRef` built from the same Daily
Product Truth view model used by Today. It contains semantic values only:

- day key;
- decision ID and version;
- decision and readiness confidence bands;
- readiness score or range without deriving a midpoint;
- missing-evidence keys;
- explicit training state: none, planned, active or completed;
- current nutrition remainder;
- whether a plan adjustment is prepared.

The client reference is not trusted as data. It is a freshness and parity
contract.

## Server authority

For every request the server:

1. authenticates and scopes the account and environment;
2. loads canonical Product Truth using one request clock;
3. compares the client reference with the canonical snapshot;
4. rejects stale context with `coach_context_stale`;
5. calls the provider with only the question, intent and canonical context;
6. reloads Product Truth after generation;
7. rejects a changed Product Truth version with `coach_context_changed`.

No network refetch is needed merely to change presentation locale.

## Structured provider response

The provider response is strict and bounded to:

- answer;
- decision ID and version;
- used input keys;
- missing-evidence keys;
- approved knowledge source IDs;
- low, medium or high confidence;
- an allowlisted proposed action ID or null;
- confirmation-required state;
- safety boundary.

Unknown fields and malformed output are rejected. Provider text never carries
a route or persistence payload.

## Deterministic semantic verifier

The server checks explicit high-risk claim classes:

- completed-workout claims when completion is false;
- active-session claims when no session is active;
- HRV or sleep values and trends when those signals are missing;
- readiness values outside the canonical score or range;
- exercise, load or repetition claims absent from evidence;
- unknown recommendation, action, knowledge or scope identifiers;
- plan or target mutation claims without a canonical action;
- unsupported medical conclusions;
- confidence, evidence or decision mismatches.

The verifier does not attempt general natural-language truth detection.

## Failure behavior

An invalid first answer is discarded. Kryvio performs at most one bounded
regeneration with violation feedback. If the second answer is invalid, the
provider is unavailable, or the call times out, the server returns a concise
deterministic fallback made only from canonical fields. The invalid provider
text is never returned or logged.

## Action boundary

Generated text cannot authorize persistence. Allowed UI actions are mapped by
the server, require confirmation and receive server-owned routes and payloads.
The productive calorie-target proposal remains a separate versioned,
idempotent, auditable and reversible server contract.

## Privacy and logging

- No raw Product Truth, question or provider answer is logged by this path.
- No token, prompt, account ID or environment identifier is exposed in public
  evidence.
- Stored proposals remain account- and environment-bound under existing RLS.
- Synthetic Preview proposals created during verification are removed without
  deleting accounts.

## Public-media boundary

The implementation and automated grounding tests pass. The bounded live
provider publication matrix did not pass all five question-specific checks,
partly because the provider rate-limited the final two requests. Therefore no
generated Coach answer is approved for public media. Coach Home may be shown
because its decision and readiness come directly from the canonical view
model.
