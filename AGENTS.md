# Kryvio Repository Guide

- Start with `docs/kryvio-wow/MASTER_SPEC_STATUS.md` and the linked audit, trust, QA, and release documents.
- Phase 0 security is a release gate: account isolation, secure retry storage, atomic logout, and pure React state updates come before major redesign work.
- Use real persisted data only. Do not invent Health values, AI results, readiness, subscriptions, prices, legal approval, or medical claims.
- Keep sensitive health, nutrition, body-check-in, image, token, and coach content out of logs and analytics.
- Preserve the Next.js, React, Capacitor, Supabase, Vercel, and npm-workspace architecture unless a documented blocker requires a change.
- On Windows, run repository scripts with `npm.cmd`. Validate focused tests, full tests, typecheck, lint, web build, mobile build, and Android build when affected.
- Do not reset unrelated work, create commits, change branches, or claim Git provenance when repository metadata is unavailable.
