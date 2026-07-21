# Kryvio V47 Implementation Plan

## Phase 0 - Audit

- Capture baseline commands and architecture.
- Create feature inventory and release blockers.

## Phase 1 - Domain Foundation

- Add V47 intelligence and billing contracts.
- Expand capabilities and centralize quotas.
- Implement deterministic recommendation ranking and invalidation.
- Add tests before server integration.

## Phase 2 - Persistence and APIs

- Add account-isolated intelligence tables and service-only billing events.
- Add refresh, resolution and weekly-report APIs.
- Add billing catalog, Google verification, restore and RTDN endpoints.

## Phase 3 - Product Shell

- Migrate hardcoded shell copy to shared dictionaries.
- Introduce shared scaffold/state components.
- Preserve five-tab root navigation and context-aware Quick Add.

## Phase 4 - Product Areas

- Today and Recovery consume ranked evidence.
- Nutrition removes duplicate macro sections.
- Scanner, training and coach keep confirmation boundaries.
- Account presents provider-backed catalog and real purchase states.

## Phase 5 - Native Billing and QA

- Add a narrow Capacitor Play Billing plugin.
- Verify build and lifecycle without Play credentials.
- Install debug APK and test non-purchase flows on Samsung.
- Test purchases only through Play Internal Testing.

## Release Order

Migration -> Vercel Preview -> physical Samsung -> Internal Testing -> log audit -> production code promotion. Production checkout remains disabled.
