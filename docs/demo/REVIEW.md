# Review: BasketPay demo v2 (2:53)

New cut. Replaces the first 15-scene demo with a nine-scene film: dark spec-ad hook, four-card explainer carousel, live-app teaching walkthrough, verification, proof, labelled limits, and one call to action. Same calm American female voiceover direction, no caption bars. The first cut stays in git history and in `video/basketpay-demo/`.

## Creative calls

- **One spine:** "Invoice in dollars. Paid in HYPE. The basket is three swaps away." flips to "Get paid in a whole basket." Then every walkthrough beat uses the same $100 MEGACAP example, ending with "9.994124 MEGACAP" in the pay receipt. One invoice, three units: dollars, HYPE, shares.
- **Spec-ad hook (0:00 to 0:20):** a dark beat builds the invoice, the client's HYPE and the three swap legs, then cross-fades to the light brand promise with the landing-page shot and five infrastructure chips. "The basket is three swaps away" is the line the rest of the film answers.
- **Carousel explainer (0:20 to 0:46):** four sliding cards, one per move: invoice fixes shares, one signature to CompositeZapV3, zap buys every leg then mints, settlement as ERC-20 in the wallet. A moving infrastructure ticker keeps the names on screen. Progress bars and an index counter mark the chapter.
- **Teaching walkthrough (0:46 to 1:42):** three real screen recordings of `https://basketpay.vercel.app`, cut from one 43 s session: landing quote, create link (including the QR and payment link confirmation), and the pay page with the injected wallet. Each scene has the same grammar: a numbered pill at top left (`01 / 04`, `02 / 04`, `03 / 04`), a left callout that changes with the lesson, and a right context card. The pay scene carries a persistent amber `MOCK-WALLET UI TEST · NO FUNDS MOVED` badge.
- **Verification (1:42 to 2:00):** a magnified crop of the paid state from the mock-wallet test beside a `GET /api/status` terminal response. A footnote says the response is a real historical Elysium transfer used to test the endpoint, not a BasketPay payment.
- **Proof (2:00 to 2:23):** dark proof grid on the frozen 24 Dec 2026 run, with the 12/12, 28.5 bps, 55 bps and 0 contracts cards up front; second row adds 47/47 coverage, 10/10 refusals and the $100 cost-by-flagship bars. A closing line states all quotes are simulations and nothing was broadcast.
- **Limits and statement (2:23 to 2:40):** Verified / Mock-tested / Still open cards, then "Every claim has a receipt. Every gap is labelled. Proof is the product."
- **CTA (2:40 to 2:53):** one URL pill (`basketpay.vercel.app`), four chips, two links (`/demo`, `/new`), the GitHub repo, and a disclaimer that quotes are simulated, wallet checkout is mock-tested, and no real payment has been broadcast yet.
- **Typography:** Inter for UI and body, Instrument Serif Italic for accent phrases, JetBrains Mono for data, URLs and terminal text. The palette is BasketPay's own: near-black, off-white, blue and green washes, amber for mock labels.
- **Voiceover:** Kokoro `af_heart`, nine continuous passages, one per scene, speed 1.0. Written to Quill rules: problem first, specifics, labels, one call to action, no em dashes, no hype words.

## What was checked

- **HyperFrames check:** `npx --yes hyperframes check --json` returned `ok: true` from fresh analysis after the final edits. Findings: lint 0, runtime 0, contrast 0, audio 0. Layout: 30 info-only findings (26 `canvas_overflow` from the sliding carousel strip, 2 `container_overflow`, 2 `panel_out_of_canvas`). Craft: 9 `text_below_floor` warnings and 7 `hold_unverified` warnings, both kept on purpose.
- **Snapshots inspected:** review beat sheets, seam strips and phone sheets at 19.5 s, 46 s, 61.9 s, 79.3 s, 102.3 s, 120.3 s, 142.8 s and 160.3 s. Full-resolution frames inspected at 0, 2, 4, 14, 22, 33, 39, 50, 57, 66, 72, 82, 88, 95, 106, 112, 118, 121, 133, 141, 143, 148, 151, 155, 161, 165 and 172.5 s. Actual MP4 frames extracted at 143, 148, 151, 153, 155, 158, 160, 161, 165, 172 s and at each scene cut to confirm timing and first frames.
- **Final file, measured with `ffprobe` and `ffmpeg`:** 172.833 s (2:53), 1920×1080, 30 fps, 5185 frames, H.264 video plus AAC stereo 48 kHz audio, 24,897,188 bytes (23.7 MiB). Under the three-minute cap by 7.2 s.
- **Loudness:** integrated -16.2 LUFS, loudness range 3.1 LU, true peak -4.4 dBFS, 0 clipping (EBU R128 via `ffmpeg ebur128=peak=true`). `volumedetect` reports mean -19.7 dB and max -4.4 dB. `silencedetect` at -45 dB for 2 s found no silence gaps, so the voiceover covers every scene without dead air.
- **Script Roll-up:** 9 passages, 443 words, 41 sentences, 10.8 words per sentence on average, longest 24 words, 0 em dashes, 0 banned hype words. Cue overlaps: none. Every passage ends before its scene cut.
- **Content labels present in the render:** amber mock-wallet badge on the entire pay walkthrough; "mock test" in the carousel's settlement card; "Paid state from the mock-wallet UI test" caption; "Real historical Elysium transfer ... not a BasketPay payment" footnote; "All twelve quotes are eth_call simulations. No funds moved. No transaction was broadcast."; "Still open" card; final disclaimer. No fake live dots: the landing-page recording is the real app; the page recording is labelled "LIVE APP · 1920×1080".

## QA issue log (fixed during this build)

