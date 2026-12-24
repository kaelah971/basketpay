# Evidence — BasketPay

Every number quoted in the README or launch post lives in [`claims.json`](claims.json) with a kind, a receipt and a command that reproduces it.

## Claim kinds

- `measured`: computed from recorded data, tests or logs.
- `onchain`: verified from a live chain; receipt is a transaction hash or script output.
- `mainnet`, `testnet`, `live`: real execution environments.
- `modelled`: estimated from a model or assumptions; must be labelled as modelled everywhere.
- `simulated`: synthetic run.
- `planned`: not yet built or run.

## Check the ledger

```bash
python scripts/verify_claims.py --claims evidence/claims.json
python scripts/verify_claims.py --claims evidence/claims.json --run
python scripts/verify_claims.py --claims evidence/claims.json --markdown
```

## Receipts

- `receipts/`: raw logs, JSON, transaction hashes, screenshots, manifests.
- `runs/`: per-run records.
- Add one verification script per claim family where possible; no hand-edited numbers.
