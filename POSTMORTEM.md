# Post-mortem — Montra Holidays 2026 / BasketPay

**Result:** pending (judging at the end of the holidays; winners announced 25 Dec 2026).
**Track:** Composites (judged, $5,000 pool in mYIELD).
**Date submitted:** pending (deadline Fri 25 Dec 2026, 00:00 UTC).
**Links:** live https://basketpay-kaelah-s-projects.vercel.app/ · repo https://github.com/kaelah971/basketpay

Fill this after the result is published (or if the entry is not placed). Do not edit before then.

## Scores and judge feedback

| Dimension | Our score | Winner / best | Notes |
| --- | --- | --- | --- |
| (published dimensions, or judge quotes) | | | |

## What won points and should be kept

- To decide after feedback. Candidates: frozen-protocol evidence with one-command recheck; honest labels (simulated vs planned); payments wedge; live quote UX; the reward-leg bound fix + pre-fix receipts; docs/live finding.

## Where we lost points and why (to verify against feedback)

- **No real broadcast payment** — Dowser and Sentinel had live on-chain state. Everything here was mainnet-state simulation; real wallet send was `planned`.
- **Demand unmeasured** — 32 composite holders, 9 composite-quoted launches at $0 volume, no freelancer demand data.
- **Distribution** — no audience, no X thread posted at time of writing (not required by the rules but reach may matter if judges weigh community signals).
- **Scope vs field** — the strongest visible entries (Dowser vault, Loom X-ray/planner, Sentinel router/audit, Sky/Sextant) had much larger surfaces.

## What changes next sprint

- Ship at least one real on-chain action with the user's own wallet early (test with $1) and attach the tx hash.
- Ask the user for Telegram + permission to post the build thread the same hour the app is live.
- Reuse the engine (`lib/montra.js`), the receipts checker (`scripts/check-quotes.mjs`) and the evidence folder pattern.
- Send the docs/live discrepancy and the reward-leg bound finding to Montra after submission.

## Assets and relationships to reuse

- `lib/montra.js` quote engine + `api/quote.js`; `scripts/check-quotes.mjs`; `PROTOCOL.md` template; `evidence/` structure; `docs/screens/`.

## One sentence for the next team

Proof first beats polish: a frozen protocol, 12 real simulations, a bug found and fixed with receipts, and a live demo made a solo one-day entry credible — the missing real payment is the gap to close next.
