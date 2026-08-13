# Kryvio Devpost Media Manifest

Status date: 2026-08-13

Repository policy: media files remain outside Git.
External storage: owner-controlled media package outside Git.

Eight fresh screenshots, one thumbnail and two silent review-draft videos were
created from the frozen Mobile QA build and the synthetic Alex Preview fixture.
None is uploaded or owner-approved. Raw captures retain the Preview marker in
private storage; public candidates are deterministic crops that remove only the
environment header.

## Screenshots

| Filename | Source/state | Locale | Dimensions | Bytes | SHA-256 | Privacy | Copyright | Approval |
| --- | --- | --- | --- | ---: | --- | --- | --- | --- |
| `01-today-decision.png` | Mobile QA / Today | EN | 390x694 | 32,729 | `6CC5F172920BF0145F0490A4A61553CBECDE7CA2E2E4AB0DAE5E96F2F1D068F9` | PASS | Product UI | OWNER REVIEW |
| `02-training-progression.png` | Mobile QA / current proposal | EN | 390x779 | 31,708 | `6AD531C7298497CE5EF4A0197E17F2707D86E0DD7B518DA864A612689ED9D68C` | PASS | Product UI | OWNER REVIEW |
| `03-training-evidence-diff.png` | Mobile QA / confirmable diff | EN | 390x779 | 29,181 | `E520816B12F34485D34A4393F82542651EFC59CA271EF858BF3D9B663312CA85` | PASS | Product UI | OWNER REVIEW |
| `04-recovery.png` | Mobile QA / missing-HRV state | EN | 390x779 | 34,558 | `1284349D913569501D7D4822E7EFCC7FCED358EF0B29BC51382BB25031B4A0BF` | PASS | Product UI | OWNER REVIEW |
| `05-food-scan-review.png` | Mobile QA / real provider review | EN | 390x779 | 47,813 | `230A3ECD59D75C8912A2F9AC3C6A669ED3C9D1350C0F430861305F187FE53208` | PASS | Product UI plus repository meal scene; license review pending | OWNER REVIEW |
| `06-coach-home.png` | Mobile QA / canonical Coach home | EN | 390x779 | 33,873 | `DC1790BDDE51960460963D9F4D84641A916F5EA51DB103AA9BE6E77715A3956F` | PASS | Product UI | OWNER REVIEW |
| `07-body-composition.png` | Mobile QA / estimate provenance | EN | 390x779 | 31,260 | `8EE50B43C296CA6459FB08FB7CC7540F24ED94BD1232BB20E5D956FBEA887BA6` | PASS | Product UI | OWNER REVIEW |
| `08-post-workout-connected-proof.png` | Mobile QA / server-confirmed progression history | EN | 390x779 | 26,077 | `DE039723262CD7020B9510C096F599E0748BAA8EAF8C7644B9831B81D6068352` | PASS | Product UI | OWNER REVIEW |

Capture source: the frozen Mobile QA web assets at a 390x844 Chrome viewport,
using the same synthetic Preview account and Product Truth as the Android QA
build. `01` removes the 150-pixel environment header; `02` through `08` remove
the 65-pixel environment strip. No pixels were generated or retouched inside
the product frame. These are browser-rendered Mobile QA candidates, not
physical-Samsung captures.

## Video exports

| Filename | Target | Duration | Codec | Audio | Bytes | SHA-256 | Privacy | Approval |
| --- | --- | --- | --- | --- | ---: | --- | --- | --- |
| `kryvio-devpost-demo-draft-80s.mp4` | 1920x1080, 16:9, 30 fps | 80.03 s | H.264 / yuv420p | None; owner voiceover required | 1,629,743 | `CE4308F1562B74CEBB22361F4AD7B4C79A38BF6D07710C465827BE2BA921A71D` | PASS | REVIEW DRAFT ONLY |
| `kryvio-devpost-demo-draft-30s.mp4` | 1920x1080, 16:9, 30 fps | 30.03 s | H.264 / yuv420p | None; owner voiceover required | 944,682 | `92F057E0AC8A6AD543427A0D309B9956EC512A7080174C83B9E8D666C8866E67` | PASS | REVIEW DRAFT ONLY |

Both drafts decode end to end without an H.264 error. They are still-image
review cuts, not final narrated demos, and do not satisfy the official audio
requirement.

## Thumbnail

| Filename | Target | Dimensions | Bytes | SHA-256 | Privacy | Copyright | Approval |
| --- | --- | --- | ---: | --- | --- | --- | --- |
| `kryvio-devpost-thumbnail.jpg` | Current Today and Recovery screenshots plus owned typography | 1280x720 | 153,032 | `31B215BED1FCDC3C13FA5B36D30458910632D668A6CA307BAA0D78A6796E76EE` | PASS | Product UI and original layout | OWNER REVIEW |

## Recording availability

- Chrome capture path: PASS using the owner-approved Chrome browser.
- Food Scan: PASS with the real Preview provider and the repository synthetic
  meal scene resized to the QA contract; the review was not saved as a meal.
- Coach home: PASS for canonical decision/readiness presentation.
- Coach generated-answer publication gate: FAIL. Two fresh provider answers
  referred to completed training, and one referred to HRV trends while the
  canonical state reported missing HRV. The private failure capture is excluded
  from this public manifest and the generated-answer shot must not be published.
- Samsung: no new physical capture in this media workblock.
- Encoder: BlueStacks-bundled FFmpeg 4.4.4 produced and decoded both H.264
  drafts; audio is intentionally absent pending owner narration.

## Final review fields

Before publication, the owner must approve every crop and caption, verify the
meal-scene publication license, record narration/captions, watch both final
exports frame by frame, close the Coach grounding mismatch, and confirm that a
post-deadline update is permitted. Media remains outside Git.
