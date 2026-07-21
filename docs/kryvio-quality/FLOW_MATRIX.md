# Kryvio Critical Flow Matrix

| Flow | Data source | Persistence | Loading | Empty | Error | Offline | Entitlement | Current evidence | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Auth + MFA | Supabase Auth | encrypted session | typed stages | n/a | typed retry | cached session | beta access | Samsung pass | Verified |
| Bootstrap | Vercel + Supabase | local snapshot | 12 s deadline | actionable | typed | stale snapshot | all | Samsung pass | Verified |
| Health Sync | Health Connect | daily summaries | sync state | missing signal | repair action | queue | Pro | real values | Partial |
| AI Food Scan | Camera/Gateway/food DB | confirmation only | real stages | retake/manual | retry/manual | no AI retry | Pro quota | real image, five components, gram scaling | Verified review flow |
| Barcode | ML Kit/OFF | confirmed meal | freeze/load | not found | retry/manual | partial cache | Pro | real EAN, complete macros, 100 to 200 g | Verified review flow |
| Meal Save | signed reference/API | meals/review | busy lock | n/a | retry | idempotent queue | Pro | code + unit | E2E open |
| Plan CRUD | workout API | templates | busy lock | create action | retry | limited | Pro | structured builder on Samsung | Verified UI/core |
| Workout | workout API | workouts | resume state | template action | retry | autosave | Pro | process death pass | Verified core |
| Check-in | shared safety flow | daily check-ins | staged | none valid | retry | deterministic queue | Pro | unit/manual partial | Partial |
| Coach | server context/Gateway | messages/proposals | timeout | prompts | safe intent fallback | manual fallback | Ultra | real server response, evidence and training action | Verified core |
| Supplements | routines/logs | Supabase + local schedule | busy | create action | retry | queue | Pro | unit | E2E open |
| Billing | Stripe/Play | subscriptions/events | catalog state | unavailable | provider state | disabled | plan purchase | compile only | External blocker |

`Verified` means the tested subflow passed; it does not imply every negative
state in the row has been physically exercised.
