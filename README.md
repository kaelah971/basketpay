# BasketPay

**Get paid in a whole basket.** Invoice in dollars, let your client pay HYPE, and the money lands in your wallet as a share of **MEGACAP, COMPUTE, BEDROCK or ELON** — one wallet signature, no new contracts, no custody.

[Live app](https://basketpay.vercel.app/) · [Sample invoice (payments disabled, no wallet needed)](https://basketpay.vercel.app/demo) · [Demo video (2:53, narrated)](docs/demo/basketpay-demo.mp4) · [Verify in 60 seconds](#verify-in-60-seconds-no-account-no-keys) · [Code](https://github.com/kaelah971/basketpay)

Built for **Montra Holidays 2026 — Composites track** (judged by the Montra team: "the most interesting real use of composites"; extended deadline Fri 1 Jan 2027, 00:00 UTC) by a solo builder. Independent entry, not affiliated with or endorsed by Montra. MIT licence.

![BasketPay home](docs/screens/home-hero.png)

## Watch the 2:53 demo

[![BasketPay demo poster](docs/demo/poster.png)](docs/demo/basketpay-demo.mp4)

[Demo video (MP4, 1920×1080, 30 fps, 2:53, calm voiceover, no on-screen captions)](docs/demo/basketpay-demo.mp4) · [The explanation behind the demo](docs/demo/EXPLANATION.md) · [Voiceover transcript](docs/demo/VOICEOVER.md) · [Review notes](docs/demo/REVIEW.md)

The cut opens with a dark spec-ad beat, explains the product in a four-move carousel, then walks through the live app as a teaching sequence: live quote on the landing page, create a link with QR, pay the invoice, and verify the paid state without a database. It closes with the measured proof, a labelled limits card, and one call to action. The walkthrough was recorded in one app session on 26 Dec 2026: **$100 → 1.4365 HYPE → 9.994124 MEGACAP**, wallet cap **1.4509 HYPE**, **+28 bps** over redeem value, quoted at block **31,494,386** in the pay view. The proof section uses the frozen 24 Dec 2026 graded run (12/12, 28.5 bps median, 55 bps worst). The wallet checkout is shown with a persistent **MOCK-WALLET UI TEST · NO FUNDS MOVED** badge, and the `/api/status` terminal card is a real historical Elysium transfer used to test the endpoint, not a BasketPay payment. No real funded payment has been broadcast. The narration is a calm American female voice generated locally with Kokoro (`af_heart`). There are no on-screen captions; the voiceover carries the story. No music bed is included yet. The full scene map, infrastructure notes and positioning are in [`docs/demo/EXPLANATION.md`](docs/demo/EXPLANATION.md).

## 4 clicks for judges (no wallet, no keys)

1. **Live quote** — open the [live app](https://basketpay.vercel.app/): pick a basket and type an invoice amount. The widget runs a real simulation of the official zap against live Elysium state: payer HYPE in → exact shares to the payee's wallet. Nothing is mocked; nothing is sent.
2. **A whole invoice** — open the [sample pay page](https://basketpay.vercel.app/demo): 10.021038 MEGACAP for a $100 invoice, live HYPE quote, leg-by-leg breakdown, the exact `zapIn` call a wallet would sign. Payments are disabled on samples. Make a real link in ~20 seconds at [`/new`](https://basketpay.vercel.app/new).
3. **Proof table** — below, every number linked to a receipt and to [`evidence/claims.json`](evidence/claims.json). Method and thresholds were frozen before the run in [`PROTOCOL.md`](PROTOCOL.md).
4. **Re-check it** — `npm ci && npm run verify` (offline receipts) or `node scripts/check-quotes.mjs --live` (fresh quotes, thresholds must still hold).

## Verify in 60 seconds (no account, no keys)

```bash
npm ci
npm run verify        # node scripts/check-quotes.mjs
```

Expected output ends with:

```
VERIFY OK — receipts reconcile, thresholds hold
```

It prints and recomputes the 12 graded cases, the forward pass, the 47-composite sweep, the 10 adversarial checks, historical gas and the ecosystem snapshot. Full ledger check:

```bash
python scripts/verify_claims.py --claims evidence/claims.json --run
# RESULT: PASS | claims=10 errors=0 command_failures=0
```

Live re-check (network, ~40 s, numbers will have moved): `node scripts/check-quotes.mjs --live`.
Optional UI check (Chrome + production URL): `node scripts/ui-check.mjs`.

## What it proves

Generated from `evidence/claims.json` (`python scripts/verify_claims.py --claims evidence/claims.json --markdown`). Every row is `measured` from saved receipts; **all payment quotes are `eth_call` simulations against live Elysium mainnet state — no transaction was broadcast by us**. The real-wallet path is `planned` (see [What's still open](#whats-still-open)).

| Number | What it means | Receipt |
| --- | --- | --- |
| **12/12** | 12 of 12 bounded `CompositeZapV3.zapIn` simulations succeeded on live Elysium state: 4 flagship composites × $25/$100/$500 invoices, 24 Dec 2026 18:18 UTC, before gas (simulated `eth_call`, no transaction broadcast) | [receipt](evidence/receipts/quotes-summary.json) |
| **28.5 bps median / 55 bps worst** | $100 invoice all-in cost over redeem value: 28.5 bps median across the 4 flagship composites (MEGACAP 55, COMPUTE 32, BEDROCK 25, ELON 8 bps); worst 55 bps | [receipt](evidence/receipts/quotes-summary.json) |
| **−3 to +77 bps** | All 12 graded cases ($25–$500): all-in cost −3 to +77 bps over redeem value, before gas | [receipt](evidence/receipts/quotes-summary.json) |
| **47/47 (100%)** | Coverage sweep: 47 of 47 priced zap-reachable composites quoted a $100 invoice after the wrapped-leg bound fix (first pass 39/47, failures kept in `sweep-summary-pre-fix.json`); median 20 bps, range −47 to +201,783 bps (TLB, a 12-leg tiny basket) | [receipt](evidence/receipts/sweep-summary.json) |
| **10/10** | Adversarial and fail-closed checks passed (zero shares, non-composite address, zero recipient via engine and HTTP, unpriced/no-route composite, missing API leg, bound violation revert, three HTTP 400 cases) | [receipt](evidence/receipts/adversarial.json) |
| **429,629 / 805,296 gas ($0.015–$0.028)** | Gas measured on real historical single `zapIn` buys: 429,629 gas (MEGACAP) and 805,296 gas (COMPUTE), i.e. 0.000215 and 0.000403 HYPE, $0.015 and $0.028 at HYPE $68.24; not our transactions | [receipt](evidence/receipts/historical-gas.json) |
| **53 / 52 / 32 / $33.6k / $32.9k** | Montra API snapshot 24 Dec 2026 18:32 UTC: 53 composites listed, 52 priced, 32 unique holders, $33,568 held in all; Montra's own 4 composites hold $32,863 of it | [receipt](evidence/receipts/ecosystem-snapshot.json) |
| **9 launched, 0 with volume** | 9 tokens have been launched with a composite as their quote asset (12–13 Dec 2026); 0 have any 24h volume and 4 have any holder at snapshot; live API lists 4 composites as recommended launch quotes (ELON, BEDROCK, COMPUTE, MEGACAP) while the docs say none is listed today | [receipt](evidence/receipts/ecosystem-snapshot.json) |
| **2.44 s median / 2.76 s max** | Quote engine latency per quote (API + RPC + two zap simulations): median 2,443 ms, max 2,757 ms across the 12 graded cases | [receipt](evidence/receipts/quotes-summary.json) |
| **12/12 · 28.5 bps median · 45 bps worst** | Forward re-check pass at 18:47 UTC (29 min after the graded run, engine v2, fresh shares conversion, same 12 frozen cases): 12/12 bounded simulations succeeded; $100 median 28.5 bps, worst 45 bps; range −11 to +67 bps | [receipt](evidence/receipts/quotes-forward-summary.json) |

![Sample invoice page](docs/screens/pay-sample.png)

## Demand (measured from Montra's own data, 24 Dec 2026 18:32 UTC)

- **53 composites** exist; **52 priced**; **32 unique holders**; **$33,568** held in all. Montra's four flagship composites hold **$32,863** of that (98%). Largest non-Montra composite: **$231**.
- **4 composites are recommended launch quote assets** (ELON, BEDROCK, COMPUTE, MEGACAP) — while the Composites docs (`/docs/launch-quotes`, FAQ) say no composite is listed today (recorded in [`SPONSOR-STACK.md`](SPONSOR-STACK.md)). **9 tokens** have been launched quoted in composites (12–13 Dec 2026); **none has any 24h volume** at snapshot.
- **What this does and does not mean:** the rails exist and the four flagships are liquid enough to quote $25–$500 invoices. There is **no measured demand** yet for invoicing in baskets — that is a thesis, and the weakest point of the entry (see [`DEMAND-RESEARCH.md`](DEMAND-RESEARCH.md), [`IDEA-SCORECARD.md`](IDEA-SCORECARD.md)).

## The problem

A crypto-native freelancer invoices a client on 24 December. The client can pay HYPE. If the freelancer wants to hold a basket instead of one volatile token, she has to take the HYPE, find the tokens inside, swap them one by one and keep track — after the money arrives. If the client pays a single token instead, she carries 100% of that token's risk until she acts.

**BasketPay fixes the settlement step between those two.** An invoice fixes the amount in shares of a specific Montra composite; the client signs one HYPE payment; the official zap buys the tokens inside, mints exact shares and sends them straight to the freelancer's wallet. Example persona: *Maya, a crypto-native brand designer, invoices a client $100 for December work.* (Maya is an example, not a customer; no freelancer has been observed using this yet.)

## What it does

1. **Make a link (`#/new`).** Pick a basket, enter a USD amount, paste the wallet you want to be paid at, add a memo (optional gift card + message). The link encodes the composite, the **fixed share amount**, payee, memo, and — for USD invoices — the face value and share value at creation. Nothing is uploaded; there is no account.
2. **The client opens `#/pay/<payload>`.** The page asks `/api/quote` for a live quote, shows what the payer sends in HYPE, the wallet cap, the all-in cost over redeem value, and the per-token leg table. With a wallet: **Connect wallet → Pay with HYPE** (or, if the payer already holds that composite, **Pay with shares** = a plain ERC-20 `transfer`).
3. **One wallet signature.** The wallet sends one transaction to the official `CompositeZapV3` (`0x8D92…0490`) with the exact bounded call the quote simulated. The zap wraps the HYPE, routes it into each token of the basket, mints the exact shares **to the payee's address (`to = payee`)**, and refunds any unused HYPE to the payee.
4. **The payee holds the basket.** Nothing else to do: the shares are a normal ERC-20 in the payee's wallet, redeemable for the underlying tokens at `composites.montramarkets.xyz` any time (no fee, no pause), or sellable in the composite's own pool.

### Worked example — the graded MEGACAP‑$100 case (24 Dec 2026, 18:18 UTC, block 30,743,809)

| Step | Value |
| --- | --- |
| Invoice | $100 → **10.021038 MEGACAP** at $9.979006 per share |
| Payer sends | **1.466019 HYPE** (wallet cap 1.480679 HYPE, +1% per leg; ≈ $100.55 at HYPE $68.5905) |
| Zap routes into | 0.212902 wNVDAx ($29.98) · 0.053931 wSPYx ($39.72) · 0.044764 wQQQx ($30.30) |
| Payee receives | **10.021038 MEGACAP** directly, redeemable for **$100.00** of those tokens |
| All-in cost | **+55 bps** over redeem value, before gas (pool fees + price impact; the zap's own simulation) |
| Bounded re-simulation | succeeded; `spent[i] ≤ maxSpend[i]` for every leg; `value = sum(maxSpend)` |

A **gift** adds a ribbon, card and message to the same payment — nothing changes in the call. **Pay with shares** is offered on the pay page for a payer who already holds the composite.

## Results against baseline

**Baseline / comparator:** the invoice's dollar face value and the shares' **redeem value** (`navUsd` = `previewMint(shares) × Montra API leg prices` at quote time). Cost = `(spentHype × hypeUsd − navUsd) / navUsd × 10,000`, before gas. Positive means the payer's HYPE bought slightly less value than the shares redeem for; negative means the zap route was briefly cheaper than redeem value.

### Graded quote set — frozen before the run (`evidence/frozen-cases.json`, `PROTOCOL.md`)

Cost in bps over redeem value, before gas. **All 12 bounded simulations succeeded.**

| Invoice | MEGACAP | COMPUTE | BEDROCK | ELON |
| --- | ---: | ---: | ---: | ---: |
| **$25** | +49 | +27 | +25 | −3 |
| **$100** | +55 | +32 | +25 | +8 |
| **$500** | +77 | +61 | +27 | +71 |

- At **$100**: median **+28.5 bps**, worst **+55 bps** (thresholds written beforehand: median ≤ 50, worst ≤ 150 → pass).
- Across **$25–$500**: **−3 to +77 bps**.
- Forward re-check at **18:47 UTC** (29 min later, engine v2, fresh share conversion): **12/12 bounded**; $100 costs MEGACAP 45, COMPUTE 30, BEDROCK 27, ELON 1 → median **28.5 bps**, worst **45 bps**; range **−11 to +67 bps**. Thresholds hold again.

### Coverage sweep — a $100 invoice in every priced, zap-reachable composite (47 candidates)

- After the bound fix: **47/47 succeeded (100%)**; median **+20 bps**, range **−47 to +201,783 bps**.
- **First pass (engine v1) failed 8 of 47** — `SACK`, two `4` (Friend) composites, `Runner`, `QOQ`, `CASH`, `GLITCH`, `TLB` — all reverting `Slipped` on a wrapped-HYPE or reward leg. Root cause: for composites with claim legs, a mint harvests rewards before reading balances, so the zap's WHYPE spend can exceed `previewMint(shares)`; bounding the wrapped leg by `previewMint + 0.5%` was too tight. Engine v2 bounds **every** leg from the zap's own unbounded quote (+0.5% on the wrapped leg, +1% on swapped legs). Pre-fix receipts are kept in `evidence/receipts/sweep-pre-fix/` and `sweep-summary-pre-fix.json`; the post-hoc change is appended to `PROTOCOL.md`.

### Subgroups and weak cases (published, not hidden)

- **Deep baskets are cheap and stable:** BEDROCK was +25 to +27 bps at every size in both passes; COMPUTE +27 to +32 bps in the graded run.
- **$500 is where pool impact shows:** +61 to +77 bps (MEGACAP 77, ELON 71, COMPUTE 61), still under 1%.
- **The long tail is brutal at $100:** TLB **+201,783 bps** (a 12-leg composite holding $0.008 — the quote succeeds but is absurd), GLITCH +2,046 bps, MS +1,743 bps, CASH +719 bps, DEEPFI +691 bps, MONMAX +571 bps, X1000 +544 bps, THREE +375 bps, QOQ +355 bps. A few tiny composites quote at 0 bps only because they hold WHYPE alone. **This is why the create form only offers other composites that are priced, trusted, zap-reachable and hold ≥ $100** — only AGRES and AI qualify besides the four flagships.
- **Gas** (not in the headline; measured from real historical zap transactions, not ours): 429,629 gas (MEGACAP buy, 0.000215 HYPE ≈ $0.015) and 805,296 gas (COMPUTE buy, 0.000403 HYPE ≈ $0.028) at ~0.5 gwei and HYPE $68.24. A Multicall3 batch of three buys used 1,180,233 gas (≈ $0.040).

### What failed or never fired

- **No real payment was broadcast.** Every receipt is an `eth_call`; the wallet checkout and pay-with-shares path are built and labelled `planned` until tested with funds.
- `eth_estimateGas` with a state override errors on the public Elysium RPC (`gasEstimate: null` in graded receipts) → historical gas used instead.
- Graded latency: median **2.44 s**, max **2.76 s** per quote (API + RPC + two zap simulations).
- The pre-fix sweep failures above. The docs-vs-live launch-quote discrepancy below. No external audit, no users, no revenue.

## How each judging criterion is met

The brief publishes one sentence — "the most interesting real use of composites" — and no scoring table. This is how the entry answers what that sentence and a Montra engineer would check ([`RUBRIC.md`](RUBRIC.md)):

| Criterion | How BasketPay meets it | Evidence |
| --- | --- | --- |
| **Real use** | A freelancer can send a link today; a client can pay HYPE and the payee receives redeemable basket shares. Working app, live quotes, wallet checkout built. | Live app, sample invoice, `src/pages/*`, `api/quote.js` |
| **Interesting** | Only payments/invoicing entry among the visible field (Dowser vault, Loom X-ray/planner, Sky/Sextant route finder, Sentinel router/keeper/audit, LVR Lab, Ziz analytics). Uses `zapIn`'s arbitrary `to` as a payment rail. | [`TRACKS.md`](TRACKS.md), [`WINNERS-TEARDOWN.md`](WINNERS-TEARDOWN.md) |
| **Composites load-bearing** | Remove the composite or `zapIn`'s `to` recipient and nothing settles: there is no basket token to mint and no way to deliver it to the payee in one payer signature. | [`SPONSOR-STACK.md`](SPONSOR-STACK.md), `lib/montra.js` |
| **Uses real Montra primitives** | `factory.isComposite`, `assets()`, `previewMint()`, `CompositeZapV3.zapIn` simulated and bounded-resimulated, official registry addresses, Montra API for routes/prices. No mocks. | 12/12 quotes, `lib/montra.js` |
| **Execution quality** | 10/10 adversarial checks refuse bad input; strict share/recipient validation; 0 console errors; no mobile overflow; wallet UI path exercised with a mock provider to a `zapIn` call; 4-click judge path; MIT repo. | `evidence/receipts/adversarial.json`, `ui-check.log`, `ui-wallet-mock.log` |
| **Honesty** | Frozen protocol before the run; thresholds; forward pass; pre-fix failures kept; simulated vs real labelled everywhere; open issues listed. | `PROTOCOL.md`, `LIMITATIONS.md`, `DEVLOG.md` |
| **Craft / presentation** | Headline "Get paid in a whole basket"; live quote above the fold; invoice + live quote + legs on the pay page; proof section with receipts. | Live app, screenshots in `docs/screens/` |
| **Future contribution** | Open quote engine `lib/montra.js` (exact `zapIn` call builder with bounds); reward-leg bug diagnosed with receipts; docs/live discrepancy recorded for Montra. | `lib/montra.js`, `SPONSOR-STACK.md` |
| **Viability** | No BasketPay fee; payer needs only HYPE; payee gets a redeemable basket. Demand unproven; future fee/paid-invoice features are not built. | [`DEMAND-RESEARCH.md`](DEMAND-RESEARCH.md) |

## How Montra technologies are used

| Primitive / contract | What it does in BasketPay | Counterfactual: remove it, what breaks? |
| --- | --- | --- |
| **Composite ERC-20** (`assets`, `previewMint`, `redeem`) | The payee's money: shares fixed at invoice creation, minted by the zap, redeemable in kind on Montra's site. `assets()` + `previewMint()` drive the quote and leg table. | No basket token exists to hold, quote or redeem; the invoice has nothing to settle into. |
| **`CompositeZapV3.zapIn(Buy)`** with `to = payee` | The payment itself: native HYPE → each token inside along routes → exact shares minted to the payee's address, with per-asset `maxSpend`, `value = sum(maxSpend)`, 10-minute deadline. | Payer would keep HYPE and the payee gets nothing; no one-signature settlement. |
| **`CompositeFactory.isComposite`** + registry | Every quote checks the address is a composite the official factory made; lookalike names and clones are refused. | BasketPay could route money to a fake or a lookalike. |
| **Montra public API** (`/api/composites`, `/api/composites/{address}`, `/api/quotes`, `/api/tokens?quote=`) | Composite list, share USD value (invoice → shares), per-leg USD prices (NAV / cost in bps), HYPE/USD, and route hints for `zapIn` (each path proved by the zap simulation). | Engine would need its own indexer of 50+ composites and leg routes; quotes would fail closed. |
| **Elysium chain 99901** + WHYPE | Where the quote is simulated and the wallet sends its one transaction; gas in HYPE. | No venue. |
| **`zapOut`, Elysium precompiles** | Not used (payees redeem on Montra's own site; no precompiles). Answer on the form: **No**. | — |

**Why only this sponsor:** a composite is the only object here that is *held as one token and redeemed for a whole basket*, and `CompositeZapV3` is the only contract that lets a third party pay native HYPE and mint that basket **directly into someone else's wallet** with per-asset bounds and a deadline. BasketPay is that mechanism pointed at an invoice. No composite → no basket; no zap `to` → no paying someone in a basket; no factory check → no way to know the basket is real.

## How Montra API data is used

| Need | Endpoint | Where it is used | Fingerprint / evidence |
| --- | --- | --- | --- |
| Which composites exist, which are priced/trusted/zap-reachable, how much they hold | `GET /api/composites?limit=100&show=all` (via `/api/composites` proxy) | Create form options (flagships + trusted, zap-reachable, ≥ $100 held), home basket cards, invoice USD → shares conversion (`value.usd`) | `ecosystem-snapshot.json`, UI check, `api/composites.js` |
| Recipe, decimals, per-leg USD price, HYPE/USD, route hints, `claimMask` | `GET /api/composites/{address}` | `lib/montra.js`: path for each leg from `recipe[].route.hops`; `navUsd`, `spendUsd`, `executionCostBps`; leg table | Every graded, forward and sweep receipt stores `apiFingerprint` (SHA-256 of the detail JSON) plus the values used |
| Launch-quote listing | `GET /api/quotes?limit=100` | Verified which composites are recommended launch quotes (4) for the docs/live finding | `ecosystem-snapshot.json` → `launchpadQuotes` |
| Tokens launched against a composite | `GET /api/tokens?quote={address}` | Counted 9 composite-quoted launches, 0 with volume, for demand context | `ecosystem-snapshot.json` → `quotedLaunches` |

**Attribution:** "Data by the Montra Public API and Elysium RPC (chain 99901)" appears in the footer of every page; the pay page repeats it. Raw API responses are not republished; receipts store fingerprints and the values used. Data by Montra Public API · Elysium RPC.

## How it works

```
#/new (browser)                    #/pay/<payload> (browser)
  composite, USD, payee, memo        decodes invoice from the URL fragment
        │                                  │  GET /api/quote?composite=…&shares=…&to=payee
        ▼                                  ▼
  link = URL fragment          api/quote.js  (Vercel function, no state, no keys)
                                         │  1. Montra API: detail, route hints, leg USD, hypeUsd
                                         │  2. Elysium RPC eth_call: isComposite, assets, claimMask, previewMint
                                         │  3. eth_call zapIn unbounded + balance override  → spent[]
                                         │  4. bounds: wrapped +0.5%, others +1%; value = Σ maxSpend
                                         │  5. eth_call zapIn bounded (the exact call a wallet signs)
                                         ▼
                               quote { spent, maxSpend, leg table, costBps, tx:{to,value,data} }
                                         │  wallet: eth_requestAccounts → switch/add Elysium → eth_sendTransaction
                                         ▼
                    CompositeZapV3.zapIn{value: cap}  →  shares minted to payee
```

- **No backend state, no database, no keys, no custody.** The invoice lives in the URL fragment (never sent to a server); the API is stateless and read-only; the wallet signs from the user's own account.
- **What it can never do:** move funds without the payer's wallet signature; hold or custody funds; change the payee inside a quote (`to` is fixed in the simulated calldata); set arbitrary recipients; take a BasketPay fee; alter a composite. The payee can always redeem shares directly from the composite contract without BasketPay or Montra's site.
- **Bounds and expiry:** the wallet sends `value = sum(maxSpend)` where each `maxSpend[i]` is the zap's own quote +0.5% (wrapped HYPE, 1:1) or +1% (each swapped leg), with a 10-minute deadline. The page re-quotes right before sending. Unused HYPE is refunded to the payee inside the same transaction. If the market moves past a bound the transaction reverts with `Slipped` / `Expired` and the payer loses only gas.
- **Pay with shares:** if the payer already holds the composite, the page builds a plain ERC-20 `transfer(payee, shares)`; no approval, no swap.
- **Determinism:** all amounts, routes, bounds and checks are deterministic code (`lib/montra.js`, `api/quote.js`). No AI/LLM is used anywhere in pricing, routing, eligibility or payments.
- **Gift mode:** only adds a payload flag (`g`) + card/message to the pay page; same call.

## How it stays honest

- **Protocol first:** [`PROTOCOL.md`](PROTOCOL.md) and [`evidence/frozen-cases.json`](evidence/frozen-cases.json) were written at 18:18 UTC before the graded run (18:18:33 UTC). Thresholds: 12/12 bounded; $100 median ≤ 50 bps and worst ≤ 150 bps.
- **Post-hoc changes are appended, never hidden:** at 18:34 UTC the wrapped-leg bound changed from `previewMint + 0.5%` to the zap's own `spent + 0.5%` after the first sweep failed on 8/47 reward-leg composites; pre-fix receipts are kept. The fix was verified on the failed composites, on a fresh 47/47 sweep, and on a forward pass.
- **Every quote is labelled simulated** (`eth_call` on mainnet state; no broadcast). The only on-chain transactions in evidence are historical third-party zap buys read for gas, labelled "not our transactions".
- **Weak cases are published:** the $100 long tail up to +201,783 bps; $500 costs up to +77 bps; graded numbers are one snapshot and drift (the forward pass shows MEGACAP $100 at +45 bps, ELON at +1 bps); demand is unmeasured; wallet checkout is untested with funds.
- **What the evidence does not show:** that a real wallet can complete the flow end to end (planned); gas in the headline (excluded, estimated from historical receipts); behaviour outside US market hours; any user demand; any security audit of the front end.
- **Devlog with errors and fixes:** [`DEVLOG.md`](DEVLOG.md) — wrong import, Vercel SSO wall, `eth_estimateGas` limit, the reward-leg `Slipped` bug, a stale-quote bug on pay-link navigation found in the UI test, the create-form filter after the sweep tail.
- **Full limits and open items:** [`LIMITATIONS.md`](LIMITATIONS.md). **Sponsor findings:** [`SPONSOR-STACK.md`](SPONSOR-STACK.md) (docs say composites are not listed as launch quotes; live API lists four as recommended and nine tokens used them — recorded, not yet sent to Montra).

## What's still open

- **One real end-to-end wallet payment** (send → receipt → shares at payee). Not done; the checkout is built and labelled `planned`.
- **Gas estimate** in the quote (`eth_estimateGas` with override fails on the public RPC); a historical measured gas figure is provided instead.
- **Sweep tail root-cause for UX:** the create form now hides tiny composites (≥ $100 held), but a hand-crafted pay link to a tiny composite still quotes (at a disclosed, possibly absurd cost); a hard cost cap warning is not implemented.
- **Send the findings to Montra:** docs/live launch-quote discrepancy and the reward-leg bound bug with receipts (optional user action via the competition Telegram/X).
- **Report re-check:** the answered form (Telegram handle, links) and a form confirmation — **user action required**; see [`SUBMISSION-ANSWERS.md`](SUBMISSION-ANSWERS.md).

## Run it yourself

Requirements: Node 20+ (tested on Node 24), Python 3.10+ for the ledger helper, no API keys, no `.env`, no funds.

```bash
npm ci
npm run verify          # offline receipt check: expected "VERIFY OK — receipts reconcile, thresholds hold"
python scripts/verify_claims.py --claims evidence/claims.json --run   # expected "RESULT: PASS | claims=10 errors=0 command_failures=0"
node scripts/check-quotes.mjs --live   # optional: fresh quotes against Elysium (~40 s); thresholds must still hold

# re-run evidence (network; writes fresh receipts)
node scripts/evidence-quotes.mjs       # graded 12 quotes
node scripts/evidence-sweep.mjs        # $100 quote in every priced zap-reachable composite
node scripts/evidence-adversarial.mjs  # 10 fail-closed checks (hits the live /api/quote)
node scripts/evidence-ecosystem.mjs    # Montra API demand snapshot
node scripts/evidence-forward.mjs      # forward pass (supplementary receipts)

# app
npm run dev             # Vite dev UI (static pages; /api/* needs `vercel dev`)
vercel dev              # full local app incl. /api/quote and /api/composites
npm run build           # production build to dist/
```

Optional environment overrides: `ELYSIUM_RPC` (default `https://rpc.elysium.kinetiq.xyz`), `MONTRA_API` (default `https://api.montramarkets.xyz`). Deploy = Vercel (Vite + `/api` functions): `vercel --prod`.

## Repository map

```
basketpay/
├── README.md                  ← you are here
├── PROTOCOL.md                ← claims, thresholds, frozen set, post-hoc changes
├── LIMITATIONS.md             ← what the evidence does not show, open items
├── DEVLOG.md                  ← dated errors, fixes, findings
├── RUBRIC.md                  ← judging map, compliance, judge simulation
├── SPONSOR-STACK.md           ← primitive audit, counterfactuals, gaps found
├── TRACKS.md                  ← track choice and visible field
├── WINNERS-TEARDOWN.md        ← teardown of visible competing entries (no winners yet)
├── IDEA-SCORECARD.md          ← 10 candidates, 7-point filter, kill list
├── DEMAND-RESEARCH.md         ← sponsor-data demand snapshot and its limits
├── LAUNCH.md                  ← optional X post and updates
├── SUBMISSION-ANSWERS.md      ← form answers (Telegram + Send = user)
├── PRE-SUBMIT-AUDIT.md        ← audit checklist
├── POSTMORTEM.md              ← to fill when results are published
├── RUN-LEDGER-PLAN.md         ← N/A note (not an always-on agent)
├── lib/montra.js              ← quote engine: API + RPC + zapIn bounds + tx data
├── api/quote.js               ← GET /api/quote (Vercel function)
├── api/composites.js          ← GET /api/composites (proxy, cached)
├── src/                       ← React UI: landing + live quote, #/new, #/pay
├── scripts/
│   ├── evidence-quotes.mjs    ← graded run       ├── evidence-forward.mjs
│   ├── evidence-sweep.mjs     ← coverage sweep   ├── evidence-adversarial.mjs
│   ├── evidence-ecosystem.mjs ← demand snapshot  ├── check-quotes.mjs (verify)
│   ├── verify_claims.py       ← ledger check     ├── ui-check.mjs (headless Chrome)
│   └── smoke-quote.mjs
├── evidence/
│   ├── claims.json            ← every README number → value, kind, receipt, command
│   ├── frozen-cases.json      ← written 18:18 UTC before the graded run
│   └── receipts/              ← quotes/, forward/, sweep/, adversarial.json, historical-gas.json,
│                                 ecosystem-snapshot.json, ui-check.log, quotes-summary.json, …
├── docs/screens/              ← desktop/mobile screenshots of the live app
└── package.json · vite.config.js · index.html · public/favicon.svg · .gitignore
```

## Credits and licence

Built solo for the **Montra Holidays 2026 Composites** track. Thank you to the Montra team for Composites, `CompositeZapV3`, the public API and the docs (the `eth_call` state-override recipe in `/docs/integrate` made the quote engine possible). Elysium/Kinetiq for the public RPC. Built with viem, React and Vite; type is Fraunces, Inter and JetBrains Mono (Google Fonts). Bundle icons are original SVGs.

Licence: **MIT** (see `LICENSE`). BasketPay is an independent entry, not affiliated with or endorsed by Montra, and nothing here is financial advice.
