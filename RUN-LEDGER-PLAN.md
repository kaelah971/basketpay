# Always-On Agent / Run-Ledger Plan — BasketPay (Montra Holidays 2026)

Fill this before deploying any agent that runs on a schedule, acts on a user's behalf, or moves funds.
Read: `references/harvo-playbook.md` sections 5–6.

## 1. What the agent does and for whom

- Named user + dated clock:
- The agreed action the agent performs:
- The trust trade-off it removes:

## 2. Permission and bounds (enforced outside the app's optimism)

- Permission mechanism: <e.g. capped SPL `ApproveChecked` / OAuth scope / virtual card with caps / signed mandate>
- Caps: <per action, per day, total, fee, frequency>
- Expiry / revocation path:
- What the agent can NEVER do (plain list for README):
- What happens if the agent's key is compromised:

## 3. Deterministic decision and preflight checks

- Decision rules: <plain code, no LLM in the decision>
- Pre-action checks (all must pass before send/act):

| # | Check | Pass threshold | Recorded field | Failure outcome code |
| --- | --- | --- | --- | --- |
| 1 | Simulation / dry-run returns no error | | | `SIM_FAILED:...` |
| 2 | | | | |
| 3 | | | | |

- Other guards: slippage / amount / fee caps, allowlists, one-per-period, safety checks
- Outcome codes (success, skip, fail, missed, replaced, revoked):

## 4. LLM fencing

- What the LLM is allowed to write:
- Numeric checker rule (reject unrecorded numbers):
- Fallback copy (template) and label:
- Is the reason hashed with the run? Yes/No

## 5. Public run ledger

- Run schedule: <e.g. every 30 minutes>
- Every-run publication path: <repo/data branch/link>
- What each run file records: <run id, timestamp, wallet/account, data source fingerprints + values used, decision, outcome code, reason, checks, tx/receipt, fees, prev hash, this hash, anchor>
- Hash chain rule:
- Anchor / receipt mechanism: <e.g. Solana memo, timestamped log, signed commit>
- Repair policy for missing anchors (labelled repair memo, no rewriting history):
- Watchdog: <interval, threshold, MISSED record, restart>
- Verify page URL + `verify` command + expected output:
- Stats command (`npm run stats` or equivalent) that rewrites the README stats block:

## 6. Dry run without keys or money

- Public URL:
- Which real public data it uses:
- What it simulates:
- Labels shown ("SIMULATED, NOTHING SENT"):
- What the judge learns from it:

## 7. First real action and early operation

- Own test account/wallet action plan (small cap):
- First real user action plan (how they sign once, what they see):
- Launch the scheduler date/time (must leave days for the record to accumulate):
- Reliability headline target: "N runs since <date>, 0 missed, M actions, K real users/wallets"
- Failure disclosure policy: every failed send/skip/missed slot is published; fixes logged with dates.

## 8. Legal / domain labels and variants

- Jurisdiction / segment variants:
- Disclaimers ("not tax/legal/financial advice"; testnet/real; eligibility):
- Required attribution on every screen showing sponsor data:
- How sponsor data terms are respected (fingerprints vs raw responses):

## 9. Tests and launch

- Unit tests:
- Simulation / mainnet-read-only tests:
- Browser tests:
- Demo video target (must be strictly under event limit):
- Bugs/edge cases already seen (append):
