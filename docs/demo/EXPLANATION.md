# BasketPay: the thinking behind the 2:53 demo

BasketPay is a payment link for people who invoice in dollars and get paid in HYPE. The link fixes the invoice in shares of one Montra composite. The client pays HYPE in one signature through Montra's official zap, and the shares land in the payee's wallet. No new contracts, no custody, no BasketPay fee.

The film is [`basketpay-demo.mp4`](basketpay-demo.mp4), 2:53, 1920×1080. This note explains the problem, the product, the infrastructure, what the film shows, and what was measured. It is written so a judge can read the reasoning before or after watching.

## 1. The problem

A freelancer invoices in dollars. The client holds HYPE. The freelancer does not want the token; she wants the basket behind her work. Today she gets paid in HYPE and then does the work herself: split the payment into the right weights, swap into each wrapped token, and mint or buy the composite. For a $100 invoice that is three swaps after the money arrives, with slippage, timing and bookkeeping on each leg.

The gap is not that HYPE is hard to spend. The gap is that the invoice is priced in dollars while the useful thing is a basket. Moving that basket work into the payment itself is the product.

## 2. The product

A BasketPay link holds the whole invoice in its URL. It names one Montra composite, an exact share amount, the payee wallet, a memo, and optionally a gift message. There is no account, no database and no server state.

- The payee sends a link or a QR code.
- The client opens it and sees the invoice fixed in shares, the live HYPE quote, the wallet cap, the all-in cost and every token leg.
- The client signs one HYPE transaction to Montra's official zap, CompositeZapV3.
- The zap buys each token in the basket, mints the exact shares to the payee, and refunds unused HYPE in the same transaction.
- The shares are ordinary ERC-20 tokens. The payee can redeem them on Montra at any time.

If the client already holds the composite, the pay page also offers a plain ERC-20 transfer.

## 3. The infrastructure, and why each piece is there

| Piece | What BasketPay uses it for |
| --- | --- |
| Montra Composites | The unit of settlement. The invoice is fixed in shares of MEGACAP, COMPUTE, BEDROCK or ELON, not in a floating token amount. |
| Montra Public API | Pools, assets and routes. `assets()` lists the tokens inside a composite; public API hints supply the swap legs. |
| CompositeFactory.isComposite | Confirms the chosen address is a real composite before a quote is shown. |
| previewMint() | Gives the share supply and the redemption value behind the quote. |
| CompositeZapV3 | The official Montra zap. `zapIn` takes HYPE, buys every leg, mints shares to any recipient, and refunds unused HYPE. BasketPay calls it with `to = payee`. |
| Elysium, chain 99901 | The chain where the shares and the payment live. |
| Elysium RPC | State reads and `eth_call` simulation. Every quote is simulated against current state before anything is signed. |
| Elysium Transfer logs | The proof layer. `/api/status` reads ERC-20 Transfer logs for the exact shares and payee after the invoice timestamp. |
| `/api/status` | A stateless endpoint. Any device asks the same question and gets the same paid or unpaid answer. |
| ERC-20 shares | What the payee actually receives. Normal tokens, redeemable on Montra, no lock-up. |
| `eth_call` and state override | The quote engine simulates the official zap with the wallet's bounds to get the zap's own quote, including fees and price impact. |
| 0 new contracts | BasketPay deploys nothing. HYPE payments call the deployed CompositeZapV3; a payer who already holds shares can send a plain ERC-20 transfer. |

The quote engine (`lib/montra.js`) checks `isComposite`, reads `assets()` and `previewMint()`, builds the per-leg routes from the Montra Public API, simulates `CompositeZapV3.zapIn`, and sets bounds from that simulation: plus 1% per swapped leg, plus 0.5% on wrapped HYPE, with a 10-minute deadline. It then re-simulates the bounded call. All of this is deterministic code. No LLM is involved in pricing, routing or payments.

## 4. Why this is a real use of composites

Most composite products answer a trading question: what should I hold, and how do I get in or out? BasketPay answers a payment question: how does a client pay a dollar invoice without forcing the payee to run a trading desk?

The answer uses the two things that make composites more than a basket token:

1. **Shares are a unit of account.** The invoice can say "9.994124 MEGACAP" at creation and stay fixed while the HYPE quote moves.
2. **The zap can mint to any recipient.** Setting `to = payee` turns `CompositeZapV3.zapIn` into a payment rail. The client pays, the payee receives the basket, and no new contract is needed.

That is the position: composites stop being only a trading screen and become a way to get paid. The product is the payment link. The composite is the settlement asset. The zap is the engine. The chain is the receipt.

## 5. What the film shows

The cut is built as a short spec ad, then a four-card explainer, then a teaching walkthrough of the live app, then proof, limits and one call to action. It has a calm American female voiceover and no on-screen caption bars.

