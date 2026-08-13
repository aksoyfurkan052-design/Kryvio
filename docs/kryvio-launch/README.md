# Kryvio Web Launch Documentation

Current Web foundation sequence:

1. `PUBLIC_LAUNCH_MASTER_AUDIT.md` - canonical current release truth.
2. `PRODUCTION_MIGRATION_APPLY_RESULTS.md` - exact remote apply and post-apply verification.
3. `WEB_LAUNCH_COMMIT_READINESS.md` - source, test, build, commit, and push gates.
4. `WEB_LAUNCH_COMMIT_INVENTORY.md` - exact candidate envelope and dependency graph.
5. `PRODUCTION_SCHEMA_SNAPSHOT.md` - historical pre-apply Production structure.
6. `REQUIRED_WEB_SCHEMA_CONTRACT.md` - current required database end state.
7. `PRODUCTION_SCHEMA_DIFF.md` - measured pre-apply difference.
8. `PRODUCTION_FORWARD_MIGRATION_OBJECT_INVENTORY.md` - file identity and objects.
9. `PRODUCTION_FORWARD_MIGRATION_DRY_RUN.md` - PostgreSQL 18 and remote-closure evidence.
10. `PRODUCTION_RLS_ACCOUNT_MATRIX.md` - account/environment isolation evidence.
11. `OWNER_PRODUCTION_MIGRATION_APPROVAL.md` - consumed exact owner payload, retained as evidence.
12. `PRODUCTION_FORWARD_FIX_PLAN.md` - controlled failure handling.
13. `PRODUCTION_AUTH_PREFLIGHT.md` and `VERCEL_PRODUCTION_ENV_PREFLIGHT.md` - remaining provider gates.
14. `OWNER_LAUNCH_ACTIONS_REQUIRED.md` - ordered actions after schema completion.

Supporting Web audits cover Account, Privacy, Security, Billing, Legal, Support, Vercel, deployment, and Closed Beta posture. Android/Google Play documents are historical/out-of-scope for this Web-only workblock and are not part of its source commit envelope.

The migration approval has been consumed and does not authorize any further Production mutation. No document authorizes a deployment, provider configuration change, billing activation, account deletion, DNS change, or store action. The next remote step requires separate owner approval for Production environment and Auth configuration.
