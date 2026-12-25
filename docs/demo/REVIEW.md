# Review — BasketPay demo (2:52)

## Creative calls

- **One invoice, three units** is the film's spine: a single invoice card morphs from `$100` to `1.4313 HYPE` to `9.967512 MEGACAP`, then returns as the CTA promise. This is an original BasketPay object, not a copy of the reference's two-card “gap” composition.
- **Chaptered walkthrough (Steps 01–04)** is where the reference's pacing is most directly transferred: persistent device anchor + `STEP 0x / 04` + progress bars + one live metric/context card per step. Browser window for the payee's `/new` flow; phone frame for the client's `/pay` flow.
- **The dark world** is used once, for the sponsor primitive: “One call. Whole basket.” → `CompositeZapV3.zapIn` flow → measured proof grid → coverage table. It follows the reference's light → dark → light structure but uses BasketPay's cool blue/green palette and its own diagram/number content.
- **Honesty beat** is kept as a first-class section, not a footnote: Verified / Mock-tested / Still open cards, followed by “Proof is the product.” and “Every claim has a receipt. Every gap is labelled.”
- **Typography** uses BasketPay's own three faces: Inter for UI/body, Instrument Serif Italic for accent phrases (matching the live site's “whole basket.”), JetBrains Mono for data/terminal/URL details.
- **Storylines not built:** (B) “The swap that disappears” (before/after split screen) and (C) “Follow the money” (one continuous HYPE-coin journey). Both are recorded in `STORYLINES.md`; A was chosen because the reference is a chaptered product walkthrough and it gives the judge the actual product with receipts fastest.

## What was measured and what was only looked at

- **Measured/checked by tools:** `npx hyperframes check --json` (ok: true; 0 errors; 0 lint/runtime issues; 0 contrast warnings; 0 audio findings; 14 `text_below_floor` warnings kept); `snapshot --review` beat sheets, seam strips and phone sheets inspected; `snapshot --at` full-resolution frames at key beats inspected; live app values captured from `https://basketpay.vercel.app` in one session (`video/planning/capture-final-notes.json`).
- **Audio:** a calm American female voiceover using local Kokoro TTS (`af_heart`), rewritten with `quill` as one continuous narrative rather than per-caption lines. 15 scene-level passages (413 words, 44 sentences, 9.4 words/sentence average, longest 21 words; 0 em dashes, 0 banned hype words) are timed to the scenes with no overlaps and mixed to **−16.2 LUFS integrated, −4.5 dBFS true peak, 0 clipping** (AAC stereo 48 kHz in the final MP4). Speeds run 0.94–1.06 where a scene needed room. No music bed or SFX: HeyGen was not signed in and no cleared/local music source was configured. The voice was selected and measured, not auditioned by a human; replace with a human recording or another Kokoro voice if the tone is not right. Caption bars were removed at the user’s request; the voiceover alone carries the narration.
- **Visual QA limits:** stills cannot prove easing smoothness or playback sync; the rendered MP4 should be checked with `ffprobe` and sampled frames from the file itself (done after render; see below).

## Weakest shot and what to improve with more time

- **Weakest shot:** Step 03/04 phone state (`s07`/`s08`). The mobile capture inside the phone shows the sticky BasketPay nav bar and clips the top of the quote card because the page was scrolled to the paid receipt area. It is truthful and readable, but the phone's top edge is slightly busy. With more time: capture a clean paid-state mobile screenshot with the sticky nav hidden (or rebuild the phone screen from the actual `.pay-card` element) and animate a real scroll between connected and paid states.
- **Second:** Step 01's browser screenshot at 44–46 s has hard-cropped UI rows at the top/bottom of the scroll viewport (realistic scrolling, but some labels are cut at the browser edge). A longer viewport or a slower scroll with holds would read cleaner.
- **Third:** the proof stats cards and Step 02 leg cards use 17–24 px secondary labels; they are legible at 1080p but below HyperFrames' 28 px phone floor (kept as warnings). With more time, reduce secondary copy and bump the remaining labels to ≥28 px.
- **No real funded mainnet payment exists yet.** The mock-wallet beat is labelled persistently (amber badge + caption + amber card + footnote) and the final CTA says “Quotes simulated; no real payment broadcast yet.” Do not remove those labels until a real funded payment is broadcast and added to the receipts.

