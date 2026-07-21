# Kryvio V25 post-login audit

1. Mobile navigation hides Coach inside “More” and gives the central quick-action button more importance than a primary product tab.
2. The splash screen reappears per session and delays access to the daily action.
3. Reward toasts can surface XP as unsolicited popups, conflicting with the calm premium direction.
4. The mobile app header spends scarce space on level/plan status instead of the current task.
5. Dashboard repeats nutrition and recovery signals across multiple similarly weighted cards.
6. Dashboard adaptive-calorie detail is always expanded instead of progressively disclosed.
7. Dashboard’s next action competes with a large calorie ring rather than dominating the first viewport.
8. Wallet and challenges are visually heavier than their role in the daily loop.
9. Food gives adaptive-calorie internals a full card before the core logging actions.
10. AI Food Scan is only one of five small equal actions, despite being a flagship workflow.
11. Starter food suggestions save immediately without a review/confirmation step.
12. Search results also save immediately, making accidental logging too easy.
13. AI Scan errors explain failure but do not provide manual or barcode recovery actions.
14. Training starts from a generic chooser instead of presenting the recommended starter plan directly.
15. Workout mode renders every exercise at once, producing a long form instead of focused set-by-set flow.
16. Workout mode has a rest timer but no elapsed workout timer or exercise navigation.
17. Workout completion immediately exits without a calm summary/confirmation state.
18. Coach quick prompts generate text but do not route directly into Food, Training or Recovery actions.
19. Devices can be toggled into a “Live” state even when only a partner API or native bridge is prepared.
20. Premium uses five feature cards plus plan cards and technical Stripe copy, creating more information rather than clearer value.
21. Settings exposes Creator unlock UI to normal users, which feels like internal tooling.
22. Several new post-login labels are hardcoded and bypass the existing locale dictionary.
23. The local no-Supabase state blocks post-login visual QA behind SetupGate.
24. Desktop uses many equal glass cards, creating an admin-dashboard rhythm instead of a focused coaching surface.

Implementation focus: stabilize the five-tab app shell, compress Today, elevate AI Scan, require food confirmation, deepen focused workout mode, make Coach actionable, make device states honest, simplify Premium, and hide internal settings.
