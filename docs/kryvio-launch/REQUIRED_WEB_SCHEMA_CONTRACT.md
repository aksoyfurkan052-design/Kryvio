# Required Web Schema Contract

This contract is the minimum current database end state required by the reviewed Web source candidate. It does not authorize a remote migration.

## Required totals

| Object | Required current count |
| --- | ---: |
| Public tables | 73 |
| Columns | 1,058 |
| Constraints | 491 |
| Indexes | 224 |
| Functions | 38 |
| RLS policies | 104 |
| Grants | 1,090 |
| Triggers | 16 |
| Extensions | 5 |
| Storage buckets | 2 |

## Runtime domains

- Account/profile/settings/membership/devices remain account scoped.
- Legal acceptance and privacy export dependencies are first-class account data.
- Usage accounting is account-, environment-, request-, and local-day-key scoped.
- Workout sessions enforce durable IDs and at most one live session per account.
- Coach actions are reversible, versioned, idempotent, and account scoped.
- Community relationships, onboarding drafts, personal plans, body composition, adaptive training, training adaptation events, Intelligence V1, and user knowledge require their Preview-proven schema objects.
- Stripe event processing is service only, idempotent, environment scoped, and ordered by provider event time.

## Required missing tables

`body_composition_measurements`, `community_blocks`, `community_friendships`, `community_profiles`, `community_relationship_operations`, `exercise_response_profiles`, `intelligence_audit_events`, `intelligence_decisions`, `intelligence_memory_entries`, `intelligence_model_registry`, `intelligence_outcomes`, `intelligence_policy_registry`, `intelligence_snapshots`, `kryvio_knowledge_entries`, `legal_document_acceptances`, `onboarding_draft_operations`, `onboarding_drafts`, `personal_plans`, `training_adaptation_events`, `training_plan_versions`, `training_profiles`, and `training_setup_receipts`.

## Compatibility requirements

- Existing Production profile and friendship compatibility columns remain.
- Existing Production data is backfilled only where a new non-null contract requires an environment or denial classification.
- Existing provider identities and subscription rows are never reassigned between accounts.
- No Production user, meal, health, workout, coach, billing, image, token, or setting row is copied to Preview or documentation.
