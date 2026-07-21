# Kryvio V24 Adaptive Need + i18n Fix

## Fixes

- Nutrition page no longer mixes German, English and selected language in the same screen.
- AppShell navigation uses translation keys.
- Nutrition actions, meal labels, macro labels and source labels are translated.
- AI Food Scan and Barcode overlay use translation keys for the visible flow.
- Settings language selector keeps the selected locale and uses translated section names.
- Nutrition now shows Adaptive Need clearly.
- Sleep, activity, stress and device source are visible in Nutrition and Dashboard.
- Device page now explains the decision behind the current calorie and macro target.
- Set completion no longer gives XP. XP stays reserved for real progress such as workout completed or first meal.

## Adaptive Need Logic

Kryvio already computes daily targets through `lib/adaptiveNutrition.ts`.
This version makes the effect visible:

- sleep adjustment
- activity adjustment
- stress / recovery adjustment
- device source
- macro strategy

The calculation uses selected connected devices. If no device is selected, Kryvio uses the profile plan as baseline.

## QA

- `npm install` passed.
- `npx tsc --noEmit` passed.
- `npm run build` compiled successfully and reached type-checking. The command timed out in the sandbox after successful compilation.
