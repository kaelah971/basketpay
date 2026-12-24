# Idea Scorecard — Montra Holidays 2026, Composites track

- **Date:** 24 Dec 2026 (recon 17:58–18:30 UTC; engine smoke-tested 18:35–18:45; graded run 19:02).
- **Candidates generated:** 10 across the generators: crowded-answer inversion (1, 3, 5), failure-mode lens (7), sponsor changelog as spec (4), one real person + dated event (2), falsify/fold obvious idea (6), data demand (9).
- **Deadline reality:** ~6 hours left when the idea was chosen. Feasible scope: one front-end + one quote engine, no deployed contracts, no real funds. Candidates needing a contract deploy, a funded wallet or days of users were down-scored on "provable now".

## Default-entry list (what the 19 entries were likely to be)

Montra's own "What you could build" list: theme basket page, launch quoted in a composite, lending against a composite, vault of composites, arbitrage bot, buy-the-basket bot, analytics/alerts dashboard, composite of composites, hedged composite. The visible repos confirmed the crowd: X-ray/overlap planner (Loom), route finder/arb (Sky/Sextant), router + keeper + audit (Sentinel), LP/LVR analytics (LVR Lab), flow reconciliation (Ziz), rule-based composite vault (Dowser). **Nothing visible was a payments or invoicing product.**

## Candidate table

| # | Candidate (one sentence) | Generator | Named user + clock | Claim and number to prove | Sponsor tech load-bearing? | Real baseline? | Provable now (hours)? | Narrow-track fit? | Verify in 60s? | Score /7 | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **BasketPay**: invoice links where the client pays HYPE and the payee receives shares of a Montra composite straight in their wallet via `zapIn(to = payee)`. | 1 crowded inversion + 4 one person | Crypto-native freelancer invoicing a client $100–$500 this week; cost = swap fees/slippage/effort of converting a single-token payment into a diversified basket (or holding volatile HYPE). | 12/12 flagship quotes settle (4 baskets × $25/$100/$500); $100 all-in cost median 28.5 bps, worst 55 bps over redeem value; 10/10 bad-input cases refused. | Yes: remove the composite or `to` recipient and nothing settles. | Invoice face value + redeem value (NAV) of the shares; three sizes as own stress. | Yes: quote engine + app in ~3h; graded run 12 quotes in ~35s. | Yes: payments wedge; no visible entry overlaps. | Yes: live quote on landing page; `node scripts/check-quotes.mjs`; pay page. | **7/7** | **Chosen** (weakest point: demand is a thesis, not observed users — named user is a persona) |
| 2 | Gift-a-basket: send a composite gift link to a friend's wallet (same zap call, holiday framing). | 4 dated event | Person gifting a crypto friend at Christmas; cost = nothing else exists like it, but niche. | 1-signature gift settles; same 12/12 quotes. | Yes | Same NAV baseline. | Yes. | Yes, but seasonal. | Yes. | 6/7 | **Folded into #1** as an optional "gift" toggle (same mechanism, +card/message) |
| 3 | Composite exit desk: best exit (redeem in kind vs zapOut) + broken-leg skipMask planner. | 2 failure lens | Composite holder with a frozen leg; cost = forfeited slice / worse price. | Exit quote beats naive route by X bps; skip redeem succeeds 12/12. | Yes | Twin exit routes. | Mostly — needs fork/simulation. | Weak: Loom (redeem/sell builders) and Sentinel (Rescue, safeHarvest, skipMask) already cover this. | Yes. | 5/7 | **Killed** — crowded by two visible entries |
| 4 | Zap route optimizer: quote many candidate paths, pick cheapest `zapIn`/`zapOut`. | 3 sponsor changelog | Trader/terminal; cost = bps over value. | Route saves X bps vs default. | Yes | Pool price vs mint NAV. | Medium (state-override routing code fragile). | Weak: Sextant/Sky and Loom both route and quote composites. | Yes. | 3/7 | **Killed** — crowded |
| 5 | Composite-collateral credit desk: value a composite leg-by-leg, simulate LTV and in-kind liquidation. | 1 + docs gaps | Borrower with a basket; cost = no lending market exists. | LTV/liquidation math on live data. | Yes | Per-leg prices vs single feed. | Weak: no deployed market means no real loan; calculator-only. | Moderate: none visible, but "real use" is mocked. | Partial. | 4/7 | **Killed** — cannot make it real in hours (no contract deploy/funds) |
| 6 | Portfolio X-ray / anti-overlap mix planner. | 1 | Composite holder; hidden single-stock concentration. | Overlap drops from ~38% to 0%. | Yes | Before/after weights. | Yes. | No: directly duplicates Loom (already live) and Ziz. | Yes. | 2/7 | **Killed** — duplicate of a stronger entry |
| 7 | LP LVR / rewardsInside yield terminal. | 3 | Composite LP; cost = LVR leakage. | Fee vs LVR over 7 days. | Yes | 50/50 rebalanced benchmark. | Yes (read-only). | No: LVR Lab already exists. | Partial. | 2/7 | **Killed** — crowded |
| 8 | Launch quoted in a composite: picker + launch planner for tokens priced in a basket. | 3 + 4 | Creator launching a token; cost = no guide to basket pricing. | Quote cost / holders. | Yes (launchpad + composite) | Launch in HYPE vs composite. | Weak: launching needs a funded wallet + gas and 9 existing composite-quoted launches have **$0** volume; cannot test end to end. | Moderate — fits the launchpad side, but evidence of demand is zero. | Partial. | 4/7 | **Killed** — cannot complete a real launch; demand data is damning |
| 9 | Composite index "Holiday Cup" scoreboard across all composites. | 4 | Spectator/curious holder; cost = none real. | Return rankings over 7 days. | No — works with any token. | Price index. | Yes. | No. | Yes. | 2/7 | **Killed** — no sponsor tech, no real job |
| 10 | Auto harvest keeper for claim-leg composites. | 2 | Composite holder with unharvested rewards. | Rewards collected vs gas. | Yes | Manual harvest. | Needs a funded hot wallet / bot key; cannot send. | No: Sentinel already ships safeHarvest keeper. | Partial. | 3/7 | **Killed** — crowded and needs real funds |

