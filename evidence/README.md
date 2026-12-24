# Evidence — BasketPay

Everything here is reproducible from public data and saved receipts. No keys, no funds, no transaction was broadcast by us.

## Fast checks

```bash
npm ci
npm run verify        # = node scripts/check-quotes.mjs  → "VERIFY OK — receipts reconcile, thresholds hold"
python scripts/verify_claims.py --claims evidence/claims.json --run
# → "RESULT: PASS | claims=10 errors=0 command_failures=0"
node scripts/check-quotes.mjs --live    # optional: re-quote the 12 frozen cases now (~40 s)
```

`check-quotes.mjs` recomputes every number from the raw receipts (not from stored aggregates): SHA-256 of each case file, NAV = Σ amount × leg price, cost bps, `spent[i] ≤ maxSpend[i]`, `value = Σ maxSpend`, median/worst at $100 against the thresholds in `frozen-cases.json`, the forward pass, the sweep, the adversarial checks, historical gas arithmetic and the ecosystem snapshot.

## Files

| File | What it is | Created (UTC, 24 Dec 2026) |
| --- | --- | --- |
| `frozen-cases.json` | The frozen test set + thresholds, written before the graded run | 18:18 |
| `claims.json` | Single source of truth for every number in the README (value, kind, receipt, command) | updated at packaging |
| `receipts/quotes-summary.json` + `receipts/quotes/<CASE>.json` | Graded run (engine v1): 4 flagships × $25/$100/$500 = 12 receipts, each with API fingerprint, block, timings, full quote, tx calldata, announced spend | 18:18 |
| `receipts/quotes-run.log` | Console output of the graded run | 18:18 |
| `receipts/quotes-forward-summary.json` + `receipts/forward/<CASE>.json` | Forward re-check (engine v2, fresh share conversion, 29 min later) | 18:47 |
| `receipts/sweep-summary.json` + `receipts/sweep/` | Post-fix coverage sweep: 47/47 priced zap-reachable composites at $100 (each receipt or `.ERROR.json`) | 18:38 |
| `receipts/sweep-summary-pre-fix.json`, `sweep-run-pre-fix.log`, `sweep-pre-fix/` | First sweep (engine v1): 39/47, 8 failures — kept on purpose | 18:34 |
| `receipts/adversarial.json` | 10 fail-closed checks (invalid inputs, bound violation revert, HTTP 400s) | 18:31 |
| `receipts/historical-gas.json` | Gas of four real historical zap transactions read from Elysium receipts (not ours; labelled `buy` / `sell` / `batch`) | 18:40 |
| `receipts/ecosystem-snapshot.json` | Demand snapshot from the Montra public API (53 composites, quotes, 9 composite-quoted launches) | 18:32 |
| `receipts/ui-check.log` | Headless Chrome run against the production URL: home live quote, create link, pay page, invalid link, sample invoice, mobile 390 px, zero console errors | 18:58 (rerun after final deploy) |
| `receipts/ui-wallet-mock.log` | Mock EIP-1193 wallet + intercepted receipt: connect → fresh quote → `eth_sendTransaction` with the exact `zapIn` selector (`0x90f92706`), `to` = official zap, value = cap → "Paid on-chain ✓". Exercises the wallet UI path; **no real wallet, no funds, no broadcast** | 19:06 |
| `runs/` | (empty — no always-on runs; not an agent) | — |

## Labels used (see `PROTOCOL.md`)

- **measured** — computed from live Elysium state via `eth_call` and saved in receipts; reproducible arithmetic checked by `check-quotes.mjs`.
- **simulated, not broadcast** — every payment quote is an `eth_call` simulation. The wallet signature step is built but not exercised with funds: labelled **planned**.
- No LLM is used in any quote, route, bound, eligibility or payment decision.

## Known limits of this evidence

- Quotes are snapshots: prices and pools move. The graded run (18:18) and forward pass (18:47) differ while both pass the pre-written thresholds; the live app re-quotes every time.
- Gas is excluded from headline cost; the gas figures are historical third-party transactions, not our call.
- Only 4 baskets are in the graded set. The sweep covers 47 composites at $100; 5 priced composites are marked `inKindOnly` by Montra's API and were not attempted.
- No real wallet end-to-end payment exists yet. See `../LIMITATIONS.md`.
