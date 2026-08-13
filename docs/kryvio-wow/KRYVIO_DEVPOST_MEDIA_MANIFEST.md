# Kryvio Devpost Media Manifest

Status date: 2026-08-13

Repository policy: media remains outside Git in an owner-controlled package.
Raw Preview captures and private failure evidence are not public candidates.

## Screenshot decisions

| Filename | State | Dimensions | Bytes | SHA-256 | Decision | Reason |
| --- | --- | --- | ---: | --- | --- | --- |
| `01-today-decision.png` | Today | 390x694 | 32,729 | `6CC5F172920BF0145F0490A4A61553CBECDE7CA2E2E4AB0DAE5E96F2F1D068F9` | APPROVE FOR OWNER REVIEW | One focus, action and readiness; privacy PASS. |
| `02-training-progression.png` | Progression list | 390x779 | 31,708 | `6AD531C7298497CE5EF4A0197E17F2707D86E0DD7B518DA864A612689ED9D68C` | REPLACE | Visible value-spacing defects reduce readability. |
| `03-training-evidence-diff.png` | Confirmation diff | 390x779 | 29,181 | `E520816B12F34485D34A4393F82542651EFC59CA271EF858BF3D9B663312CA85` | APPROVE FOR OWNER REVIEW | Exact diff and confirmation boundary visible. |
| `04-recovery.png` | Missing-HRV Recovery | 390x779 | 34,558 | `1284349D913569501D7D4822E7EFCC7FCED358EF0B29BC51382BB25031B4A0BF` | APPROVE FOR OWNER REVIEW | Missing evidence remains visible. |
| `05-food-scan-review.png` | Food Scan review | 390x779 | 47,813 | `230A3ECD59D75C8912A2F9AC3C6A669ED3C9D1350C0F430861305F187FE53208` | REMOVE | Meal-image provenance is unknown. |
| `06-coach-home.png` | Canonical Coach Home | 390x779 | 33,873 | `DC1790BDDE51960460963D9F4D84641A916F5EA51DB103AA9BE6E77715A3956F` | APPROVE FOR OWNER REVIEW | Same decision/readiness as Today; no generated answer. |
| `07-body-composition.png` | Estimate provenance | 390x779 | 31,260 | `8EE50B43C296CA6459FB08FB7CC7540F24ED94BD1232BB20E5D956FBEA887BA6` | APPROVE FOR OWNER REVIEW | Optional estimate and confidence visible. |
| `08-post-workout-connected-proof.png` | Progression history | 390x779 | 26,077 | `DE039723262CD7020B9510C096F599E0748BAA8EAF8C7644B9831B81D6068352` | REPLACE | Empty dash values and spacing weaken the proof. |

Approved candidate count: **5/8**. Replace: 2. Remove: 1.

The generated-answer candidate `06b-coach-grounded-answer.png` was not
created. The bounded provider publication matrix did not fully pass.

## Review video exports

| Filename | Duration | Video | Audio | Bytes | SHA-256 | Status |
| --- | ---: | --- | --- | ---: | --- | --- |
| `kryvio-devpost-demo-owner-review-80s.mp4` | 80.03 s | H.264, yuv420p, 1920x1080, 30 fps | None | 1,345,087 | `07DFC2CF27A1AAD57D8B6DD6F4811892A0E899E630EFF453FD0DEDA78015FDF7` | SAFE SILENT OWNER-REVIEW DRAFT |
| `kryvio-devpost-demo-owner-review-30s.mp4` | 30.03 s | H.264, yuv420p, 1920x1080, 30 fps | None | 770,527 | `A3103EFBB54C96FA5CE9B63BAE079014D348D32BB18C5D6CE0CB587234BA91B5` | SAFE SILENT OWNER-REVIEW DRAFT |

Both videos decode end to end. Black-frame detection found zero segments.
Their seven source frames were visually reviewed. They omit Food Scan, the two
typography-defect screenshots and every generated Coach answer.

The older silent drafts are superseded and not publication candidates because
their sequence includes the unlicensed meal image.

## External subtitles

| Filename | Bytes | SHA-256 | Timing | Status |
| --- | ---: | --- | --- | --- |
| `kryvio-devpost-demo-80s.en.srt` | 914 | `7E888FE7BFBADF0BBCCF91A6A02727FA42A778B2C7619717DD9CF5073B2ED1AC` | 0:00-1:20 | READY FOR OWNER REVIEW |
| `kryvio-devpost-demo-30s.en.srt` | 600 | `ADE42A3DED681AE45B6247BB1570919CA5780A4E46CAF0EA8BC3B29CFFBC105C` | 0:00-0:30 | READY FOR OWNER REVIEW |

Subtitles contain no generated-answer, meal-media, medical, launch-readiness
or GPT-5.6 claim.

## Thumbnail

| Filename | Dimensions | Bytes | SHA-256 | Decision |
| --- | --- | ---: | --- | --- |
| `kryvio-devpost-thumbnail.jpg` | 1280x720 | 153,032 | `31B215BED1FCDC3C13FA5B36D30458910632D668A6CA307BAA0D78A6796E76EE` | TECHNICAL/CLAIM REVIEW PASS; OWNER APPROVAL OPEN |

The thumbnail uses current Today and Recovery product UI plus original
typography. It contains no Preview marker, third-party logo, random person,
medical claim or fabricated transformation.

## Final-media status

- Owner narration: not recorded.
- Final 80-second MP4 with AAC audio: not created.
- Final 30-second MP4 with AAC audio: not created.
- Final audio mix: not available.
- Final narrated frame-by-frame review: blocked by missing audio/export.
- Upload: not performed.
- Existing public Devpost video: remains unchanged and is not this RC1 draft.

Owner approval, narration, final audio synchronization and post-deadline
administrator permission remain mandatory.
