# Production Environment Matrix

No values or project references are recorded here. `Required` means required for that release path, not currently configured.

| Variable group | Client/server | Local | Preview | Production | Missing behavior / rule |
| --- | --- | --- | --- | --- | --- |
| `KRYVIO_BUILD_TARGET` | build | explicit | `preview` | `production` | optimized build fails closed |
| `VERCEL_ENV`, `VERCEL_TARGET_ENV` | provider/build | provider | Preview | Production | mismatch fails build |
| expected Supabase refs | build | synthetic/local | Preview ref | Production ref plus distinct Preview ref | mismatch or cross-target ref fails build |
| `NEXT_PUBLIC_SUPABASE_URL` | public client | target project | Preview | Production | build fails; no fallback |
| Supabase publishable key | public client | target public key | Preview | Production | secret/service-role shaped key fails build |
| `SUPABASE_SERVICE_ROLE_KEY` | server secret | local secret | Preview secret | Production secret | required server build; never client-prefixed |
| public app/site URL | public client/server | local dev only | Preview HTTPS | Production HTTPS | optimized build rejects localhost and origin mismatch |
| `KRYVIO_QA_ROUTE_OVERLAY_READY` | build | optional | `1` | `0` | cross-target value fails build |
| `KRYVIO_RELEASE_MODE` | server/build | closed beta | closed beta | closed/public/paid as approved | invalid value fails build; legal release guard applies |
| Turnstile keys | split public/secret | optional | recommended for auth QA | required owner decision for abuse posture | disabled when absent; no fake success |
| AI Gateway model/key settings | server secret/config | optional | verified test models | verified Production models | deterministic safe fallback; no fake AI result |
| USDA key | server secret | optional | optional | optional | provider degrades explicitly |
| Stripe key, prices, webhook secret | server secret/config | absent/test | test only | live only after owner gate | checkout/webhook locked |
| Stripe test/Production enable flags | server config | disabled | explicit test enable | paid mode plus Production enable | fail closed |
| Google Play service account/RTDN | server secret/config | absent | Internal Testing only | Production after owner gate | verification/restore locked |
| Google billing enable flags | server config | disabled | explicit test enable | paid mode plus Production enable | fail closed |
| legal operator fields | server config | draft | review values | approved public values | public/paid build guard fails when required fields absent |
| support/privacy/security/billing role addresses | server config | draft | test routing | verified routing and ownership | public operations blocked if unverified |
| analytics keys/enable flags | split | disabled | opt-in QA | consent-approved only | no provider when absent |
| Android signing variables | CI secret | absent | optional debug | owner-controlled release signing | no debug signing fallback |
| mobile target/API/Supabase/ref/release/instrumentation | build/public | explicit | Preview + QA instrumentation | Production + no QA instrumentation | Vite build fails closed |

## Current live gap

The current Vercel project does not yet expose the complete new build-target, expected-ref, QA-overlay, legal and paid-provider contract for Production. The next Production deployment must not be attempted until these variable names are set in the proper Vercel scope and independently reviewed without printing values.

## Rotation and ownership

- Public keys may be present in client bundles; service-role, AI, Stripe, Google service-account, Turnstile secret and signing material may not.
- Rotation owners and emergency revocation procedures are required before public launch.
- `OPENAI_*` legacy values found in Vercel require an owner-approved usage confirmation or removal. They are not used as an implicit fallback by this release plan.
