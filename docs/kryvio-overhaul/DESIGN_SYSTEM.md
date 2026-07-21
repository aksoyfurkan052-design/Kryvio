# Kryvio V47 Design System

## Principles

1. Meaning before instrumentation.
2. One dominant action per screen.
3. Spacing and type provide structure before borders.
4. Missing data is an actionable state, never a zero value.
5. Cyan identifies Kryvio actions; champagne identifies Ultra only.

## Semantic Roles

- Background: base and subtle.
- Surfaces: primary, secondary and elevated only.
- Text: primary, secondary, tertiary and disabled.
- Borders: subtle, standard and focus.
- Data: sleep, recovery, nutrition, training, weight and activity.
- Status: success, warning, error and info.

## Component Roles

- `AppScaffold`, `RootTopBar`, `DetailTopBar`.
- `RecommendationHero`, `MetricHero`, `SignalRow`.
- `TimelineItem`, `DataQualitySummary`, `QuickAddSheet`.
- `EmptyState`, `ErrorState`, `OfflineState`, `Skeleton`.
- `PurchaseStateView`, `EntitlementGate`, `ContextualPaywall`.

## Interaction Rules

- Touch targets: at least 48 dp.
- Press feedback: 0.97 scale with a damped return.
- Standard screen transition: 180-220 ms.
- Sheet transition: 220-240 ms.
- Reduced motion removes transforms and number interpolation.
- Android back closes camera, sheet and modal before navigation.

## Content Rules

- All visible copy is provided through DE/EN/TR dictionaries.
- English is the fallback if no explicit or persisted locale exists.
- Metrics use tabular numbers and locale-aware units.
- Confidence, coverage and freshness live in progressive disclosure.
- No emoji or third-party brand marks as functional icons.

## Migration Rule

Compatibility aliases can remain while consumers migrate, but no new screen may introduce a raw color literal or a new alias. Each migrated screen must remove unused aliases in its ownership area.
