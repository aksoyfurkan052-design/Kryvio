# Kryvio Visual QA

## Final Samsung findings

- Five-tab navigation is clear and stable.
- Today leads with one decision, Why Today, compact plan rows and progressive signals.
- Nutrition has one macro hierarchy; scan confidence is qualitative and food actions remain one-line at 390 px.
- Training uses a structured plan builder instead of a text editor.
- Recovery handles missing HRV honestly and displays one canonical readiness range throughout.
- Coach starts with the next action, renders proposed actions before quick questions and binds responses to the asked intent.
- AI Scan and Barcode freeze review state, expose nutrient source/quality and require explicit save.

## Required matrix

- Widths: 360, 390 and 412 px.
- Small height and open keyboard.
- Android status/navigation bars and cutout.
- 200% font scale.
- DE, EN and TR.
- Reduced motion.
- Loading, empty, error and offline states.

## Pass criteria

- No clipping, ellipsis that hides a core value, overlapping CTA or hidden content.
- One dominant action per root screen.
- No raw `100% confidence` for AI/adaptive results.
- No large empty premium surfaces.
- Every missing signal has a next action when one exists.

## Captured pass evidence

Physical Samsung screenshots are stored under `output/android-quality-gate/final/`.
The 390 px-equivalent device viewport has no hidden primary CTA or broken action
label in the captured Today, Recovery, Nutrition, Scanner, review and Coach states.
The remaining 360/412, large-font and TalkBack matrix is not claimed complete.
