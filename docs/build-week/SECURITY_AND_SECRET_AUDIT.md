# Kryvio Build Week Security and Secret Audit

Audit time: 2026-07-21 CEST  
Scope: original local working copy plus clean GitHub publication candidate, excluding dependency and generated build trees from content scanning

## Result

**Status: CLEAN SNAPSHOT PUSHED AFTER CURRENT-TREE CHECKS. Post-push GitHub review and historical provenance remain blocked.**

No secret value is reproduced in this document.

## Methods

- Enumerated `.env*`, certificate, keystore, database, log, APK/AAB, screenshot, and export files.
- Classified environment entries by variable name, configured/empty state, and length without printing values.
- Searched source and documentation for high-confidence OpenAI-style keys, Google API keys, private-key headers, and JWT-shaped strings.
- Searched for authentication/token/password terms and reviewed only file paths.
- Reviewed `.gitignore`, `.env.example`, Android manifest, Capacitor config, and the native beta workflow.
- Excluded `node_modules`, `.next`, mobile build output, Gradle caches, and `.vercel` from source-content scans.
- Cloned the previously empty private remote into a clean sibling directory and copied only reviewed source files.
- Enumerated all 901 non-ignored publication candidates and checked ignore rules for environment files, Android local configuration, and APK output.

The private remote was empty at clone time, so there is no earlier history in that repository to inspect. This proves only that the new publication starts from the reviewed snapshot; it does not prove when the underlying pre-existing work was developed.

## Findings

### BW-SEC-01: Configured credentials in outer `.env.local`

- **Severity:** CRITICAL if tracked, copied, or shared; HIGH as a local handling risk
- **File:** outer working directory `.env.local`
- **Observed variable classes:** Supabase browser config, an OpenAI API credential, selected model configuration, and a Vercel OIDC token
- **Value handling:** values were not printed or copied
- **Risk:** the file is inside the directory that also contains the incomplete `.git` folder. A naive archive or repository repair could include it.
- **Required action:** keep it outside the application repository, confirm it has never been committed, remove stale OIDC material, and rotate the OpenAI credential if exposure cannot be ruled out.

The hardened outer and inner `.gitignore` files now exclude `.env` and `.env.*` while explicitly allowing `.env.example`.

### BW-SEC-02: Clean publication repository

- **Severity:** RESOLVED for current-tree publication safety; BLOCKED for historical provenance
- **Evidence:** authenticated clean clone points to the intended private remote; the remote was empty; 901 non-ignored source candidates were inspected before staging.
- **Observed:** only `.env.example` and `mobile/.env.example` are present; no suspicious binary, credential, database, log, or local-configuration filename is a publication candidate; no candidate file exceeds 20 MB.
- **Resolution:** the staged file list was inspected, the first publication commit was created, and `main` was pushed successfully to the intended private remote. Keep GitHub secret scanning enabled and do not represent the new commit as reconstructed Build Week history.

Do not initialize a new repository over this directory as a substitute for the missing history.

### BW-SEC-03: Private QA artifacts

- **Severity:** HIGH for accidental publication
- **Observed:** 543 image/video artifacts plus numerous Android UI XML files and logs under `artifacts`, `output`, `.playwright-cli`, and `.codex-runtime`
- **Risk:** screenshots or UI dumps can include names, account identifiers, health values, device state, or personal photos.
- **Required action:** keep these trees ignored. Curate a separate minimal set of submission images only after visual privacy review and redaction.

The audit did not inspect or republish personal content from screenshots.

### BW-SEC-04: Generated binaries and logs

- **Severity:** MEDIUM
- **Observed:** one legacy debug APK under `artifacts`; local debug APK/build output may also be regenerated; many server/browser logs exist
- **Risk:** binaries increase repository size, can preserve outdated endpoints, and are not a substitute for reproducible builds. Logs may contain request metadata.
- **Required action:** do not commit APK/AAB, logs, Gradle output, or generated web/mobile bundles. Provide a private test build separately if needed.

### BW-SEC-05: Source scanner result

- **Severity:** INFO
- **Result:** no high-confidence OpenAI key, Google API key, private-key header, or JWT-shaped literal was found outside the excluded local environment/build areas by the narrow scanner.
- **Limit:** this is not proof that Git history is clean. Pattern scanners can miss encoded, split, or nonstandard credentials.

### BW-SEC-06: Token-related source matches

- **Severity:** INFO / review required
- **Observed categories:** auth implementation, secure offline queues, workflow secret references, password reset UI, and Android UI dumps
- **Assessment:** source references are expected; UI dumps remain private artifacts. No literal credential is reported here.

### BW-SEC-07: CI secret handling

- **Severity:** LOW
- **Finding:** `.github/workflows/native-beta.yml` references GitHub Secrets for signing, stores, and platform credentials rather than embedding values.
- **Residual risk:** repository permissions and actual configured secrets cannot be reviewed without GitHub access.

### BW-SEC-08: `.env.example`

- **Severity:** LOW
- **Finding:** the template contains empty or obviously illustrative values. It was expanded in this pass to document web, mobile, AI fallback, billing-test, legal, and QA variables without real credentials.

## Ignore Policy Added

The inner and outer `.gitignore` now cover:

- dependencies and package caches
- Next/Vite/Capacitor/Gradle build output
- `.vercel`, `.codex-runtime`, `.playwright-cli`
- `artifacts`, `output`, screenshots, logs, APK/AAB
- `.env` and `.env.*`, except `.env.example`
- keystores, certificates, private keys, `google-services.json`
- local databases, dumps, IDE, and OS files

The lock file is no longer ignored; reproducible npm builds require `package-lock.json`.

## Privacy Review

Kryvio handles health, nutrition, body check-in, images, account state, and coach content. Submission materials must not include:

- real Health Connect values
- meal photos from a private account
- body-region reports
- coach messages
- names, emails, access tokens, or user IDs
- billing identifiers
- raw API responses or crash metadata

Use a dedicated judge account with synthetic, non-identifying data. The public `/demo` route is synthetic and non-persistent, but it must be described as an illustrative product walkthrough rather than real persistence evidence.

## Rotation and Verification Checklist

- [x] Confirm the outer `.env.local` was not copied into the clean publication clone; the target remote was empty at clone time.
- [x] Push the reviewed source snapshot to the intended private repository.
- [ ] Rotate the OpenAI API credential if prior exposure cannot be excluded.
- [ ] Remove or let the Vercel OIDC token expire; never copy it into a repository or document.
- [ ] Run GitHub secret scanning or an equivalent history-aware scanner after the first publication commit.
- [ ] Verify no `.env*`, logs, screenshots, XML dumps, APK/AAB, keystores, or service-account JSON are tracked.
- [x] Review the GitHub collaborator list: `devposttesting` has access and the OpenAI Build Week judging address has one pending invitation.
- [x] Create and verify a synthetic judge account with no admin, owner, billing, or real-health privileges; store credentials only in Devpost's private judge field.
- [ ] Review every video frame and submission image for personal data.

## Safe Release Decision

The outer workspace must not be shared. The clean clone was pushed after the staged-file inspection and narrow secret scan. Judge access was verified: the Devpost testing account has access and the OpenAI Build Week judging invitation is pending acceptance. Post-push secret-scanning review and historical Build Week attribution remain unresolved.
