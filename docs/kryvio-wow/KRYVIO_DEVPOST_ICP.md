# Kryvio Devpost ICP and Positioning

Status: product-positioning draft for owner review. Market and pricing claims
below are hypotheses unless linked to a first-party product source.

## Primary ideal customer

Kryvio is for adults who already care about fitness and collect some mix of
food, workout, body or recovery data, but still have to interpret each product
separately before deciding what to do next.

The strongest initial profile is a consistent recreational lifter or hybrid
trainee who trains three to five times per week, tracks nutrition at least part
of the week, and repeatedly asks:

- What should I eat today?
- Should I train hard today?
- Should I progress this exercise?
- Am I recovering well enough for the planned session?
- Am I doing too much?
- Why am I plateauing?
- What should I actually change?

This is deliberately narrower than "everyone interested in health."

## Pain and trigger moment

The user does not lack data. The user lacks a trustworthy decision across data
sources. The trigger is usually a conflicting day: recovery feels uncertain,
the planned workout is demanding, protein is still low, or performance has
stalled. Existing tools show useful facts, but the user still assembles the
decision manually.

## Desired outcome

The user opens one product and immediately understands:

1. the most useful next action;
2. why that action is recommended;
3. which evidence was and was not used;
4. what Kryvio proposes to change;
5. that no permanent adaptation happens without confirmation.

## Current alternatives and their documented focus

This is a positioning framework, not a superiority claim.

| Product/category | Documented primary strength | Decision-loop boundary relevant to Kryvio |
| --- | --- | --- |
| MacroFactor | nutrition expenditure estimation and weekly calorie/macro check-ins based on weight and intake | strong adaptive nutrition focus; Kryvio's intended loop also includes training, recovery and body context |
| MyFitnessPal | broad food/exercise logging, diary, barcode and Premium Meal Scan | strong logging breadth; Kryvio centers a cross-domain daily decision rather than the diary alone |
| Hevy | workout logging, progress analysis, routines and social fitness | strong training log; Kryvio connects exercise progression with recovery, body and nutrition evidence |
| WHOOP | wearable-driven recovery, sleep, strain and personalized coaching | strong sensor/recovery context; Kryvio is designed to also own food and strength-session actions |
| Cal AI | photo-, barcode- and description-based calorie tracking | fast meal capture; Kryvio treats Food Scan as an input, not the premium outcome |
| Generic AI fitness coaches | conversational advice | Kryvio binds explanations and actions to canonical Product Truth, confirmation and reversible server-side contracts |

First-party references:

- [MacroFactor check-ins](https://help.macrofactorapp.com/en/articles/247-introduction-to-check-ins-and-coaching-modules)
- [MacroFactor expenditure modifiers](https://help.macrofactorapp.com/en/articles/274-expenditure-modifiers)
- [MyFitnessPal free features](https://support.myfitnesspal.com/hc/en-us/articles/15457546881805-What-is-included-in-the-free-version)
- [MyFitnessPal Meal Scan](https://support.myfitnesspal.com/hc/en-us/articles/360045761612-Meal-Scan-FAQ)
- [Hevy features](https://www.hevyapp.com/features/)
- [WHOOP Recovery](https://www.whoop.com/us/en/recovery/)
- [Cal AI product page](https://www.calai.app/)

## Kryvio differentiator

Kryvio's differentiator is the connected decision loop:

`data -> Product Truth -> bounded decision -> evidence -> user confirmation -> outcome -> personal learning`

The differentiator is not that every individual tracker exists. It is that the
same recommendation, readiness, confidence and evidence can drive Today,
Training, Recovery and Coach without becoming four contradictory opinions.

## Positioning hierarchy

1. **Hook:** Kryvio removes the guesswork from getting in shape.
2. **Value proposition:** Kryvio turns your training, nutrition, recovery and
   health data into one clear, adaptive next action.
3. **Proof:** one canonical daily decision; confirm-first reversible
   adaptations; account-bound offline durability.
4. **Technical differentiator:** server-authoritative Product Truth keeps
   decision, explanation and action versions consistent across the product.
5. **Trust statement:** Kryvio shows missing evidence and confidence, makes no
   medical diagnosis, and never applies a permanent plan change silently.

## Hook variants

1. **Recommended:** You track everything. Kryvio tells you what to do next.
2. Fitness apps give you data. Kryvio gives you a decision.
3. Stop guessing whether to train harder, eat differently or recover.
4. One day, one decision, and the evidence behind it.
5. Your fitness data should reduce uncertainty, not create another dashboard.

## Hypotheses to validate

### Willingness to pay

**Hypothesis:** users who already pay for separate nutrition, training or
recovery products may pay for Ultra when it demonstrably reduces daily
interpretation work. This must be validated; current target prices are not
evidence of willingness to pay.

### Retention

**Hypothesis:** retention will be driven by repeated high-trust moments: a
useful Morning Briefing, a confirmed progression proposal, an honest missing-
data explanation, and a weekly review that changes the next action. Feature
count alone is not the retention mechanism.

### Activation

**Hypothesis:** the first value moment occurs when a user sees one decision that
correctly combines at least two domains and can explain the evidence. A scan or
chat response alone is not sufficient activation for Ultra.

## Research questions

- Does the daily decision reduce planning time without feeling controlling?
- Which evidence makes a user trust or reject a progression proposal?
- Is missing-data honesty understood as quality rather than failure?
- Which user segment can provide enough consistent data for personalization?
- Does a weekly review create return behavior beyond ordinary logging?
