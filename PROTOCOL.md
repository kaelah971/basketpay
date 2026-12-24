# Protocol — BasketPay (Montra Holidays 2026, Composites track)

Written on 24 December 2026 (UTC), before the graded quote set was run.
Rule, thresholds and test cases below are frozen. Anything added after seeing results is appended under "Post-hoc changes" with a date and reason; history is never rewritten.

## Pitch

When a crypto-native freelancer invoices a client on 24–25 December 2026, **BasketPay lets the client pay HYPE and lands the invoice as a share of a Montra composite in the freelancer's own wallet**, in one wallet signature, with no new contracts and no custody.

## What the product is

- A static web app (`#/` landing + quote widget, `#/new` invoice creator, `#/pay/<payload>` invoice/pay page).
- No backend state. An invoice link encodes: composite address, share amount (wei), payee address, memo, optional gift message.
- A quote engine (`lib/montra.js`) that builds the exact official `CompositeZapV3.zapIn(Buy)` call:
  1. reads `assets()` on the composite, checks `factory.isComposite(composite)` on the official factory, reads `previewMint(shares)`;
  2. builds one route per asset from Montra's public API route hints (empty path for WHYPE);
  3. simulates `zapIn` with `maxSpend = maxUint256` and a state-override balance to get the zap's own answer `spent[]`;
  4. sets bounds: wrapped leg = mint amount + 0.5%, every other leg = `spent[i]` + 1%;
  5. re-simulates the bounded call with `value = sum(maxSpend)`;
  6. returns the ABI-encoded call a wallet sends: `to = CompositeZapV3`, `value = sum(maxSpend)`, `recipient = payee`.
- The payer pays in native HYPE. The recipient receives composite shares directly (`zapIn.to = payee`). If the payer already holds the composite, the pay page also offers a plain ERC-20 `transfer(payee, shares)`.
- Optional gift framing (message + label) uses the same call; it does not change the mechanism.

## Primary claim (C1 — settlement)

> On live Elysium mainnet state, a single native-HYPE `CompositeZapV3.zapIn` call with `to = payee` settles a BasketPay invoice directly into the payee's wallet for all 4 flagship composites at all 3 invoice sizes in the frozen set: **12 of 12 bounded simulations succeed** (no revert), with the simulated spend at or under the exported `maxSpend` bound.

Falsifier: any frozen case reverts in the bounded re-simulation, returns a spend above `maxSpend`, or fails to deliver shares to `to`.

## Secondary claim (C2 — cost)

> At a **$100 invoice**, the all-in cost of settling in basket shares (native HYPE → exact shares via the official zap, before gas) is **at most 50 bps above the basket's redeem value in the median flagship**, and **no flagship exceeds 150 bps**.

- Cost (bps) = `(spendHype × hypeUsd − navUsd) / navUsd × 10,000`.
- `navUsd` = current `previewMint(shares)` amounts × Montra API leg USD prices (the redeem value of the shares at the moment of quoting).
- Baseline / comparator: the invoice's face value and the shares' redeem value (`navUsd`). Positive cost means the payer's HYPE bought less value than the shares redeem for; negative means the zap route was cheaper than redeem value at that instant.
- This is a liquidity/execution cost only: gas is excluded from the headline and estimated separately.

## Coverage claim (C3 — sweep, run after C1/C2)

> Of the composites the Montra API lists as priced and zap-reachable (`value.usd != null`, `inKindOnly == false`), **at least 80% quote a $100 payment successfully** in the sweep; every failure is published with its reason.

## Frozen test set

- `evidence/frozen-cases.json`, written before the graded run:
  - Composites (the 4 composites Montra itself made and lists first as recommended quote assets on the launchpad):
    - MEGACAP `0xc76051ec06d24f434d8cca2929c90af32fee3a66`
    - COMPUTE `0x78dcc3cd151357faf207bdc126bef46ef5d01df1`
    - BEDROCK `0x78688be7f30a2c57614ea3ac62ad48bcc8c69806`
    - ELON `0x6b248cc3b33f9ca98bfe64fa2f46e18379c0caa4`
  - Sizes: **$25, $100, $500** invoice value (USD). Shares for each case = floor(usd / shareValueUsd × 1e6) / 1e6 shares, where `shareValueUsd` is the API's `value.usd` for that composite read at the start of that case's quote.
  - Recipient for simulations: `0x000000000000000000000000000000000000dEaD` (not a person; no funds move).
- Data sources: Elysium public RPC `https://rpc.elysium.kinetiq.xyz` (chain id 99901, `eth_call` incl. state override), Montra public API `https://api.montramarkets.xyz`. Official addresses pinned from `composites.montramarkets.xyz/docs/addresses`: registry `0xF1E2FA75422F889e565F3142bdbf60B28dce2aa7`, factory `0x8263E6DA770ee872c48A57E934Fc633f519205ab`, zap `0x8D92c4691A737840C7555Fc00FbbB84df5190490`, WHYPE `0xbA876237B0F021A6c6D852d6c26E107997cC5E81`.
- Run window: one pass of the 12 cases on 24 Dec 2026 (UTC). A second pass (same cases, fresh shares conversion) is run later as a forward re-check and reported separately; the frozen first pass stays the graded set.

