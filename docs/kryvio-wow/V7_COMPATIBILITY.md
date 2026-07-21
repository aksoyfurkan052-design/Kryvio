# Kryvio - V7 Compatibility Contract

Stand: 2026-07-20

## Canonical contract

`BootstrapPayloadV8.truth` is the canonical product truth for current Web and
Android clients. It owns the current user, locale, day context, capabilities,
entitlement, nutrition state, check-in, active workout, readiness,
recommendation, plan adjustments, signal diagnostics, connection state and
notification state.

V7 fields remain in the additive V8 response only as a read-only compatibility
surface for already installed clients. New product behavior must not be built
from the V7 fallback when `truth` is present.

## Compatibility rules

1. The server continues returning the existing V7 fields while V8 is rolled
   through Android Internal Testing.
2. Current clients read `truth` first. They may construct a local compatibility
   snapshot only when the response genuinely has no V8 `truth` field.
3. A V7 fallback may render existing read-only state. It must not create a new
   recommendation, infer a new entitlement, rewrite a day key or perform a
   mutation with client-derived health or nutrition totals.
4. All writes continue through authenticated, validated and idempotent APIs.
   Bootstrap compatibility never authorizes a write.
5. Compatibility telemetry is privacy-safe. It may record the payload version
   and app build only; it must not contain health values, meals, coach text,
   account identifiers or images.
6. A V7 fallback is operational compatibility, not release evidence. Every
   release gate is evaluated against canonical V8 behavior.

## Sunset gate

V7 fields can be removed only after all of the following are true:

- two consecutive Android Internal Testing builds have used V8 without a V7
  fallback regression;
- at least 14 consecutive days show no active V7 client in privacy-safe version
  telemetry;
- the physical two-account P0 test has passed on the Samsung test device;
- Web and Android golden paths use the same V8 day context and recommendation;
- the removal is announced as an API compatibility change and covered by a
  full test/build gate.

Until then, V7 stays additive and frozen. It receives security and correctness
fixes required for compatibility, but no new recommendation behavior.
