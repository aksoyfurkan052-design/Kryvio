# Kryvio Web Launch Documentation

Current Web foundation sequence:

1. `PUBLIC_LAUNCH_MASTER_AUDIT.md` - canonical current release truth.
2. `WEB_LAUNCH_COMMIT_READINESS.md` - source, test, build, commit, and push gates.
3. `WEB_LAUNCH_COMMIT_INVENTORY.md` - exact candidate envelope and dependency graph.
4. `PRODUCTION_SCHEMA_SNAPSHOT.md` - read-only Production structure.
5. `REQUIRED_WEB_SCHEMA_CONTRACT.md` - current required database end state.
6. `PRODUCTION_SCHEMA_DIFF.md` - exact measured difference.
7. `PRODUCTION_FORWARD_MIGRATION_OBJECT_INVENTORY.md` - file identity and objects.
8. `PRODUCTION_FORWARD_MIGRATION_DRY_RUN.md` - PostgreSQL 18 evidence.
9. `PRODUCTION_RLS_ACCOUNT_MATRIX.md` - account/environment isolation evidence.
10. `OWNER_PRODUCTION_MIGRATION_APPROVAL.md` - exact copy-ready owner payload.
11. `PRODUCTION_FORWARD_FIX_PLAN.md` - controlled failure handling.
12. `PRODUCTION_AUTH_PREFLIGHT.md` and `VERCEL_PRODUCTION_ENV_PREFLIGHT.md` - remaining provider gates.
13. `OWNER_LAUNCH_ACTIONS_REQUIRED.md` - ordered actions after source completion.

Supporting Web audits cover Account, Privacy, Security, Billing, Legal, Support, Vercel, deployment, and Closed Beta posture. Android/Google Play documents are historical/out-of-scope for this Web-only workblock and are not part of its source commit envelope.

No document authorizes a Production mutation, deployment, provider configuration change, billing activation, account deletion, DNS change, or store action. The next permitted remote action requires exact owner approval of the frozen Production migration.
