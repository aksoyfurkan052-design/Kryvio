# Kryvio Migration Reconciliation Matrix

Stand: 2026-07-27

Status: **APPLIED TO PREVIEW - CLEAN FOUR-ENTRY HISTORY VERIFIED**

## Classification rules

- `Identical` requires equal SQL effect, including functions, policies, grants,
  triggers, constraints, and indexes. Equal names or timestamps alone are not
  sufficient.
- `Partial` means the logical name and observable Production end state match,
  but the remote SQL body/hash or one of the non-table objects cannot be proven
  equal through the read-only API.
- `Local only` and `Remote only` refer to migration history, not necessarily to
  missing end-state objects.

No pair is declared fully identical because Supabase migration history exposes
version/name but not an authoritative SQL hash. Thirty-two pairs are therefore
conservatively classified as partial.

## Matrix

| Local migration | Remote equivalent | Identical | Partial | Local only | Remote only | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `20260701210000_v29_adaptive_recovery_native_premium` | `20260701183008_v29_adaptive_recovery_native_premium` | No | Yes | No | No | Fold reviewed end state into baseline |
| `20260701211500_v29_advisor_hardening` | `20260701183050_v29_advisor_hardening` | No | Yes | No | No | Fold hardened function/policy state into baseline |
| `20260702151644_v30_global_fuel_training_os` | `20260702154823_v30_global_fuel_training_os` | No | Yes | No | No | Fold workout schema and live-session index into baseline |
| `20260702160000_v29_seed_recipe_catalog` | `20260702135816_v29_seed_recipe_catalog` | No | Yes | No | No | Retain system reference seed; no user data |
| `20260703062234_v30_advisor_followup` | `20260703062252_v30_advisor_followup` | No | Yes | No | No | Fold index into baseline |
| `20260703171103_v31_morning_briefing_settings` | `20260703171507_v31_morning_briefing_settings` | No | Yes | No | No | Fold settings columns into baseline |
| `20260704174519_v32_accurate_intelligence` | same version/name | No | Yes | No | No | Observable tables/columns match; fold into baseline |
| `20260709115011_v32_nullable_daily_decision_readiness` | `20260709115107_v32_nullable_daily_decision_readiness` | No | Yes | No | No | Fold nullable readiness contract into baseline |
| `20260710105634_v35_closed_beta_signature` | `20260710122855_v35_closed_beta_signature` | No | Yes | No | No | Fold beta schema, policies, functions and buckets into baseline |
| `20260710130000_v35_beta_invites_explicit_deny` | `20260710123010_v35_beta_invites_explicit_deny` | No | Yes | No | No | Fold explicit deny policy into baseline |
| `20260710131500_v35_exercise_media_bucket` | `20260710124100_v35_exercise_media_bucket` | No | Yes | No | No | Fold bucket definition into baseline |
| `20260710134559_v36_recovery_core_daily_loop` | `20260710141226_v36_recovery_core_daily_loop` | No | Yes | No | No | Fold daily-loop end state into baseline |
| `20260711145926_v37_secure_coach_additive` | `20260711160830_v37_secure_coach_additive` | No | Yes | No | No | Fold tables/functions/grants into baseline |
| `20260711145932_v37_secure_coach_enforcement` | `20260712132541_v37_secure_coach_enforcement` | No | Yes | No | No | Fold service-write enforcement into baseline |
| `20260711160931_v37_quota_function_fix` | `20260711161350_v37_quota_function_fix` | No | Yes | No | No | Fold final quota functions into baseline |
| `20260711162000_v37_meal_review_idempotency_fix` | `20260711161403_v37_meal_review_idempotency_fix` | No | Yes | No | No | Fold final idempotent function into baseline |
| `20260711184500_v37_bind_owner_invite` | `20260711164541_v37_bind_owner_invite` | No | Yes | No | No | **Omit:** Production-only identity/data binding fails on empty Preview |
| `20260712120000_v38_fuel_intelligence_additive` | `20260712150528_v38_fuel_intelligence_additive` | No | Yes | No | No | Fold final meal schema/RPC into baseline |
| `20260712123000_v38_meals_server_write_enforcement` | `20260712151643_v38_meals_server_write_enforcement` | No | Yes | No | No | Fold grants/enforcement into baseline |
| `20260712184500_v39_food_vision_additive` | `20260712164231_v39_food_vision_additive` | No | Yes | No | No | Fold final review columns/constraints into baseline |
| `20260712190000_v39_meal_review_index` | `20260712164552_v39_meal_review_index` | No | Yes | No | No | Fold index into baseline |
| `20260712205526_v40_personal_calibration_daily_intelligence` | `20260712212831_v40_personal_calibration_daily_intelligence` | No | Yes | No | No | Fold calibration/supplement schema and RPC into baseline |
| `20260712213014_v40_supplement_fk_index` | `20260712213030_v40_supplement_fk_index` | No | Yes | No | No | Fold FK index into baseline |
| `20260713125727_v41_consent_supplement_health_ui` | `20260713125937_v41_consent_supplement_health_ui` | No | Yes | No | No | Fold final onboarding RPC/schema into baseline |
| `20260713160810_v42_weight_expenditure` | `20260713163131_v42_weight_expenditure` | No | Yes | No | No | Fold weight/expenditure schema and RPC into baseline |
| `20260714190002_recovery_safety_checkin` | `20260714195233_recovery_safety_checkin` | No | Yes | No | No | Fold safety/check-in columns into baseline |
| `20260715185547_v45_data_first_intelligence` | `20260715200736_v45_data_first_intelligence` | No | Yes | No | No | Fold Legal acceptance base and data-first fields into baseline |
| `20260716205819_v45_english_locale_default` | same version/name | No | Yes | No | No | Observable defaults match; fold into baseline |
| `20260717173500_v46_remove_legacy_health_fixtures` | none | No | No | Yes | No | **Omit:** destructive cleanup has no role in empty Preview |
| `20260717220000_v47_adaptive_performance_os` | `20260718053343_v47_adaptive_performance_os` | No | Yes | No | No | Fold intelligence/billing schema into baseline |
| `20260718053515_v47_service_grants_hardening` | `20260718053541_v47_service_grants_hardening` | No | Yes | No | No | Fold final grants into baseline |
| `20260718053839_v47_plan_adjustments_fk_index` | `20260718053903_v47_plan_adjustments_fk_index` | No | Yes | No | No | Fold final FK index into baseline |
| `20260718134500_v48_intelligence_activity_source` | `20260718122605_v48_intelligence_activity_source` | No | Yes | No | No | Fold activity source column/index into baseline |
| `20260721120000_legal_privacy_protection` | none | No | No | Yes | No | Required additive migration after baseline |
| `20260721210000_subscription_usage_policy` | none | No | No | Yes | No | Required additive migration after Legal |
| `20260727102000_workout_session_durability` | none; effect already in local/remote V30 | No | No | Yes | No | Separate idempotent verification; no new end-state object |
| none | `20260628144337_v26_premium_daily_loop` | No | No | No | Yes | Required end-state represented by `schema.sql`; do not replay remote history |
| none | `20260628144617_v26_restrict_daily_loop_grants` | No | No | No | Yes | Required grant effect represented in base source; verify post-apply |
| none | `20260628162047_v26_harden_legacy_user_search` | No | No | No | Yes | Required hardening effect retained through base/current policy state |

