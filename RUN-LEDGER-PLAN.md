# Run-Ledger Plan — not applicable

BasketPay is **not an always-on agent** and does not move money on its own. It is a stateless quote API plus a browser page where the user's own wallet signs one transaction. There are no scheduled runs, no keeper keys, no hot wallet, no stored funds and no LLM in the decision path, so the Harvo-style run ledger, hash-chain/anchor, watchdog and dry-run ledger items do not apply here.

What replaces them for trust:

- **Every quote is saved as a receipt** with block number, API fingerprint, spent/max arrays, calldata and SHA-256 (`evidence/receipts/`).
- **One-command re-check** recomputes the numbers, bounds and aggregates from receipts (`npm run verify`), and `--live` re-quotes the 12 cases against the chain.
- **Bounded authority:** the only action a user can take is the exact `zapIn` call the quote simulated, with per-asset `maxSpend`, `value = sum(maxSpend)` and a 10-minute deadline. No approval, no custody, no BasketPay key.
- **Fail-closed:** 10 adversarial cases (zero shares, non-composite, zero recipient, missing route/leg, bound violation, HTTP 400s) are tested and receipted. The engine never guesses a leg amount or route.
- **Honest gap:** no transaction has been broadcast; the checkout is `planned` until a funded wallet tests it.

If BasketPay later adds a keeper or an always-on invoice watcher, it would need: scoped session keys / capped permissions, a published run ledger (including skips), hash-chain + anchor, watchdog, and a no-key dry run — see the `hackathon-win-system` skill's `references/harvo-playbook.md` for the full pattern.
