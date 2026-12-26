# Pre-Submission Audit — BasketPay (Montra Holidays 2026, Composites)

Run before submitting. Unchecked boxes are tasks or user-only steps (Telegram, pressing Send).

## Problem, user and demand

- [x] One-sentence pitch in plain words: **"Get paid in a whole basket."** (subtitle: invoice in dollars, client pays HYPE, you receive basket shares directly)
- [x] One named user/persona + cost + clock: crypto-native freelancer invoicing a $100–$500 client payment this week; cost = converting a single-token payment into a basket or holding all HYPE; clock = invoices payable now. **Persona is an example, not an observed customer** (stated).
- [x] Demand measured from the sponsor's own data: 53 composites / 52 priced / 32 unique holders / $33.6k held / 9 composite-quoted launches all at $0 volume / 4 recommended composite quotes. Limitation: freelancer demand unmeasured. (`DEMAND-RESEARCH.md`, `evidence/receipts/ecosystem-snapshot.json`)
- [x] Idea passed the 7-point filter; kill list recorded (`IDEA-SCORECARD.md`, 10 candidates).
- [x] Narrowest winnable track chosen: Composites (trade/launch ruled out), payments wedge open among visible entries (`TRACKS.md`, `WINNERS-TEARDOWN.md`).

## Sponsor stack and data

- [x] Newest primitives load-bearing with counterfactual: composites, `zapIn` (to/bounds/deadline/routes), factory `isComposite`, `assets`/`previewMint`, Montra API route hints/prices (`SPONSOR-STACK.md`).
- [x] "How Montra API data is used" table in README (endpoint → what it drives → fingerprint/receipt).
- [x] "How Montra technologies are used" table in README.
- [x] Attribution on every screen showing sponsor data: footer "Data by the Montra Public API and Elysium RPC (chain 99901)" on every page; pay page note. Raw API responses not republished; fingerprints stored in receipts.
- [x] No keys/secrets in repo (no `.env`; `.gitignore` covers `.env*`, `node_modules`, `dist`, `.vercel`).
- [x] Sponsor bugs/limits documented: docs vs live launch-quote discrepancy; reward-leg / wrapped-leg bound bug and fix; `eth_estimateGas` state-override limit (`SPONSOR-STACK.md` gaps, `DEVLOG.md`).
- [ ] Sent to Montra? Not yet — optional user action via competition Telegram/X.

## Bounded autonomy / trust (product signs with the user's wallet; no agent keys)

- [x] Least privilege: BasketPay holds no keys and no funds; the only signature is the payer's own wallet sending one exact call; no allowance or approval is requested for HYPE payments.
- [x] Deterministic code decides: all amounts, routes, bounds and checks are deterministic (`lib/montra.js`); no LLM anywhere in the quote or payment path.
- [x] Pre-action checks: `isComposite` against the pinned official factory; shares > 0; recipient not zero; fresh quote right before signing; bounded re-simulation; per-asset `maxSpend`; 10-minute deadline; `value = sum(maxSpend)`; wallet chain switched to 99901.
- [x] Outcome codes: quote errors are explicit messages; tx states `sending → confirming → done` / error; on-chain revert surfaces as "transaction reverted". No silent success.
- [x] "What it can never do" written: no custody, no key, no moving funds without the payer's signature, no setting arbitrary recipients inside a link beyond the payee address, no price manipulation by BasketPay. (`README.md` § How it works)
- [x] Limits/risks/disclaimers written: not affiliated/not financial advice; simulated only; wrong address irreversible; quotes move; payer needs HYPE on Elysium. (`LIMITATIONS.md`, site footer)

## Continuous proof

- Not an always-on agent; no scheduled runs; no run ledger required. `RUN-LEDGER-PLAN.md` is marked not applicable. Evidence is a frozen protocol + receipts + one-command re-check.

## Evidence and honesty

- [x] `evidence/claims.json` includes every README number; `python scripts/verify_claims.py --claims evidence/claims.json --run` → `RESULT: PASS | claims=9 errors=0 command_failures=0`; `npm run verify` → `VERIFY OK — receipts reconcile, thresholds hold`.
- [x] Every headline number has a baseline/comparator: invoice face value and redeem value (NAV) from `previewMint × leg USD`; sweep success rate; adversarial pass count; historical gas measured on real buys.
- [x] Labels correct: `measured` receipts with formulas; every payment quote labelled simulated (`eth_call`, no broadcast); wallet payment `planned`; no modelled numbers in headlines; gas excluded from headline and labelled.
- [x] Limitations, what the evidence does not show, what failed, and what is open are published (`LIMITATIONS.md`, README "What failed / still open").
- [x] Devlog dated with errors and fixes (pre-fix sweep 39/47 kept; wrapped bound fix; Vercel SSO block; import error; `eth_estimateGas` limit). Forward pass recorded (`quotes-forward-summary.json`).
- [x] Protocol written before graded run; post-hoc changes appended with timestamps (`PROTOCOL.md`).

## README, video and judge path

- [x] README opens with the 4-click judge path (live site → sample invoice → proof table → re-check command) and a 60-second verify block.
- [x] Clean clone works: `npm ci`, `npm run verify`, `python scripts/verify_claims.py ... --run` (checked in a fresh temp clone; expected output in README).
- [x] Proof table (number | meaning | receipt) generated from `evidence/claims.json` via `verify_claims.py --markdown` and matches the ledger.
- [x] "How each judging criterion is met" table filled for every reconstructed criterion (RUBRIC.md → README).
- [x] Demo video built (not required by the Composites rules): 2:53 narrated cut at `docs/demo/basketpay-demo.mp4`; explanation in `docs/demo/EXPLANATION.md`; ready as optional link 4 in the form.
- [x] README required sections complete; screenshots in `docs/screens/` (home desktop, pay sample, create, mobile).
- [ ] Public launch post: drafted in `LAUNCH.md`, **not posted** (not required by the Composites rules; user's call).
- [x] Live URL checked: production 200, master UI check in headless Chrome, sample pay page, create link, invalid link, mobile 390px no overflow, 0 console errors (`evidence/receipts/ui-check.log`).
- [ ] Submitted with buffer: **user must fill Telegram and press Send** (target 23:00 UTC, deadline 00:00 UTC). Save confirmation.

## Final gut check

- [x] Would a rushed judge find and believe the headline in 60 seconds? Yes: hero + live quote above the fold; proof section; README proof table + 4 clicks.
- [ ] Does one real action (not only simulation) exist? **No** — labelled honestly; cannot be done without the user's funded wallet. Weakest point vs Dowser/Sentinel.
- [ ] Product running through judging? Site is static/serverless on Vercel; stays up unless the user removes it. Uptime not guaranteed.
- [x] Judge simulation (rushed / skeptic / sponsor / operator) run and gaps recorded in `RUBRIC.md`; the open gaps are the real-wallet test and sending the findings to Montra.
