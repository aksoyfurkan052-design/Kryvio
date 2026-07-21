# V28 Design QA

## Comparison

- Source visual target: `public/product-scenes/today-titanium.png`
- Implementation screenshot: `../artifacts/v28-entry-audit/03-landing-after-desktop.png`
- Viewport: 1440 x 900
- State: signed out, Daily Decision not yet opened
- Mobile implementation screenshots: `../artifacts/v28-entry-audit/02-login-after-mobile.png`, `../artifacts/v28-entry-audit/04-register-after-mobile.png`

The source and implementation were reviewed together in one visual comparison. Both use the same graphite background, warm titanium primary action, white hierarchy, thin rules, restrained green status, 8px-or-less radii, and unframed product-first composition.

## Findings

1. The first landing version pushed the Daily Decision below the 900px fold. Hero spacing, display size, and scene height were reduced so the complete scene and the next-section rule are visible.
2. The mobile registration screenshot initially appeared cropped after a stale viewport session. A fresh 390 x 844 capture and DOM bounds check confirmed `scrollWidth <= clientWidth`; headline, language selector, fields, CTA, and legal copy fit without horizontal overflow.
3. Login and registration have visible labels, correct autocomplete values, a password reveal control, clear active mode, and no consent overlap when PostHog is absent.
4. The landing contains one interactive product scene and no embedded Decision, Food Scan, or Workout screenshots.
5. Motion remains within 200ms and the global reduced-motion rule remains active.

## Patches Applied

- Compacted the landing hero and Daily Decision scene.
- Replaced the fixed no-key consent banner with a configuration-gated, space-reserving banner.
- Top-aligned and scroll-enabled the shared mobile auth surface.
- Added dedicated recovery, confirmation, callback, pending, and password-update states.

final result: passed

---

# V46 Icon System QA

## Comparison

- Source visual target: `C:/Users/aksoy/Downloads/ChatGPT Image 16. Juli 2026, 10_25_34.png`
- Android nutrition: `artifacts/v46-icon-qa/android-nutrition4.png`
- Android micronutrients: `artifacts/v46-icon-qa/android-micros-expanded.png`
- Asset contact sheets: `artifacts/v46-icon-qa/nutrients-contact-sheet.png`, `artifacts/v46-icon-qa/modules-contact-sheet.png`
- Device: Samsung SM-S931B, native Capacitor build

The preferred source and the real Android rendering were reviewed together. Both use a graphite canvas, brushed silver forms, restrained cyan edge light, high-contrast silhouettes, and no loud multicolor decoration.

## Findings

1. Zinc reads as immune protection through a shield and mineral crystal.
2. Magnesium reads as neural support through a brain and signal path.
3. Omega-3 reads as fish oil through a fish, wave, and droplet.
4. Calcium, potassium, iron, vitamin D, and vitamin B12 remain distinguishable at the 22px list size.
5. Nutrition, training, recovery, and coach stay recognizable in the 25px bottom navigation without changing its dimensions.
6. A generic recovery fallback was visible on the weight card; it was replaced with a dedicated scale glyph.
7. Transparent lossless WebP assets render in both the Next.js public directory and the bundled Android assets.

final result: passed
