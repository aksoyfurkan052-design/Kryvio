# Kryvio Devpost Shot List

Status: production plan; final public-safe captures remain open.

## Video shots

| ID | Duration | Screen/state | Language/fixture | Action and capture | Transition/crop | Caption | Backup |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| S1 | 5 s | Today, `clean-start` | EN / `kryvio-devpost-en-v1` | 60 fps portrait; open to focus | direct cut; crop status bar | `One clear next action` | static clean Today |
| S2 | 7 s | Today Evidence | EN / `clean-start` | tap Why and hold evidence | sheet reveal; keep title/confidence | `Decision and evidence stay version-aligned` | Evidence still |
| S3 | 12 s | Training, `progression-ready` | EN / same account | tap Review, show diff, confirm once | detail push/sheet; full CTA visible | `Preview. Confirm. Undo.` | stop at proposal |
| S4 | 8 s | Recovery, `missing-hrv` | EN / same account | root-tab tap, open Why Today | root crossfade; include missing row | `Missing data stays missing` | Recovery still |
| S5 | 6 s | Body summary | EN / same account | open disclosure; no new complaint | detail push; crop to summary | `Context, not diagnosis` | Body still |
| S6 | 10 s | Nutrition/Food Scan, `nutrition-gap` | EN / same account | open scan review, edit grams | root tab then result; keep review cue | `AI-assisted, user-reviewed` | manual search |
| S7 | 8 s | Coach | EN / same account | direct-send canonical question | root tab, structured reveal | `Same Product Truth` | canonical Evidence sheet |
| S8 | 8 s | technical proof | EN / RC manifest | screen-capture source/test proof | clean cut; no terminal secrets | `1085 tests across web and Android` | RC manifest still |
| S9 | 5 s | Today, `post-apply` | EN / same account | return to updated state | direct product transition | `Less uncertainty. Full control.` | original Today |

## Required screenshots

Capture at one identical 390 px logical-width Android viewport or an equivalent
clean device frame. Provide 1440x2560 or higher exports for store reuse.

| ID | Screen/state | Required visible proof |
| --- | --- | --- |
| P1 | Today | one focus, one action, compact readiness and plan start |
| P2 | Progression proposal | exercise, evidence, before/after diff, confirm |
| P3 | Recovery | meaning-first meter and missing HRV state |
| P4 | Food Scan review | component list, editable grams, confidence/review cue |
| P5 | Coach | direct answer, evidence and confirmable action |
| P6 | Body Composition | synthetic current values, unavailable value shown honestly |
| P7 | Post-workout adaptation | actual outcome and next bounded proposal or honest no-change state |
| P8 | Membership, optional | Free/Pro/Ultra outcome hierarchy, provider-price-safe presentation |

Optional ninth image: compact Morning Briefing with only real preparation
steps. Do not use a long artificial loading sequence.

## Capture configuration

- Language: English for the Devpost primary set.
- Theme: current Kryvio dark theme.
- Font scale: 1.0 for primary media; separately retain 1.3/1.5 QA evidence.
- Motion: normal for video, Reduced Motion verified separately.
- Account: synthetic, non-owner Preview fixture.
- Network: stable; cache warmed; provider result rehearsed once.
- Device status: Do Not Disturb, no personal notification icons, no personal
  browser account, no cable/debug banner in crop.
- Labels: no `PREVIEW`, `QA`, fixture ID or Test Clock in public media.

## Cropping and composition

- Keep the entire primary action visible.
- Do not crop out missing-data or confidence context that qualifies a claim.
- Avoid status-bar content; use a neutral owned device frame only if licensed.
- Do not place UI cards inside decorative marketing cards.
- Use one short caption per image; captions must state a demonstrated behavior.
- Do not show empty training setup, current owner account, debug routes, raw
  logs, database dashboards or DevTools in product screenshots.

## Current asset disposition

| Asset/state | Decision | Reason |
| --- | --- | --- |
| Product-owned meal photo | READY after final crop and provider rehearsal | clearly shows the scanned meal |
| Current app icon/wordmark | READY | product-owned identity |
| Existing internal Samsung captures | DO NOT PUBLISH | Preview labels/status-bar notifications |
| `/demo` synthetic route | OPTIONAL orientation only | non-persistent and not backend evidence |
| Current empty Training setup | DO NOT SHOW | does not demonstrate the intended decision loop |
| Raw ADB/UI XML/logcat | DO NOT SHOW | technical/private-risk evidence |
| Body selector and composition visuals | READY after synthetic-data crop | core body context is legible without illustration replacement |
| Recovery meter and evidence rows | READY | meaning-first state and missing-data honesty are visible |
| Coach structured response | READY after provider rehearsal | demonstrates canonical explanation rather than generic chat |
| Navigation/Lucide icons | READY | one consistent icon system |
| Supplement icons | OPTIONAL | not part of the canonical 80-second story |
| Empty states | DO NOT SHOW in hero pack | honest product states, but weak demo proof |

## Demo-path motion audit

| Motion | Decision |
| --- | --- |
| Today entrance | READY; brief opacity/transform only |
| Root-tab transition | READY; atomic state and Reduced Motion path tested |
| Evidence/proposal sheet | READY; focus and Back behavior retained |
| Confirm feedback | READY if it reflects a real completed mutation |
| Recovery meter | READY; no fake score or permanent glow |
| Food Scan processing | READY only for real provider phases; no fake percent |
| Coach response reveal | READY only for real provider result; keep context visible |

## Final media gate

- [ ] All primary screenshots use the same exact build and fixture.
- [ ] No private or Health-identifying content appears frame by frame.
- [ ] No visible state contradicts narration.
- [ ] Food Scan and Coach provider paths were rehearsed immediately before take.
- [ ] Video is public on YouTube, signed-out playback works, audio works and
      duration is below three minutes.
- [ ] Owner approved screenshots, captions, title, description and thumbnail.