## Recommended pick

- **Project name:** BasketPay.
- **One-sentence pitch:** "Get paid in a whole basket: invoice in dollars, let the client pay HYPE, and the money lands in your wallet as shares of MEGACAP, COMPUTE, BEDROCK or ELON — one signature, no new contracts, no custody."
- **Three numbers to prove:**
  1. **12/12** flagship bounded `zapIn` simulations succeed (4 baskets × $25/$100/$500).
  2. **28.5 bps** median all-in cost over redeem value on a $100 invoice (worst 55 bps; range −3 to +77 bps across $25–$500), before gas.
  3. **10/10** adversarial/fail-closed checks pass; sweep coverage of priced zap-reachable composites (reported post-fix).
- **Baseline / control:** the invoice's face value and the shares' redeem value from `previewMint` × Montra API leg prices; three invoice sizes stress the cost curve.
- **Frozen test or replay:** `evidence/frozen-cases.json` (written 18:55 UTC before the 19:02 UTC graded run); receipts timestamped and fingerprinted.
- **Why this makes the sponsor's newest primitive essential:** `CompositeZapV3.zapIn` with an arbitrary `to` recipient is the only way to turn one HYPE payment from payer P into exact composite shares held by payee Q in one signature, and the composite is the only object that can be held as one token and redeemed for the whole basket.
- **First proof plan (executed):** protocol + frozen set (18:55) → graded 12 quotes (19:02) → engine/app/API + public deploy (19:15–19:40) → adversarial tests (19:55) → sweep 47 composites (20:00; pre-fix 39/47, fix, re-run) → forward pass → README, receipts, verify (before 23:00).

## Killed candidates

| Candidate | Failing item or dealbreaker | Could a reshape save it? |
| --- | --- | --- |
| #3 Exit desk | Crowded (Loom, Sentinel): no unique proof within hours | No |
| #4 Route optimizer | Crowded (Sky/Sextant), needs state-override routing, not a "real use" | No |
| #5 Collateral credit | No deployed market → no real use, only a calculator | Only with days + audit + deploy |
| #6 X-ray / anti-overlap | Duplicates live Loom/Ziz entries | No |
| #7 LVR terminal | Duplicates LVR Lab | No |
| #8 Launch-quoted-in-composite | Needs funds for a live launch; 9 existing launches at $0 volume | Maybe as a feature inside a launchpad, not a 6-hour sprint |
| #9 Index scoreboard | Sponsor primitive not load-bearing; no real job | No |
| #10 Harvest keeper | Crowded and needs a funded key/bot | No |
