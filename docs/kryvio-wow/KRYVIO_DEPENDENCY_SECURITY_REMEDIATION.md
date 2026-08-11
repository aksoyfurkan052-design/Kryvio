# Kryvio Dependency Security Remediation

Date: 2026-08-11

## Result

The package-only dependency remediation is complete in local commit
`08c9e2f2746f78955f9ada1613fc3b14e6fd56b6`.

- Full audit before: 16 findings (10 moderate, 6 high).
- Production audit before: 6 findings (2 moderate, 4 high).
- Full audit after: 0 findings.
- Production audit after: 0 findings.
- `npm ls --all`: PASS, with no invalid or extraneous packages.
- Production, deployment, migration, and push actions: NOT PERFORMED.

## Package changes

| Package | Before | After | Resolution |
| --- | --- | --- | --- |
| Next | 15.5.19 | 15.5.23 | Direct patch update |
| PostCSS | 8.5.10 | 8.5.23 | Direct patch update and existing override update |
| Sharp | 0.35.3 plus nested 0.34.5 | 0.35.3 only | Compatible override removed the vulnerable nested copy |
| Mermaid | 11.16.0 | 11.16.1 | Transitive update |
| DOMPurify | 3.4.11 | 3.4.13 | Transitive update |
| Nanoid | 3.3.13 | 3.3.18 | Transitive update |
| js-yaml | 4.3.0 | 4.3.1 | Transitive update |
| tar | 7.5.19 | 7.5.22 | Transitive update |
| brace-expansion | 1.1.16 / 5.0.7 | 1.1.18 / 5.0.9 | Transitive update |

There was no major upgrade, dependency downgrade, new package, package script
change, workspace change, prerelease, private registry, or new install script.
The regenerated lock removed 25 obsolete nodes associated with the old nested
Sharp distribution and added no package nodes.

## Reproducibility and supply chain

- `package.json` SHA-256:
  `9190F5CDA8FEE8034238A9CB13918A21F35C33BD5B35031DACDCD90BC36742EA`
- `package-lock.json` SHA-256:
  `2BCED2D9A74E8A8B5561B2E55F700544EDFBC53BDB823717BD3AF4656B0E77C0`
- Security patch SHA-256:
  `8B2EAF51873DDCD5259D17930D6C06CA60E56E6595CB950B603D81AA689C3500`
- A second clean generation produced the same lockfile bytes.
- Registry package resolutions use `registry.npmjs.org` with integrity hashes.
- The only non-registry lock entries are the existing linked Kryvio workspaces.
- No Git dependency, remote file dependency, private registry, or changed
  prerelease was introduced.

## Verification

The security commit was reconstructed from a fresh clone with no local
environment files and no Dirty Worktree source.

| Gate | Result |
| --- | --- |
| Focused build-environment tests | PASS - 3 files, 18 tests |
| Full test suite | PASS - 185 files, 953 tests |
| Root TypeScript | PASS |
| Mobile TypeScript | PASS |
| ESLint quiet | PASS |
| Next Production / Preview | PASS / PASS |
| Production / Preview build graph | PASS / PASS |
| Mobile Production / QA | PASS / PASS |
| Capacitor Production / QA | PASS / PASS |
| Android Release / Debug | PASS / PASS |
| Secret / privacy scan | PASS |
| Production / QA bundle separation | PASS |
| APK secret scan | PASS |
| `git diff --check` | PASS |

## Dirty Worktree warning

The physical Dirty Worktree copies of `package.json` and `package-lock.json`
were not overwritten or merged. The verified patch was committed through the
Git index only. Their hashes remained unchanged before and after the commit.

Those remaining Worktree deltas are not commit-safe. Staging them later may
revert or replace the verified security remediation. They must be reviewed and
isolated against the new committed package files before any future package
commit.

Production remains unchanged. No deployment or push was performed.
