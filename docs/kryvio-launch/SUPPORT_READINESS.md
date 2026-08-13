# Support Readiness

## Public paths present

- general support;
- billing support;
- privacy requests;
- security contact;
- in-app beta feedback with optional private screenshot;
- account-deletion information.

The configured role-address names are suitable as public roles, but this workblock did not verify mailbox ownership, forwarding, delivery, access control or response coverage. They must not be treated as operational merely because they appear in source.

## Required operational checks

| Area | Required evidence |
| --- | --- |
| General support | test mail delivered and answered; named owner; target response time |
| Billing | receipt/refund/cancel escalation and provider-console access |
| Privacy | identity verification, request log, response deadline and restricted access |
| Security | confidential intake, severity routing and incident owner |
| In-app feedback | private bucket access, retention, deletion and support workflow |
| Availability | fallback contact during mailbox/provider outage |

## Data minimization

Support must not request passwords, tokens, raw Health payloads or full payment credentials. Screenshots are opt-in, re-encoded to strip metadata, stored privately and included in export/delete handling.

## Gate

`OWNER MAILBOX AND SUPPORT OPERATIONS VERIFICATION REQUIRED`
