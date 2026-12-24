# Submission Answers — BasketPay (Composites Competition, Montra Holidays 2026)

The entry form is 4 steps on https://composites.montramarkets.xyz/competition. The draft stays on the device until "Send". Answers below match the published fields; paste them into the form. **The user must fill Telegram and press Send** — the form requires a Telegram handle, which only the user has.

## Step 1 of 4 — Your project

**Project name**
> BasketPay

**What it is and what you're doing** (one or two lines)
> "Get paid in a whole basket": invoice links where the client pays HYPE and the payee's wallet receives shares of MEGACAP, COMPUTE, BEDROCK or ELON directly, in one signature, using Montra's official zap — no new contracts, no custody. Live app: https://basketpay-kaelah-s-projects.vercel.app/

**Is it a token?**
> **Not a token** (an app / integration)

## Step 2 of 4 — Composites

**How it uses composites**
> BasketPay settles an invoice directly into composite shares. A payee creates a link (composite, share amount, payee wallet, memo, optional gift message) — the whole invoice lives in the URL; there is no account or server state. When the payer opens it, `/api/quote` checks the composite on the official factory (`isComposite`), reads `assets()` and `previewMint(shares)`, builds the per-leg routes from Montra's public API hints, simulates `CompositeZapV3.zapIn` with a state override to get the zap's own quote, sets bounds from that quote (+1% per swapped leg, +0.5% on wrapped HYPE, 10-minute deadline) and re-simulates the bounded call. The payer signs one native-HYPE transaction; the zap buys the tokens inside, mints the exact shares to the payee's address (`to = payee`) and refunds any unused HYPE to the payee. A payee who already holds shares can pay with a plain ERC-20 `transfer`. Payees redeem on composites.montramarkets.xyz. Everything is deterministic code; no LLM is involved in pricing, routing or payments.

**What makes that interesting**
> It turns `zapIn`'s arbitrary `to` recipient into a payment rail: the first use of composites we found among the public entries that is not trading or analytics. You don't need a new contract, an allowance or the payee to buy the basket herself — one payment, and the client's HYPE lands as a diversified, redeemable basket share. Measured on live Elysium state: 12/12 bounded flagship quotes succeeded ($25/$100/$500 × 4 baskets); a $100 invoice cost a median +28.5 bps over redeem value (worst +55 bps) before gas; 47/47 priced zap-reachable composites quoted a $100 payment after we fixed a wrapped-leg bound bug (first pass 39/47, receipts kept); 10/10 bad-input checks refused. Gas on real historical zap buys was 429,629 and 805,296 gas (≈ $0.015–$0.028 at $68/HYPE). No transaction was broadcast by us; the wallet checkout is built and labelled `planned` until tested with real funds.

**Links (up to four)**
1. Live app: `https://basketpay-kaelah-s-projects.vercel.app/`
2. Source + judge-ready README + receipts: `https://github.com/kaelah971/basketpay`
3. Sample invoice (live quote, payments disabled, no wallet needed): `https://basketpay-kaelah-s-projects.vercel.app/#/pay/eyJ2IjoxLCJjIjoiMHhjNzYwNTFlYzA2ZDI0ZjQzNGQ4Y2NhMjkyOWM5MGFmMzJmZWUzYTY2IiwicyI6IjEwMDIxMDM4MDAwMDAwMDAwMDAwIiwieSI6Ik1FR0FDQVAiLCJtIjoiTG9nbyBkZXNpZ24g4oCUIERlY2VtYmVyIDIwMjYgKHNhbXBsZSBpbnZvaWNlKSIsInQiOiIweDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMGRFYUQiLCJ1IjoxMDAsImQiOjEsInRzIjoxNzk4MTM3NjAwMDAwfQ`
4. Optional: the launch post (if the user posts it) — otherwise leave empty or use the README proof section `https://github.com/kaelah971/basketpay#what-it-proves`

**Does it also use Elysium's precompiles? (optional)**
> **No**

## Step 3 of 4 — Contact

- **Telegram** (required): `@<your Telegram username>` ← **user must fill**
- **Another way to reach you (optional)**: `<X handle / email>` ← optional, user decides

## Step 4 of 4 — Review, then Send

- [ ] User has read the review screen (project name, description, token status, how it uses composites, links, precompiles "No", Telegram).
- [ ] User presses **Send** before **Fri 25 Dec 2026, 00:00 UTC** (aim for 23:00 UTC).
- [ ] Save a screenshot of the confirmation / sent entry (the page may not offer a receipt).
- [ ] If the user also posts on X, paste the post link into the competition chat if the team expects it (not required by the published rules).

## Honesty notes for the user (so nothing surprises a follow-up question)

- The entry has **no broadcast transaction**; all numbers are mainnet-state simulations. This is stated in the README, the app, the proof table and the form answers.
- There is **no measured user demand**; the entry's own docs say so (`DEMAND-RESEARCH.md`, `LIMITATIONS.md`).
- The team may message on Telegram with questions; the answers are in `README.md`, `PROTOCOL.md`, `LIMITATIONS.md`, `DEVLOG.md`, `SPONSOR-STACK.md`.
- If the user wants to test a real payment before sending: create a link with their own wallet via `#/new` and pay it from a wallet with a small amount of HYPE on Elysium; then add the tx hash to `LIMITATIONS.md`/README. Not required for the form.
