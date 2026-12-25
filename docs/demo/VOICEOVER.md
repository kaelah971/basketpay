# BasketPay demo — voiceover transcript

Voice: **Kokoro `af_heart`** (American English, female), local TTS. One narrative passage per scene so the story flows across cuts; speed 0.94–1.06 where needed. Mixed to −16.2 LUFS integrated, −4.5 dBFS true peak, 0 clipping. No on-screen captions; the voiceover carries the story. No music bed.

| Scene | Start | End | Spoken passage |
|---|---|---|---|
| s01 | 0:00.2 | 0:06.4 | A hundred dollar invoice. The client can pay in HYPE. But the freelancer wanted the basket inside it. |
| s02 | 0:08.2 | 0:20.3 | Getting that basket takes work. After the money lands, she has to swap HYPE into three tokens, one leg at a time, and MEGACAP holds three. BasketPay moves that work into the payment itself. |
| s03 | 0:22.1 | 0:33.3 | BasketPay turns the invoice into a payment link. The client pays HYPE, Montra's zap buys the basket, and the shares land in her wallet. No new contracts, no custody. |
| s04 | 0:34.1 | 0:39.7 | Let's walk through the flow in four real screens from the live app. Each one is a step you can try. |
| s05 | 0:40.1 | 0:52.9 | Choose a basket, an amount, and the wallet you want paid. The preview quotes the exact zap before you send anything. Create the link, and a QR code is ready to share. The whole invoice lives in the link. |
| s06 | 0:54.0 | 1:07.7 | The invoice fixes the shares: just under ten MEGACAP for a hundred dollars. The quote shows what the payer sends today, and the cap that bounds it. Shares stay fixed; the quote moves. Open the breakdown for each token. |
| s07 | 1:08.2 | 1:19.9 | The payer signs one HYPE transaction. The zap buys each leg, mints the shares to the payee, and refunds unused HYPE. This run is a mock-wallet test; no real funds move. |
| s08 | 1:22.1 | 1:35.6 | A status endpoint checks Elysium transfer logs, so both sides see paid. The receipt downloads as a PNG. This is a real transfer, not a BasketPay payment; a funded payment is still open. |
| s09 | 1:36.2 | 1:43.7 | The centre is Montra's official zap, CompositeZapV3. One call turns one HYPE payment into the whole basket. |
| s10 | 1:44.2 | 1:53.6 | One call: the zap buys each leg, mints the shares to the payee, and refunds the rest. Remove the composite or the zap's recipient, and nothing settles. |
| s11 | 1:56.0 | 2:04.9 | Twelve of twelve bounded simulations succeeded. At a hundred dollars, median cost was twenty-eight point five basis points, fifty-five worst. |
| s12 | 2:05.2 | 2:14.8 | Coverage reached forty-seven of forty-seven composites, and ten of ten bad inputs were refused. Every flagship stayed under fifty-five basis points. |
| s13 | 2:15.1 | 2:30.7 | Some numbers are verified; some work is not. Twelve of twelve simulations, full coverage, ten of ten adversarial checks. The wallet checkout is mock-tested; no funds moved. Still open: one funded mainnet payment, and real freelancer demand. |
| s14 | 2:31.2 | 2:36.1 | Anyone can show a quote. We show the receipts, and the limits. Proof is the product. |
| s15 | 2:38.6 | 2:50.1 | BasketPay: get paid in a whole basket. Try it at basketpay dot vercel dot app. The code and receipts are on GitHub. Every claim has a receipt; every gap is labelled. |

Script: `video/basketpay-demo/voiceover-scenes.json` · cues: `assets/voice/cues.json`.