| Time | Scene | What the viewer sees | What it is for |
| --- | --- | --- | --- |
| 0:00 to 0:20 | The gap, then the reveal | Dark card: "Invoice in dollars. Paid in HYPE. The basket is three swaps away." An invoice, a HYPE payment and three swap legs build on screen. At 0:09 it flips to light: "Get paid in a whole basket." with the landing page shot and infrastructure chips. | Name the problem in units the viewer already knows, then show the product promise. |
| 0:20 to 0:46 | One payment. Four moves. | Four sliding cards: the link fixes the shares; the client signs once to CompositeZapV3; the zap buys every leg and mints; shares land in the wallet as ERC-20. An infrastructure ticker runs underneath. | Teach the mechanism once, in order, before showing the interface. |
| 0:46 to 1:02 | Live quote | A real recording of the landing page. The quote for $100 in MEGACAP reads 1.4365 HYPE and 9.994124 MEGACAP. Callout cards explain `eth_call`, the check on the composite, and the four flagship baskets. | Show that every number comes from Elysium state, with no wallet and nothing sent. |
| 1:02 to 1:19 | Create a link | Real recording of `/new`: choose MEGACAP, set $100, paste the payee wallet, add "Logo design, December 2026", create the link, and show the QR and payment link. | Show that the whole setup is one form and that the invoice lives in the URL. |
| 1:19 to 1:42 | Pay the invoice | Real recording of the pay page with an injected EIP-1193 wallet. The client opens the legs, connects, signs once, and sees the paid state. A persistent amber badge reads "MOCK-WALLET UI TEST · NO FUNDS MOVED". | Show the client side end to end, and label clearly that this run moves no funds. |
| 1:42 to 2:00 | Verify without a database | A close-up of the paid state from the mock-wallet test beside a `GET /api/status` response: `paid: true`, method `zap`, block 31067678. A footnote says this response uses a real historical Elysium transfer to test the endpoint, not a BasketPay payment. | Show how payment is proved from Elysium Transfer logs, with no backend state. |
| 2:00 to 2:23 | Proof, not promises | Dark proof grid from the frozen 24 Dec 2026 run: 12/12 bounded simulations, 28.5 bps median at $100, 55 bps worst at $100, 0 new contracts, 47/47 coverage, 10/10 bad inputs refused, and a cost-by-flagship bar chart. | Give the judge checkable numbers and point to the receipts. |
| 2:23 to 2:40 | What works, what is open | Three cards: Verified, Mock-tested, Still open. Then the statement: "Every claim has a receipt. Every gap is labelled. Proof is the product." | Separate measured claims from simulated and open items. |
| 2:40 to 2:53 | One call to action | BasketPay wordmark, "Get paid in a whole basket.", the URL basketpay.vercel.app, four infrastructure chips, and the disclaimer that quotes are simulated, wallet checkout is mock-tested, and no real payment has been broadcast. | Send the viewer to one place and leave the limits on screen. |

The voiceover carries the narration throughout. No caption bars are burned in.

## 6. What was measured

Frozen run, 24 Dec 2026 at 18:18 UTC, four flagship baskets at $25, $100 and $500:

- **12/12** bounded zap simulations succeeded. Each leg stayed under its `maxSpend`, re-simulated with bounds and a 10-minute deadline.
- **28.5 bps** median all-in cost at $100 over redeem value, before gas. The worst flagship at $100 was **55 bps** (MEGACAP), then COMPUTE 32, BEDROCK 25, ELON 8.
- Across $25 to $500 the range was **-3 to +77 bps**, before gas. Thresholds were frozen before the run.
- **47/47** priced zap-reachable composites quote a $100 invoice after a bound fix. The first sweep passed 39/47; the failures and the fix are kept in the repo.
- **10/10** bad inputs refused with HTTP 400: zero shares, zero recipient, non-composites, missing legs, bound violations.
- **0** new contracts. One call to the deployed CompositeZapV3.

The walkthrough was recorded in one app session on 26 Dec 2026. For the $100 MEGACAP example it shows 1.4365 HYPE, 9.994124 MEGACAP, a 1.4509 HYPE wallet cap, +28 bps over redeem value, quoted at block 31,494,386 in the pay view. The three legs in that session were $29.75, $39.97 and $30.30, total $100.02. A quote moves with the market; the invoice fixes the shares at creation.

The verify card uses a real historical Elysium transfer, tx `0x55d8dac065aab42ba642020ec6cd6656e70a08a23d163f3450e98803a8a9c002` in block 31,067,678, to test `/api/status`. It is not a BasketPay payment. The paid screenshot beside it comes from the mock-wallet test.

## 7. Labels used in the demo

- **Verified:** bounded quotes, coverage, adversarial refusals, and the status endpoint's read of a real historical transfer.
- **Mock-tested:** the wallet checkout path. It uses an injected EIP-1193 provider and an intercepted receipt. No funds move, and the paid state on screen is simulated.
- **Still open:** one real funded mainnet payment, real freelancer feedback, measured demand, and an external audit.

The amber badge on the pay walkthrough, the footnote on the terminal card, and the final CTA all repeat these limits on screen. They stay until a funded payment exists and is added to the receipts.

## 8. Reproduce it

- App: <https://basketpay.vercel.app>
- Sample invoice: <https://basketpay.vercel.app/demo>
- Code, receipts and proof table: <https://github.com/kaelah971/basketpay>
- Offline check: `npm ci && npm run verify`
- Film project: `video/basketpay-demo-v2/` (HyperFrames; build with `node build.mjs`)

**One call to action:** try the sample invoice at `/demo` or create a payment link at `/new`. Every claim has a receipt, and every gap is labelled.
