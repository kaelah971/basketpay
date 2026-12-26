# BasketPay demo voiceover transcript

Voice: **Kokoro `af_heart`** (American English, female), local TTS. One narrative passage per scene so the story flows across cuts. Speed 1.0 for all nine passages. Mixed to -16.2 LUFS integrated, -4.4 dBFS true peak in the final MP4, 0 clipping. No on-screen captions; the voiceover carries the story. No music bed.

| Scene | Start | End | Spoken passage |
|---|---|---|---|
| s01 | 0:00.4 | 0:18.6 | Freelancers invoice in dollars. Clients pay in crypto, often HYPE, so the freelancer ends up doing three swaps after the money arrives. BasketPay closes that gap. Send a payment link for any dollar amount. The client pays HYPE, and shares of a Montra composite land in your wallet. |
| s02 | 0:19.9 | 0:44.8 | Each link fixes the invoice in shares of one Montra composite. The client signs one transaction to CompositeZapV3, Montra's official zap. It buys every token in the basket under per-leg bounds and a ten-minute deadline, then mints the exact shares to the payee. Shares are normal ERC-20 tokens, redeemable on Montra at any time. No new contract, no custody, no BasketPay fee. |
| s03 | 0:46.4 | 1:01.5 | Start on the live app. Pick a basket and enter an amount. The quote engine checks the composite on Montra's factory, reads its assets, and simulates the zap against Elysium state. These numbers are eth_call simulations. Nothing is sent. |
| s04 | 1:02.3 | 1:18.4 | Choose a basket, enter the amount, paste the wallet you want paid, and add a memo. The preview shows the shares and HYPE before you send anything. Create the link, and the invoice lives in the URL with a QR code ready to share. No account, no database. |
| s05 | 1:19.6 | 1:41.9 | The client opens the link. The invoice is fixed in shares. The quote shows what the payer sends today, the wallet cap, the cost, and every token leg. Open the breakdown to see what the zap buys. Connect a wallet and sign one HYPE transaction. The zap buys each leg, mints shares to the payee, and refunds unused HYPE. This is a mock-wallet test, so no funds move. |
| s06 | 1:42.7 | 1:59.4 | Afterward, the link holds no balance. A status endpoint reads Elysium Transfer logs for the exact shares and payee, so both sides see paid on any device. The receipt downloads as a PNG. This check is a real transfer, not a BasketPay payment. |
| s07 | 2:00.7 | 2:21.5 | Across four baskets and three invoice sizes, twelve of twelve bounded zap simulations succeeded. At a hundred dollars, median cost was twenty-eight point five basis points, and the worst was fifty-five. Coverage reached forty-seven of forty-seven composites, ten of ten bad inputs were refused, and no new contracts were deployed. |
| s08 | 2:23.2 | 2:39.6 | Some numbers are verified, and some work is open. All quotes are simulations, the wallet checkout is mock-tested, no real payment has been broadcast, and demand is not yet measured. Every claim has a receipt, and every gap is labelled. Proof is the product. |
| s09 | 2:40.7 | 2:51.6 | BasketPay is live at basketpay dot vercel dot app. Try the sample invoice, or create a payment link. The code and receipts are on GitHub. Get paid in a whole basket. |

Script: `video/basketpay-demo-v2/voiceover-scenes.json` · cues: `video/basketpay-demo-v2/assets/voice/cues.json` · generator: `video/basketpay-demo-v2/gen-voice.py`.

## Script checks

- 9 passages, 443 words, 41 sentences.
- 10.8 words per sentence on average. Longest sentence: 24 words.
- 0 em dashes. 0 banned hype words.
- Every passage fits inside its scene with room before the cut. Longest spoken passage: 24.9 s (s02, 26.5 s scene).
- Written as continuous narrative per scene, not as per-caption lines. Rewritten with the `quill` skill rules: plain words, specifics, honest labels, one call to action.
