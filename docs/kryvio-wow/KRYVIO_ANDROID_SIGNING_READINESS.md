# Kryvio Android Signing Readiness

Status: build-ready, signing-blocked. No key was generated, restored or used in
this RC workblock.

## Verified build identity

| Item | Value |
| --- | --- |
| Application ID | `com.kryvio.app` |
| Version | `45.2 (47)` |
| Release build | PASS, unsigned APK |
| Debug QA build | PASS |
| Release APK bytes | 46,197,893 |
| Release APK SHA-256 | `B748B13016D371CE24D09E365142270A14FBC38DC728E4C88635A492F8320A4B` |

The unsigned APK is reproducibility evidence only. It is not a Play Store
artifact and must not be distributed as the signed release candidate.

## Existing implementation

- `mobile/android/app/build.gradle` reads release signing only from environment
  variables and does not silently fall back to the debug key.
- `.github/workflows/native-beta.yml` restores a keystore from GitHub Secrets,
  builds a release AAB, uploads the AAB as an artifact and conditionally creates
  a draft Internal Testing release.
- The workflow references secret names; it does not contain key material.
- Local RC inspection found no configured signing environment values.

## Required owner-controlled inputs

The following must be created or supplied outside the repository:

- long-lived Android upload keystore;
- protected keystore password;
- key alias;
- protected key password;
- base64 CI copy of the upload keystore;
- Google Play service-account JSON with least privilege;
- documented secure backup and recovery ownership.

Do not place any value in `.env`, source, Markdown, issue text, screenshots,
shell history or an APK evidence folder.

## Signing acceptance procedure

1. Confirm package name and Play app ownership.
2. Generate or adopt the upload key under owner supervision.
3. Store primary and recovery copies in separate protected locations.
4. Add only repository/environment secrets to GitHub Actions.
5. Run the manual native-beta workflow from a reviewed commit.
6. Download the AAB and verify package, version, certificate digest and SHA-256.
7. Upload as a draft to Play Internal Testing.
8. Install from Play and verify signing lineage, upgrade from the prior test
   build, deep links, Google OAuth callback and session persistence.
9. Record only certificate fingerprints and artifact hashes, never key secrets.

## Failure gates

- No debug signing in release.
- No local untracked signing fallback.
- No signing secret in client assets or CI logs.
- No public upload before Play App Signing ownership is confirmed.
- No version-code reuse.
- No store promotion from an unreviewed commit.

## Verdict

`BLOCKED - OWNER SIGNING MATERIAL AND PLAY INTERNAL TESTING REQUIRED`
