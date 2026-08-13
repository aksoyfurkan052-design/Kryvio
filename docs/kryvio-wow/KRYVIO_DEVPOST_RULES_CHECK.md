# Kryvio Devpost Rules Check

Status date: 2026-08-13

This is a factual preparation review, not legal advice. The
[official rules](https://openai.devpost.com/rules),
[official FAQ](https://openai.devpost.com/details/faqs) and official updates
remain authoritative.

## Current public status

- Kryvio is visible in the OpenAI Build Week project gallery.
- Public project URL: `https://devpost.com/software/kryvio`.
- An older public YouTube video is embedded.
- The public Built With list currently contains `gpt-5.6`.
- The public page does not visibly expose a repository link; judge-only fields
  were not available in the signed-out review.
- The GitHub repository is private. Fresh read-only API verification found the
  accepted `devposttesting` collaborator and one pending invitation whose
  target is not exposed by the API. OpenAI reviewer acceptance is unresolved.

Gallery presence confirms an accepted public submission, but the signed-out
page does not expose the exact original submission timestamp.

## Deadline lock

The rules list the submission period as July 13, 2026 at 9:00 AM PT through
July 21, 2026 at 5:00 PM PT. The
[submissions-closed notice](https://openai.devpost.com/updates/45418-submissions-are-closed)
states that submission text, video links and repository materials must not be
changed after closure. Any limited correction therefore requires written
Sponsor/Devpost permission.

The grounded source commits were already pushed under the owner's explicit
workblock authorization. No Devpost or YouTube change followed. That
post-deadline repository delta is an eligibility risk that only the
administrator can resolve.

## Repository push boundary

Read-only Vercel inspection found no Git repository link for the local project,
no deployment for the grounded source HEAD and no deployment newer than
2026-07-27. The repository has no automatic deployment workflow. A normal
fast-forward documentation push therefore does not itself invoke a configured
deployment path, but it remains a post-deadline repository change and does not
authorize any Devpost correction.

## Requirements matrix

| Requirement | Kryvio evidence | Status |
| --- | --- | --- |
| Eligible track | Consumer wellness app fits `Apps for Your Life` | OWNER CONFIRMATION |
| Working project | 1,124 tests and all clean-chain builds pass | TECHNICAL PASS |
| Existing-product disclosure | Current public copy describes the ongoing product | PRESENT |
| Codex use | Development, testing and review evidence exists | PRESENT |
| GPT-5.6 use | Exact qualifying model/session evidence unavailable | BLOCKED |
| `/feedback` Session ID | Not available in reviewed records | BLOCKED |
| Demo under 3 minutes with audio | Safe 80.03-second visual draft exists; owner audio absent | BLOCKED |
| Public YouTube URL | Older video exists; grounded replacement not uploaded | PARTIAL |
| Repository access | Private repo; Devpost tester accepted; OpenAI reviewer acceptance unresolved | PARTIAL |
| Judge account | Synthetic non-owner Preview account exists outside Git | PREPARATION PASS |
| Rights/licenses | Seven current UI screenshots pass technical review; meal image removed | PARTIAL |
| Post-deadline change | Administrator approval absent | BLOCKED |

A focused owner-inbox review found routine event messages but no written
exception authorizing Kryvio edits. No request was sent.

## Private repository access procedure

The official rules permit a private repository only when it is shared with
`testing@devpost.com` and `build-week-event@openai.com`. If Devpost/OpenAI
authorizes the remaining access correction, the owner should:

1. open the GitHub repository settings;
2. open Collaborators and teams;
3. verify that the accepted `devposttesting` account corresponds to the
   Devpost testing requirement;
4. add or re-invite `build-week-event@openai.com` only if the administrator
   confirms that action is allowed;
5. verify acceptance from a non-owner session; and
6. retain the written permission and access evidence privately.

Do not make the repository public and do not expose credentials.

## Video requirement

Official guidance requires a public YouTube demo under three minutes with
audio explaining what was built and how Codex and GPT-5.6 were used. A silent
review draft does not satisfy that requirement. The new script truthfully
explains Codex use but cannot make the unverified GPT-5.6 claim.

## Verdict

**POST-DEADLINE ADMINISTRATOR PERMISSION AND EXACT SPONSOR EVIDENCE ARE
REQUIRED.** No Devpost, YouTube or repository-visibility action is authorized
by this document.
