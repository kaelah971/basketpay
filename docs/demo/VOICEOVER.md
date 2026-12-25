# BasketPay demo — voiceover transcript

Voice: **Kokoro `af_heart`** (American English, female), local TTS, base speed 0.94 with per-line adjustments where needed. Mixed to −16.3 LUFS integrated, −4.5 dBFS true peak, 0 clipping. On-screen captions carry the same teaching lines; no music bed.

| Start | End | Spoken line |
|---|---|---|
| 0:00.1 | 0:02.3 | A hundred dollar invoice for December. |
| 0:02.5 | 0:04.0 | The client can pay in HYPE. |
| 0:04.7 | 0:07.6 | You wanted the basket. Today, that's two jobs. |
| 0:08.2 | 0:12.5 | After the money arrives, the freelancer has to swap HYPE into each leg. |
| 0:13.7 | 0:17.2 | Three legs for MEGACAP. Three swaps after the payment. |
| 0:18.2 | 0:21.2 | BasketPay moves that step into the payment itself. |
| 0:22.1 | 0:25.5 | BasketPay turns a payment link into a basket settlement. |
| 0:26.6 | 0:30.3 | One link. One signature. No new contracts, no custody. |
| 0:30.8 | 0:32.9 | The shares land directly in your wallet. |
| 0:34.2 | 0:36.6 | Let's walk through the whole flow, end to end. |
| 0:37.2 | 0:39.2 | Four real screens from the live app. |
| 0:40.1 | 0:43.1 | Start with a basket, a dollar amount, and your wallet. |
| 0:44.6 | 0:47.8 | The preview quotes the exact zap before you send anything. |
| 0:49.1 | 0:52.4 | Create the link, and a scannable QR is ready to share. |
| 0:54.1 | 0:58.7 | The invoice fixes the shares: just under ten MEGACAP for a hundred dollars. |
| 0:58.8 | 1:02.8 | The quote shows what the payer sends today, and the wallet cap that bounds it. |
| 1:03.2 | 1:07.1 | Open the breakdown: each wrapped token and its exact amount. |
| 1:08.2 | 1:11.5 | Connect the payer's wallet and sign one HYPE transaction. |
| 1:12.1 | 1:16.2 | The zap buys each leg, mints shares to the payee, and refunds the rest. |
| 1:17.0 | 1:20.7 | This is a mock-wallet U I test. No real funds moved. |
| 1:22.2 | 1:26.0 | No balance is stored. The status endpoint checks transfer logs. |
| 1:26.5 | 1:29.9 | Exact shares to the exact payee flip the invoice to paid. |
| 1:30.2 | 1:32.8 | Real transfer, not a BasketPay payment. |
| 1:33.0 | 1:35.7 | Mock receipt. A real payment is still open. |
| 1:36.2 | 1:39.8 | The key is Montra's official zap: Composite Zap V three. |
| 1:40.7 | 1:43.5 | One call turns one payment into the whole basket. |
| 1:44.2 | 1:48.8 | The payer signs once. The zap buys each leg and mints shares to the payee. |
| 1:49.2 | 1:55.4 | No composite, or no zap recipient, means no basket to mint and no one-signature delivery. |
| 1:56.2 | 1:59.4 | Twelve of twelve bounded zap-in simulations succeeded. |
| 2:00.1 | 2:04.7 | At a hundred dollars: twenty-eight point five basis points. Nothing broadcast. |
| 2:05.2 | 2:09.4 | Forty-seven of forty-seven composites quoted a hundred-dollar invoice. |
| 2:09.8 | 2:14.8 | Ten of ten bad-input checks refused. All flagships under fifty-five basis points. |
| 2:15.2 | 2:19.7 | Verified: twelve of twelve simulations, full coverage, ten of ten checks. |
| 2:20.2 | 2:25.1 | Mock-tested: the wallet checkout used a mock provider. No real funds moved. |
| 2:25.2 | 2:30.1 | Still open: one real funded mainnet payment, and real freelancer demand. |
| 2:31.2 | 2:32.7 | Anyone can show a quote. |
| 2:33.3 | 2:35.3 | We show the receipts, and the limits. |
| 2:36.2 | 2:37.7 | Proof is the product. |
| 2:39.2 | 2:40.8 | Get paid in a whole basket. |
| 2:42.0 | 2:44.5 | Try it at basketpay dot vercel dot app. |
| 2:45.0 | 2:46.9 | Code and receipts are in the repo. |

Full timing data: `video/basketpay-demo/voiceover-script.json` and `assets/voice/cues.json` in the source project.