## Warnings kept on purpose

- Music is absent (no `film_silent` warning now because voiceover is present): the voiceover is intentional; add a licensed music bed before publishing if desired.
- `text_below_floor` on small card/browser/footnote labels (14 findings): these replicate real product/UI metadata; all primary headlines, body copy and captions are at or above the readable floor (captions 28 px, body 25–31 px, headlines 58–176 px). Do not shrink the main copy further.
- `[data-layout-allow-overlap]` on the hook amount stack: deliberate stacked amount layers.
- Decorative background washes carry `data-layout-ignore`.

## QA issue log (fixed)

| Severity | Where | Expected | Observed | Fix | Rechecked |
|---|---|---|---|---|---|
| P0 | s01 hook | Amount changes cleanly | `9.967512 MEGACAP` clipped at card edge; layers ghosted on top of each other | Reduced type to 80/96 px; staggered layer out/in with no overlap; scoped layer animations | Frame 0, 2.6, 4.0, 5.0, 7.3 s verified |
| P0 | s07/s08 phones | Paid UI visible; same numbers as copy | Phone showed only invoice top with old 1.4264/9.935848 values | Switched to viewport captures from one session: 1.4313 HYPE / 1.4456 cap / +34 bps / 31,124,040 / 9.967512 MEGACAP; resized phone to 372×779 to fit 390×844 shots | Frames 74 s, 92 s verified |
| P0 | s14 statement | Centred, unclipped | “Proof is the product.” started at centre and ran off the right edge | Removed absolute positioning from `.s14-b`; relative block inside flex-centred wrapper | Frame 156 s verified |
| P1 | all scene cuts | No blank flash | Every cut briefly showed empty background before elements faded in | First-frame elements now enter at opacity 1 (transform-only settles) so each cut lands on a composed frame | 14 seam strips re-inspected |
| P1 | s02 headline transition | No unreadable overlap | “Three legs / Three swaps” ghosted under “So BasketPay moves…” | Sequential out→in (no overlap); added dim + card drift during final hold | Frames 16 s, 20 s verified |
| P1 | s09 / s10 / s11 / s12 | Accent phrases use brand face | Accent `.em` spans rendered in Inter | Added scoped `.em` Instrument Serif Italic rule; rechecked widths | Frames 98 s, 110 s, 120 s, 128 s verified |
| P2 | s11 footnote | Accurate count | “All four quotes…” while 12 cases shown | Changed to “All twelve quotes…” | Frame 120 s verified |
| P2 | s02 / s15 small text | AA contrast | Gray footnotes and green values below 4.5:1 | Darkened muted/green tokens until `check` reported 0 contrast warnings | `check` contrast 0 |

## Delivery note

- **Render command:** `npx hyperframes render -o renders/basketpay-demo-2m52-vo-v3-nocaptions.mp4 --quality delivery --fps 30 --skill=hyperframes` (rendered 5m 46.8s).
- **Output verified from the file with `ffprobe`:** `172.000 s` (2:52), `1920×1080`, `30/1` fps, `5160` frames, H.264 video + AAC stereo 48 kHz audio, `25,362,996` bytes (`~24.2 MiB`). Duration is 8 s under the 3:00 cap. Audio measured by `npx hyperframes audio`: −16.2 LUFS integrated, −4.5 dBFS true peak, 0 clipping. No caption elements remain in any scene.
- **Playback QA:** visuals are unchanged apart from the removed bottom caption bars (and a slow card drift added in s03 to keep the frame alive without captions). 15 scene-level voiceover passages were generated, timed with no overlaps or overflow, mixed into `assets/voice/narration_master.wav`, and checked in the final MP4. Longest intentional silence is 2.6 s at the final scene cut; no clip exceeds its scene budget. The mock-wallet badge, historical-transfer footnote and final CTA remain present.
- **Deliverables copied to the repo:** `basketpay/docs/demo/basketpay-demo.mp4` (voiceover version), `basketpay/docs/demo/poster.png` (28 s), `basketpay/docs/demo/poster-cta.png` (168 s), `basketpay/docs/demo/REVIEW.md`.
- **Not checked / not heard:** the voiceover was measured (loudness, peaks, clipping, cue timings) but not auditioned by a human. Easing smoothness is inferred from sampled frames and the render pipeline, not watched in a player. Visuals are unchanged from the silent cut.