| Severity | Where | Problem | Fix | Rechecked |
|---|---|---|---|---|
| P0 | s01 open | Frame 0 was nearly empty; headline faded in from zero | Headline visible at frame 0 with a transform settle; invoice, HYPE, legs and swap count arrive earlier | Frame 0 and 2 s PNGs |
| P0 | s02 carousel | Slide index numbers 02 to 04 were absolutely positioned over the progress bars (04 / 04 overlapped a blue bar) | Wrapped the numbers in a fixed-width `.s02-num` box before the bars | 39 s PNG |
| P0 | s02 carousel | Base wash classes used the full scene id, so GSAP reported missing targets | Generate base classes from the scene prefix (`s01`, `s02` ...) and pass the prefix to `baseCss` | Check runtime 0 warnings |
| P1 | s02 carousel | Initial JS targeted `card1..card4` while cards are `card0..card3`; duplicate row tweens | Rewrote the slide function over indices 0 to 3 with one set of inner entrances | 22, 26, 31, 39 s PNGs |
| P1 | s04 create | Recording started mid-scroll, so clipped page text showed above and beside the sticky nav | Added two matching background strips over the top 22 px and the left strip beside the nav | 66, 72 s PNGs |
| P1 | s05 pay | Amber mock badge sat on top of the app wordmark and the invoice card corner | Moved badge to top 146 px and reduced font and padding so it ends left of the invoice card | 82, 94 s PNGs |
| P1 | s06 verify | Full 16:9 screenshot inside the 880×470 panel rendered the app at about 458 px wide, leaving large empty margins | Cropped the real paid-state region to `assets/shots/pay-success-crop.png` and centred it at 712 px wide in the panel | 106, 112, 118 s PNGs |
| P1 | s07, s08, s09 | First frames after cuts showed heading only while cards faded from zero | Switched to transform-only entrances for first-frame elements (opacity stays 1) | Cut frames at 120.36, 142.86, 160.36 s |
| P1 | audio | `index.html` pointed at a narration master that did not exist yet | Mixed the nine scene WAVs into `assets/voice/narration_master.wav` with the scene starts and loudness normalisation | Check audio 0, final file loudness |
| P2 | tags | Small blue tag text on white measured 4.02:1 | Darkened tag blue to `#005FCC` | Check contrast 0 |
| P2 | s01 light | `.s01-light` was hidden by `tl.set` at time 0, which lint flags because a paused timeline does not apply zero-duration sets at 0 | Set initial opacity in CSS and fade the layer in on the timeline | Check lint 0 |

## Warnings kept on purpose

- **`text_below_floor` (9 findings):** secondary labels at 13 to 27 px live inside real app captures, carousel meta lines, chip labels and footnotes. The floor is 28 px for phone readability. Primary headlines, body copy and the narration are above it. Raising every small label would mean rewriting the live app screenshots or cutting the ticker. Kept, because the alternative loses the real-capture quality.
- **`hold_unverified` (7 findings):** intentional holds while the narrator finishes a point (for example the proof top row while its numbers are read, and the final CTA). Text does not change, and no dead stretch is longer than the 3 s craft limit.
- **`canvas_overflow` and `container_overflow` (info only):** the carousel strip is wider than the stage by design and is clipped by `.s02-stage` with `overflow: hidden`. No visible content leaves the 1920×1080 canvas.
- **No music bed:** no cleared track is available in this environment. The voiceover is mixed and complete; adding music later is optional.
- **Voice not auditioned by a human:** the voice was measured (loudness, peaks, no clipping, cue fit) and the script was checked for flow, but no person has listened in a player. If the tone reads as too even, regenerate the nine passages with another Kokoro voice or a human read.

## Weakest shots and what to improve with more time

- **s07 proof opening (2:00 to 2:10):** the top row holds alone for about eight seconds before the second row enters while the narrator reads the first set of numbers. The bottom half of the dark frame is empty during that read. It is calm, not broken, but a third content layer (a small source line or a mini grid of the 12 cases) would fill it.
- **s01 frame 0 (0:00):** the right half is intentionally empty until the invoice card enters at 0.55 s. It works as a title card, though a poster crop taken at 0 s would feel sparse. Posters are taken at 14 s and 168 s.
- **s04 opening (1:02):** the recording begins scrolled into the form. The two mask strips hide clipped text near the sticky nav, but the page's own "Create a payment link" heading is never shown in that take. A slower scroll from the top would add context at the cost of runtime.
- **Proof and pay page secondary labels:** some 13 to 19 px text inside the real app capture and the proof card sublines will read as small on a phone even at 1080p. The narration and the left callout cards carry the same facts in larger type on purpose.
- **No real funded payment yet:** the mock-wallet badge, the verify footnote and the final CTA all say so. Do not remove those labels until a funded mainnet transaction exists and is added to the receipts.

## Delivery

- **Render command:** `npx --yes hyperframes render -o renders/basketpay-demo-v2-specad.mp4 --quality delivery --fps 30 --skill=hyperframes` (12 min 56 s, hardware GPU).
- **Project:** `video/basketpay-demo-v2/` (generated by `node build.mjs`; nine compositions plus indexed narration).
- **Files copied to the repo:** `docs/demo/basketpay-demo.mp4` (24,897,188 bytes), `docs/demo/poster.png` (frame at 14 s), `docs/demo/poster-cta.png` (frame at 168 s), `docs/demo/EXPLANATION.md`, `docs/demo/VOICEOVER.md`, `docs/demo/REVIEW.md`.
- **Cleanup:** the earlier 15-scene cut remains in `video/basketpay-demo/` and in git history. It is no longer linked from the README or submission answers.