## Counts

| Classification | Count |
| --- | ---: |
| Local migrations | 36 |
| Production migration-history entries | 35 |
| Fully proven semantically identical pairs | 0 |
| Partially proven logical pairs | 32 |
| Local-only history entries | 4 |
| Local-only, separate schema changes required | 2 |
| Remote-only history entries whose end state is required | 3 |
| Preview-obsolete or non-schema application steps | 3 |

The three Preview-obsolete application steps are:

1. Production owner binding;
2. legacy health-fixture data deletion;
3. redundant workout-index creation as a schema delta.

The workout file remains a verification migration, not an obsolete contract.

## Reconciliation result

Preview receives a clean history consisting of the reviewed baseline, two real
additive migrations, and one no-op verification migration. The 67 mismatched
historical version entries are not repaired or replayed.

The base source also removes legacy account-specific profile defaults. This is
a deliberate Preview privacy/contract hardening: onboarding already supplies
the required values explicitly, no row is seeded, and the unused
`creator_email` field is nullable without a default. Production was not altered.

No `supabase migration repair` is authorized. Production history remains
unchanged.

## Applied Preview history

The isolated Preview history now contains exactly:

1. `20260719000000_preview_schema_baseline_v1`
2. `20260721120000_legal_privacy_protection`
3. `20260721210000_subscription_usage_policy`
4. `20260727102000_workout_session_durability`

The isolated local workdir and remote Preview history match one-to-one. A
post-application `db push --dry-run` reports the remote database is up to date.
Production remains at 35 migration-history entries and was not repaired,
rebased, or mutated.
