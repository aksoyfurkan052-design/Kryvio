# Kryvio Release Blockers

## Closed P0 - controlled by code

1. **Confidence trust:** AI and adaptive outputs now render Low, Medium or High;
   absolute `100% confidence` is not exposed.
2. **Readiness consistency:** Today, Recovery, Analytics and Coach use the same
   server recovery range and shared readiness presenter.
3. **Recommendation coherence:** category, title, reason, evidence and action are
   normalized together, with invariant tests and intent-bound Coach actions.

## P1 - controlled by code

- Full meal-save/live-replan E2E still needs an isolated QA account; the owner account was not deliberately mutated during the controlled scan test.
- Direct DE/EN/TR branches and untranslated option values remain.
- Offline replay, account switch, TalkBack and large-font QA remain incomplete.
- Health denied/revoked/partial permissions need controlled device-state QA.
- Weekly review depth and supplement notification lifecycle need authenticated E2E evidence.

## External P0 release blockers

- Final operator details and professional review of Impressum, privacy and terms.
- Google Play products/base plans, service account, RTDN and licensed testers.
- Store-sandbox purchase, acknowledgement, restore, cancellation and grace QA.
- Public App Store/Play review and real production reliability evidence.

## Launch recommendation

- Five-owner-test Closed Beta: technically supported with the current controls.
- Public free beta: not recommended.
- Pro paid launch: not recommended.
- Ultra paid launch: not recommended.
