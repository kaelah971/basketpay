# Rubric and Judging Map — Montra Holidays 2026, Composites track

- **Project:** BasketPay — "Get paid in a whole basket."
- **Event rules URL:** https://montramarkets.xyz/holidays and https://composites.montramarkets.xyz/competition
- **Submission deadline:** Fri 25 Dec 2026, 00:00 UTC (01:00 CET). Entry via the 4-step form on the competition page.
- **Judging format:** judged (not a formula) by the Montra team; no public weight table. The published brief is one sentence: **"the most interesting real use of composites."** Judged at the end of the holidays.
- **Prize:** part of a $5,000 pool in mYIELD (individual split not published). One place per wallet per track; the same wallet can also place in Trade/Launch.
- **Track:** Composites ($5,000; 19 projects entered at recon, 24 Dec ~18:00 UTC).
- **Team:** solo builder + AI agent; user's accounts used only for deploy/repo; nothing submitted without the user's approval.

## Scoring criteria (reconstructed from the published brief, rules and docs)

Because Montra publishes no scoring table, the criteria below are what "most interesting real use" decomposes into for this stack, and where each is answered.

| Criterion | Weight or scoring rule | What the judge is really asking | Our artefact that proves it | File or link | Status |
| --- | --- | --- | --- | --- | --- |
| Real use | Core of the brief | "Would a real person actually do this, or is it a demo?" | A freelancer can send a link today; the client pays HYPE and the payee receives basket shares directly. Complete invoice → create → pay → redeem flow with live mainnet quotes and a working wallet checkout. | Live: https://basketpay-kaelah-s-projects.vercel.app/download · `src/pages/*`, `api/quote.js` | Proven (simulated end-to-end on mainnet state); real wallet payment `planned` |
| Interesting | Core of the brief | "Is this a use of composites nobody else is doing, or another dashboard/router?" | Only payments/invoicing entry among the visible entries (Dowser vault, Loom X-ray, Sky/Sextant router, Sentinel router/keeper, LVR Lab, Ziz analytics). Turns `zapIn(to = payee)` into a payment rail: payer pays HYPE, payee gets the basket. | `TRACKS.md` §competition, `WINNERS-TEARDOWN.md` | Proven by scan of public repos (not exhaustive among 19) |
| Composites load-bearing | Core of the brief | "Remove composites — does it still work?" | Remove the composite or the zap's arbitrary recipient and nothing settles: no basket token to mint, no direct delivery to the payee. Written counterfactual in `SPONSOR-STACK.md`. | `SPONSOR-STACK.md` "Why only this sponsor" | Proven |
| Uses real Montra primitives | Core (the track is the sponsor's new product) | "Did they use our contracts, not a mock?" | Every quote: `factory.isComposite`, composite `assets()`, `previewMint()`, `CompositeZapV3.zapIn` simulation and bounded re-simulation, official registry addresses; API only for routes/prices. 12/12 flagship simulations. | `evidence/receipts/quotes-summary.json`, `lib/montra.js` | Proven (simulated) |
| Execution quality | Common criterion | "Does it work, is it safe against bad input, is the UI usable?" | 10/10 adversarial checks; fail-closed on zero shares, non-composite, zero recipient, missing route, missing leg, bound violation; 0 console errors, no mobile overflow; 4-click judge path; MIT code. | `evidence/receipts/adversarial.json`, `docs/screens/`, `scripts/check-quotes.mjs` | Proven |
| Honesty | Common criterion; praised in sponsor recaps | "Are claims bounded and failures published?" | Frozen protocol written before the run; thresholds; forward pass; pre-fix sweep failures kept on disk; simulated vs real labelled everywhere; limitations and open issues listed. | `PROTOCOL.md`, `LIMITATIONS.md`, `DEVLOG.md`, pre-fix receipts | Proven |
| Craft / presentation | Common criterion | "Can a judge get it in 15 seconds?" | Headline "Get paid in a whole basket."; live quote widget above the fold; pay page with invoice + live quote + wallet; proof table; demo script. | Live site, `README.md`, `docs/screens/` | Proven |
| Technical depth / future contribution | Common criterion | "Is there something reusable here for the ecosystem?" | Open quote engine `lib/montra.js` (exact `zapIn` call builder with quotes/bounds); docs/live discrepancy reported; reward-leg failure diagnosed with receipts. | `lib/montra.js`, `SPONSOR-STACK.md` gaps, `DEVLOG.md` | Partial: discrepancy recorded, not yet sent to Montra |
| Business case / viability | Only if the judge cares | "Could this be a real product?" | 0% fee; payer needs only HYPE; payee holds a redeemable basket; future fee/paid invoice features are not built. No user demand measured. | `README.md` § business, `DEMAND-RESEARCH.md` | Honest: unproven demand |

## Exact numbers to report (all from `evidence/claims.json`)

- [ ] **12/12** bounded `zapIn` simulations succeeded: 4 flagship baskets × $25/$100/$500, live Elysium state, 24 Dec 2026 ~19:02 UTC.
- [ ] **28.5 bps** median all-in cost over redeem value on a $100 invoice (4 flagships); **55 bps** worst (MEGACAP); **−3 to +77 bps** across all 12 size/basket cases. Before gas.
- [ ] **Coverage sweep** (post-fix): see `sweep-summary.json`; all failures published.
- [ ] **10/10** adversarial checks passed.
- [ ] **0 new contracts, 0 approvals, 1 wallet signature** for a HYPE payment (architecture fact; see `README.md`).
- [ ] Ecosystem context: **53 composites, 52 priced, 32 unique holders, $33.6k held** (of which Montra's 4 hold $32.9k); **9 tokens** launched quoted in composites, all $0 24h volume (`ecosystem-snapshot.json`, 24 Dec 2026).
- [ ] Engine latency median 2.44 s, max 2.76 s per quote (same quote receipts).

## Hard compliance requirements (Composites track)

- [x] One entry form (4 steps): project name + description + token status; how it uses composites + what makes it interesting; up to 4 links; Telegram handle required; optional other contact. Draft answers in `SUBMISSION-ANSWERS.md`; not yet sent.
- [x] "Is it a token?" → **Not a token** (an app / integration).
- [x] "Does it also use Elysium's precompiles?" → **No**.
- [x] Links (max 4): live site, GitHub repo, README/proof, X/demo (choose the strongest 4).
- [ ] Telegram handle — needed from the user at submission.
- [x] Public repo with licence (MIT) and no secrets: https://github.com/kaelah971/basketpay. `.env` not used; `.env.example` not needed.
- [x] Live URL works in an incognito-style headless browser with no login: https://basketpay.vercel.app (Vercel SSO protection disabled 24 Dec; verified 200).
- [ ] Required X post? **Not required by the published rules** for the Composites track (the "What counts" rules and the 4-step entry form list none). Draft launch post in `LAUNCH.md` is optional reach.
- [x] Demo video built (not required by the form): 2:53 narrated cut at `docs/demo/basketpay-demo.mp4`, with explanation in `docs/demo/EXPLANATION.md`; ready as optional link 4.
- [x] Multiple-submission rules: one entry here; same wallet can also place in Trade/Launch (not pursued; deadline too close).
- [x] Deadline confirmed in UTC and local: extended by 1 week to Fri 1 Jan 2027, 00:00 UTC = 01:00 CET.
- [x] Original work; third-party data attributed (Montra Public API, Elysium RPC); not affiliated with Montra (disclosed).

## Past scores and judge feedback

No public scores or feedback exist yet for this event (judging happens at the end of the holidays). The only published signal is the brief itself: "most interesting real use of composites". Our own reading is in `WINNERS-TEARDOWN.md` (teardown of the visible competing entries, not winners).

## Judge simulation results (run 24 Dec, evening)

| Persona | Question that worried the judge | Gap | Fixed? |
| --- | --- | --- | --- |
| Rushed judge | "What is it in 10 seconds, and is it real?" | Landing page headline is clear; proof is far down the page — but nav has "Proof" and README top has the proof table + links. Pay page shows live numbers without a wallet. | Yes: proof link in nav, proof strip on home, 4-click path at README top |
| Skeptic judge | "Did any of this actually run, or is it all mocked? Where is the real payment?" | Nothing was broadcast; all quotes are `eth_call` on mainnet state. Stated up front, on-page, in README and LIMITATIONS. Real wallet path built but untested with funds. Sweep failure (pre-fix) published. | Labelled honestly; a real funded payment remains open (cannot be done without the user's wallet/funds) |
| Sponsor judge | "Does it make Composites look good and would we feature it?" | Yes: it shows `zapIn` with an arbitrary recipient as a payment rail, uses isComposite/previewMint/registry, no custom contracts. The docs discrepancy and reward-leg failure are useful findings for the team. Not yet sent to Montra. | Recorded; sending to Montra is an optional user action |
| Operator judge (if it moved money) | "What could go wrong if a judge connects a wallet?" | The wallet signs the exact simulated call with +1% bounds and a 10-minute deadline; unused HYPE refunds to the payee; no custody; site holds no keys. Wrong payee address is irreversible (stated). | Acceptable; wallet send path not end-to-end tested |
