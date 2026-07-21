# Kryvio Ultra Value Map

## Product contract

Pro captures and manages. Ultra interprets, prioritizes and proposes changes.

| Ultra moment | Trigger | Deterministic work | User-visible proof | Confirmation boundary |
| --- | --- | --- | --- | --- |
| Morning Briefing | first daily bootstrap | recovery + ranked recommendation | one decision and Why Today | opening an action only |
| Nutrition Replan | meal confirmed | totals, gaps, decision invalidation | before/after protein gap | target changes require confirm |
| Recovery Refresh | health/check-in | baseline, range, freshness | changed drivers and timestamp | no silent plan mutation |
| Pre-workout Adaptation | check-in + planned session | safety and load rules | previewed set/volume change | accept or ignore |
| Post-workout Debrief | completed session | load and weekly aggregates | concise completion impact | no invented tomorrow score |
| Weekly Review | weekly coverage gate | supported aggregates only | one win, one gap, one focus | no causal claim without rule |
| Ultra Activity | every accepted refresh | event-scoped change record | trigger, change, reason, action | undo where domain permits |

## Implemented proof

Ultra Activity now consumes real persisted source events, accepted or reverted
plan adjustments and coverage-gated weekly reviews. It shows no activity when
nothing changed, instead of inventing a premium timeline. Undo is offered only
for reversible adjustments. Usage limits remain secondary operational
information and are not the primary sales message.
