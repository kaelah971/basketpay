# Limitations — BasketPay

What the evidence does **not** show, what failed, and what is still open. Kept next to the claims on purpose.

## What the evidence does not show

- **No real payment has been sent.** Every quote in `evidence/` is an `eth_call` simulation against live Elysium mainnet state. No transaction was broadcast, no wallet signed, no HYPE moved. The receipts prove the call succeeds against the chain's current state; they do not prove the end-to-end flow with a funded wallet (wallet popup, chain switch, gas, confirmation). A **mock** EIP-1193 provider with an intercepted receipt (`evidence/receipts/ui-wallet-mock.log`) exercises the page logic end to end — connect → fresh quote → `eth_sendTransaction` with the `zapIn` selector, official zap address and cap value → "Paid on-chain ✓" — but a mock cannot prove how a real wallet behaves.
- **Gas is excluded from the headline cost.** `eth_estimateGas` with a state override errored on the public Elysium RPC (`gasEstimate: null` in receipts), so gas is not in the bps figures. It is part of the wallet's estimate at send time.
- **The graded cost numbers are one snapshot (24 Dec 2026, ~19:02 UTC) before gas.** Quotes move with prices and pools. The same $100 MEGACAP invoice quoted at +55 bps in the graded run and +23 bps fifteen minutes later; the live app re-quotes, and the forward pass is reported separately.
- **Only four composites are in the graded set**, all four made by Montra. The sweep covers the long tail at $100 only; composites marked `inKindOnly` by the API were not attempted (no zap route), and composites with reward legs mostly reverted in the sweep (see below).
- **$500 is not a whale test.** Flagship pool depth was roughly 8.8–27.8 HYPE at recon; the $500 case (≈ 7.3 HYPE) is already a meaningful fraction of that and shows worst-case cost up to +77 bps. Larger invoices are untested and will cost more.
- **No demand measurement from users.** Nobody has been observed paying an invoice in a basket. The demand section is a supply/ecosystem snapshot from Montra's API, not evidence that freelancers or clients will use it.
- **Stock-token baskets were quoted while US markets were open** (24 Dec was an early-close day). Outside market hours, stock-token pools can be thinner and quotes may be worse; not tested here.

## What failed or never fired

- **Real wallet transactions** (`eth_sendTransaction` → receipt) never fired; the pay-with-HYPE and pay-with-shares paths are built and labelled `planned`.
- **`eth_estimateGas` with state override** failed on the public RPC; no gas estimate was stored.
- **Sweep reverts:** several zap-reachable composites with reward legs reverted in the sweep; counts and reasons are in `evidence/receipts/sweep-summary.json` and not hidden.
- **No external audit, no legal review, no uptime guarantee.** BasketPay is an independent front end; the risk sits in the Montra contracts and the tokens inside each basket.

## Known limitations of the product

- **The payer needs HYPE on Elysium (chain 99901).** No card, no fiat, no cross-chain payment path. Elysium is new and its operators may still pause or reset it (Montra's own docs say so).
- **Quotes expire.** The zap call signed by the wallet carries a 10-minute deadline and per-asset bounds (+1%, +0.5% on wrapped HYPE). If the market moves past the bounds the transaction reverts with `Slipped` / `Expired` and the payer loses only gas; the page re-quotes before sending.
- **Unused HYPE is refunded to the payee, not the payer.** That is how `zapIn` works (`to` receives the refund). The cap is disclosed on the pay page; the overage is at most the 1% cushion.
- **Paying in shares** (the second button) only works if the payer already holds that exact composite; it is a plain ERC-20 `transfer` and needs gas but no swap.
- **Minting can close.** If a token inside the basket freezes, or a reward claim reverts, `zapIn` cannot mint new shares and the payment fails. A payee can still redeem existing shares in kind (skipping a frozen asset forfeits that slice). Pay-with-shares remains a fallback.
- **Composites carry every risk of every token inside.** Stock tokens are their issuers' and carry issuer terms; prices can fall; there is no rebalancing; nobody can pause or upgrade a composite, and a bug cannot be patched.
- **Invoice links are bearer documents.** The whole invoice (composite, shares, payee address, memo, optional gift message) lives in the URL fragment. Anyone with the link can read the memo and the payee address (nothing secret is in it, but do not put sensitive text in a memo). There is no backend, no account, no invoice status tracking, no reminder emails, no refund flow, no dispute handling.
- **Wrong address = lost payment.** Shares go to the payee address in the link; a typo cannot be reversed.
- **BasketPay takes no fee, and has no business model yet.** It is a solo entry built in one day.

## What's still open

- [ ] One real end-to-end payment with a funded wallet (send + receipt + shares arriving at payee).
- [ ] Gas estimate and a measured gas figure from a historical `zapIn` transaction.
- [ ] Forward re-check pass of the 12 frozen cases (same method, later time).
- [ ] Sweep failures: root-cause each reverted composite (reward legs) and either support it or show why in the pay page.
- [ ] Report the docs/live discrepancy (composites "listed as launch quotes" docs say none listed today; live quote API lists four recommended).
- [ ] A proper invoice-status view (read payee's share balance / past transfers) without a backend.
- [ ] Mobile wallet testing (MetaMask / Rabby in-app browsers) and chain-add edge cases across wallets.
