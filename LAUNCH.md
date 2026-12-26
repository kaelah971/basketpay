# Launch Pack — BasketPay (Montra Holidays 2026, Composites)

Everything here is **draft text the user can post or skip**. The Composites track's published rules do **not** require an X post, hashtags, quotes or a video; the entry is the 4-step form (see `SUBMISSION-ANSWERS.md`). Nothing here has been posted.

**Built demo video:** [docs/demo/basketpay-demo.mp4](docs/demo/basketpay-demo.mp4), 2:53, 1920×1080, 30 fps, calm voiceover, no on-screen captions. Nine scenes: dark spec-ad hook → four-move carousel → teaching walkthrough of the live app (live quote, create link with QR, mock-wallet pay, verify without a database) → proof → labelled limits → one call to action. It uses BasketPay's own brand, real app captures and receipts, with the mock-wallet beat and historical-transfer check labelled on screen. Positioning and scene map: [docs/demo/EXPLANATION.md](docs/demo/EXPLANATION.md). Review notes: [docs/demo/REVIEW.md](docs/demo/REVIEW.md).

## X / social launch post (draft, 280-char-friendly thread)

**1/4**
> Every crypto freelancer knows the drill: invoice in dollars, get paid in a token, then spend an afternoon deciding what to hold.
> I built BasketPay for the Montra Holidays Composites track: invoice in dollars, client pays HYPE, you get paid in a whole basket. 🧺

**2/4**
> How it works: your payment link fixes the invoice in shares of MEGACAP, COMPUTE, BEDROCK or ELON.
> The client connects a wallet and signs once. Montra's official zap buys the tokens inside, mints the exact shares and sends them straight to your wallet.
> No new contracts. No custody. No account.

**3/4**
> What I proved on live Elysium state (24 Dec):
> • 12/12 bounded zap simulations succeeded ($25/$100/$500 × 4 baskets)
> • $100 invoice: median +28.5 bps over redeem value, worst +55 bps
> • 47/47 priced zap-reachable composites quote a $100 payment
> • 10/10 bad-input checks refused
> Gas on real zap buys: ~$0.015–$0.028. No transaction was broadcast by me.

**4/4**
> Honest limits: real wallet checkout is built but not yet tested with funds; the payer needs HYPE on Elysium; quotes move, so every payment re-quotes with +1% bounds and a 10-min deadline.
> Try a live quote / sample invoice (no wallet needed):
> https://basketpay.vercel.app/
> Code + receipts:
> https://github.com/kaelah971/basketpay
> Built for @MontraXYZ Holidays · Composites. Thanks to the Montra team.

**Single-post variant:**

> Get paid in a whole basket.
>
> For the Montra Holidays Composites track I built BasketPay: invoice in dollars, client pays HYPE, you receive shares of MEGACAP / COMPUTE / BEDROCK / ELON directly in your wallet — one signature, no new contracts, no custody.
>
> Measured on live Elysium state: 12/12 quote simulations succeeded; $100 invoice +28.5 bps median (55 worst) over redeem value; 47/47 zap-reachable composites quote; 10/10 bad inputs refused. No transaction broadcast.
>
> Honest: wallet checkout built but not yet tested with funds; payer needs HYPE on Elysium.
>
> Try it (no wallet needed): https://basketpay.vercel.app/
> Code: https://github.com/kaelah971/basketpay
> Built for @MontraXYZ Holidays · Composites 🧺

## Build-in-public updates (if the user wants a thread, all optional)

- **Day 1 (24 Dec, 19:00 UTC):** Frozen the test set, ran 12 live-state quotes: 12/12 bounded, median +28.5 bps at $100. First sweep failed on 8/47 composites with reward legs — `Slipped` on the wrapped leg; found `previewMint` leaves out rewards a mint harvests first, fixed the bound to use the zap's own quote, sweep now 47/47. Kept the failed receipts.
- **Submission (fill when sent):** Submitted BasketPay to the Montra Holidays Composites track: <link to form confirmation if any>. Live: https://basketpay.vercel.app/
- **Result (fill when announced 25 Dec):** <placement / prize / feedback>

## Demo video (2:53 cut built; optional, not required by the rules)

The built 2:53 cut is at [`docs/demo/basketpay-demo.mp4`](docs/demo/basketpay-demo.mp4). The 75 to 90 second script below is kept as an alternative shorter cut.

| Time | Beat | On screen / said |
| --- | --- | --- |
| 0–10 s | Problem: named person, date, cost | "A freelance designer invoices a client $100 on 24 December. The client can only pay HYPE. She doesn't want $100 of HYPE — she wants the basket she would have bought anyway." |
| 10–20 s | What it is | "BasketPay turns that invoice into 10.021038 MEGACAP. The client pays HYPE, the shares land in her wallet in one signature, with Montra's official zap. No new contracts, no custody." |
| 20–40 s | Live product | Open the landing page → live quote flips from $100 to 1.466 HYPE → 10.021038 MEGACAP. Open `#/new`, type amount + payee, copy link. Open the sample invoice: live quote at block 30,743,809, legs table, "This is a sample invoice". |
| 40–58 s | Headline proof | Show the proof table / `evidence/receipts/quotes-summary.json`: 12/12 bounded simulations; $100 median +28.5 bps, worst +55 bps; range −3 to +77 bps. Run `npm run verify` → `VERIFY OK — receipts reconcile, thresholds hold`. Mention 47/47 sweep and 10/10 adversarial checks. |
| 58–72 s | Why only Montra | Show `lib/montra.js` / the `zapIn` call: "One call to CompositeZapV3.zapIn with `to = payee`; the composite's `previewMint` and `assets()` drive the quote; `isComposite` on the factory refuses lookalikes. Remove composites or the zap's recipient and nothing settles." |
| 72–88 s | One honest limit + links | "No real wallet payment yet — these are mainnet-state simulations; the wallet checkout is built and untested with funds, and the payer needs HYPE on Elysium. Try a quote or make a link at basketpay.vercel.app — receipts at github.com/kaelah971/basketpay." |

## Required compliance items

- [ ] Mentions / tags: @MontraXYZ (if posting; not required by the Composites track rules)
- [ ] Required quote post / official link: none published for this track
- [ ] Hashtags: none required
- [ ] Video attached / linked: optional (not required)
- [x] Links use the final live URL and repo: https://basketpay.vercel.app/ · https://github.com/kaelah971/basketpay