## Measures

- Headline: bounded simulations succeeded / total (C1); median and worst `costBps` at $100 (C2).
- Guardrails:
  - every leg has a route (0 missing routes);
  - `spent[i] <= maxSpend[i]` for every leg and case;
  - `value = sum(maxSpend)` and bounded call returns without revert;
  - quote engine rejects: shares = 0, non-composite address, recipient = zero for a real payment, unknown composite, missing route;
  - quote latency (local + RPC) median and max.
- Subsets reported separately: each flagship; each invoice size ($25, $100, $500); bounded re-simulation vs unbounded quote.
- Known concentration risks: only Montra's own 4 flagship composites; pool depth is small (≈ 8.8–27.8 HYPE at time of recon), so $500 invoices are a real impact test, not a whale test; prices are stock-token heavy and US markets were open on 24 Dec (early close 13:00 ET).

## Success and failure thresholds

- **Success:** C1 = 12/12 bounded simulations succeed; C2 holds (median ≤ 50 bps and worst ≤ 150 bps at $100); invalid inputs rejected as listed.
- **Partial:** C1 = 12/12 but C2 worst > 150 bps or median > 50 bps → report the true numbers and lower the claim to what held; product stays up but the cost claim is rewritten.
- **Failure:** any bounded simulation reverts or delivers an amount different from the requested shares → fix the route/bounds bug before publishing any quote claim; if it cannot be fixed before the deadline, report it as failed.

## Labels

- `measured`: numbers computed from live Elysium `eth_call` simulations against current mainnet state and saved with block/API timestamps and response fingerprints.
- `simulated` (in the sense of not-broadcast): every payment quote in evidence is an `eth_call` simulation; **no user funds moved and no transaction was sent** in producing the evidence.
- `planned` / not yet tested with real money: a real wallet payment (wallet connect + `eth_sendTransaction` + receipt) and the pay-with-shares `transfer` path. The app builds and simulates both; a real end-to-end payment is listed under "What's still open".
- `modelled`: gas cost estimate (if reported), computed from `eth_estimateGas × gas price × HYPE USD`; excluded from headline cost.
- No LLM is used in any quote, amount, eligibility or payment decision. All arithmetic is deterministic code (`lib/montra.js`).

## Adversarial and robustness tests

| Test | Expected good behaviour | Pass threshold | Result | Receipt |
| --- | --- | --- | --- | --- |
| Zero shares | Quote engine refuses | Error, no quote | | |
| Non-composite address | `isComposite` false → refuse | Error, no quote | | |
| Recipient = zero address on a real payment | Buy struct refuses / API refuses | Error, no quote | | |
| Unknown / unpriced composite | Clean error, no partial quote | Error, no quote | | |
| No zap route for a leg | Clean error naming the leg | Error, no quote | | |
| Missing API leg for an on-chain asset | Refuse rather than guess | Error, no quote | | |
| Bound violation (simulate with maxSpend below spend) | Reverts `Slipped` | Revert observed, labelled | | |
| Forward re-check (second pass, later time) | Same method works, cost still within thresholds or reported | Report both passes | | |
| Real wallet send | Not sent (no keys/funds used) | Labelled `planned` | | |

## Post-hoc changes (append only)

- **24 Dec 2026, 18:34 UTC — wrapped-leg bound uses the zap's own quote, not `previewMint`.** The first sweep pass (engine v1) failed on 8 of 47 zap-reachable composites (39/47, 83%). Every failure was `Slipped(index, amount, bound)` on a wrapped-HYPE or reward leg. Root cause: for composites with claim legs (`claimMask != 0`), the mint harvests rewards before it reads balances, so the zap's WHYPE spend (`spent[i]` from the unbounded quote) can exceed `previewMint(shares)[i]`; bounding the wrapped leg by `previewMint + 0.5%` was too tight. Engine v2 sets every leg's `maxSpend[i]` from the zap's own `spent[i]` quote (+0.5% for the 1:1 wrapped leg, +1% for swapped legs). The graded flagship set had `claimMask == 0` and was unaffected; a new sweep pass and the forward re-check are reported separately. Pre-fix receipts kept in `evidence/receipts/sweep-pre-fix/` and `sweep-summary-pre-fix.json`. Results already seen before this change: the 12 graded flagship quotes (pass) and the pre-fix sweep (39/47).
- **24 Dec 2026, 18:35 UTC — forward pass.** The 12 frozen flagship cases are re-run later with engine v2 as a forward re-check (`evidence/receipts/quotes-forward-summary.json`); the graded receipts remain the engine-v1 snapshot.
