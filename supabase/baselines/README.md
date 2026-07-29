# Kryvio Preview schema baseline

This directory contains the review-only schema package for the isolated
`Kryvio Preview` project.

The baseline is generated from the explicit source order in
`preview_schema_baseline_v1.sources.json`. It represents the
Production-equivalent schema through V48 without Production data. Legal/privacy
and environment-aware usage policy changes remain separate additive migrations.
Legacy account-specific profile defaults are intentionally absent; required
profile values are supplied by the service-only onboarding flow.

Generate and audit:

```powershell
node scripts/preview-schema-baseline.mjs generate
node scripts/preview-schema-baseline.mjs audit
```

Local database dry run:

```powershell
node scripts/preview-schema-baseline.mjs dry-run --pglite-root <temporary-pglite-install>
```

The generated SQL is not approved for remote execution until the owner reviews
the reconciliation matrix, RLS plan, rollback plan, object counts, and exact
Preview-only command.

Never run this package against Production.
