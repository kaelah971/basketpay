# Visible-field teardown — Montra Holidays 2026, Composites track

**No winners have been announced yet** (judging happens at the end of the holidays, 25 Dec 00:00 UTC). This file tears down the **publicly visible competing entries** found on GitHub on 24 Dec 2026, what patterns repeat, and what BasketPay must (and does) answer. It is a map of the visible field, not a claim about all 19 entries.

## Visible entries

| Entry / team | What it is (from its public README) | Sponsor primitives used | Proof / live artefact | What to learn / copy |
| --- | --- | --- | --- | --- |
| **Dowser** (`jenzylove/dowser`) | One token (DOWSER) that holds one Montra composite at a time and rebuilds it by rule: when a new launch gets 50+ buyers in 2 minutes under 1.5× launch price, the vault opens a new composite and moves every holder into it. Live vault on Elysium + demo video on X. | Factory-created composites, zap buys, in-kind redeem, vault lineage on chain. | Live site, vault address, move ledger, "Proof" page, public run history. | A real rule-driven product with live vault and public moves. Strongest visible execution. Judges may reward real on-chain state and a memorable thesis. |
| **Montra Loom** (`yuzuru99/montra-loom`) | Multi-composite look-through X-ray, anti-overlap / HHI-minimising HYPE mix planner, 1-signature batch `zapIn`, wallet X-ray, exit (`zapOut`/redeem), harvest checks, market-flow alerts, JSON API. | Registry-verified factory/zap, Multicall3 batching, zapIn/zapOut/redeem/harvest. | Live cloud-run app; "live-simulated" checkout; tests. | Very broad surface; pre-empts X-ray, overlap and routing. Copy: strict contract verification against pinned code hashes; honest "no custom contracts" stance. |
| **Montra Sky + Sextant** (`ashanomage/montrasky`) | 3D map of ~1.44M holder wallets; Sextant route finder quoting all ways in/out of composites on chain and executing them; arbitrage when pools drift. Flags: "459 composite arbitrages; three bots took every one." | Composite pools, zap routes, holder indexing, gift + swap + harvest flows. | Live site, holder graph, arbitrage-toast screenshots. | Data-led hook: one number ("459 arb… 3 bots") names a gap nobody else serves. Copy: hook with a measured number, not adjectives. |
| **Montra Sentinel** (`itsolaph/montra-sentinel`) | Dual-venue execution router, `safeHarvest` keeper, bytecode-pinned auditor, emergency `skipMask` exit plan, HyperCore basis guard, MCP server + dashboard. Deployed `MontraSentinelRouter` on Elysium with live harvest transactions. | Registry pins, factory, zap, PoolManager, harvest, redeem. | Live router address + deploy tx + two real `safeHarvest` txs; fork tests; 43/43 audit. | Real on-chain deployments are proof of depth. Copy: pin code hashes and publish the addresses/txs; report host/product bugs (here: claim-leg failures). |
| **Montra LVR Lab** (`Alvinagustus/montra-lvr-lab`) | Quantitative LP terminal for composites: LVR leakage, fee vs LVR, `rewardsInside` yield buffer, LP simulator, toxic-flow pairing. 100% static client on the public API. | Composites API, PoolManager fee tiers, rewardsInside. | Live Vercel app, methodology drawer, JSON/CSV export. | Strong methodology transparency and spoiler: the analytics corner is crowded. |
| **Ziz** (`kangmochi/ziz-montra`) | Flow reconciliation (minted − redeemed = Δ supply), weighted overlap matrix, supply split, provenance rail with live RPC verification. | Composites API, chain reads (`isComposite`, `assets`, `claimMask`, `previewRedeem`). | Live Vercel app, read-only, no wallet needed. | Copies the "measure your own data, show provenance" method. Another analytics corner already taken. |

Also seen: the live composite **Dowser 5** (`0x5123…2e07`) is a vault-of-flagships composite ("60% cash and 10% each in Bedrock, Elon, Megacap, Compute") — composite-of-composites is already in the field.

## Repeated patterns among the visible entries

1. **Most of the visible field is trading infrastructure or analytics** — routers, X-ray/overlap, LP/LVR, flow reconciliation, harvest keepers. Almost every one requires a connected wallet or a quantitative reader.
2. **The strongest entries ship a live artefact with a public, checkable record**: a live vault with moves (Dowser), a deployed router with tx hashes (Sentinel), a live app (all of them). Judges will be comparing "what actually ran".
3. **Claims that make the field memorable are measured, not adjectives**: "459 arbitrages, three bots", "43/43 verdicts", "6/6 pins", "106 runs, 0 missed" in the wider corpus. A single number with a hook travels further than a feature list.
4. **Honesty and methodology sections are common in the strong entries** (LVR Lab's methodology drawer, Sentinel's audit verdicts, Ziz's provenance rail) and rare in weak ones.
5. **Nobody visible is building a payments, invoicing, gift or merchant use** — the visible field stops at trading, holding and analytics. That is the open wedge.
6. **No visible entry is itself an app that a non-DeFi person would open unprompted.** Every visible app asks the visitor to care about routes/weights/LVR first.

## What judges are likely asking (and how BasketPay answers)

| Judge question | Visible field | BasketPay answer |
| --- | --- | --- |
| "Who is this for?" | Composite traders, LPs, terminal users, composite holders | A crypto-native freelancer/creator getting paid, and their client. Named persona + invoice flow. |
| "What is new / interesting?" | X-ray, batch zap, router, LP metrics, rule vault | The first payment rail settled in composite shares using `zapIn(to = payee)`; no new contracts. |
| "Did it actually work?" | Live apps, deployed router, vault moves | 12/12 bounded mainnet simulations, $100 median +28.5 bps (worst +55), 10/10 adversarial checks, live public app; 47-composite sweep. **No broadcast transaction** — stated honestly everywhere. |
| "Is it honest?" | Methodology / audit sections | Frozen protocol written before the run, pre-fix sweep failures kept on disk, forward pass, limitations with open items. |
| "Would we feature it?" | Strong: Dowser, Sentinel, Loom | It shows the zap's `to` recipient and composite redeemability doing a job a normal token cannot: you can't get paid in a basket without a basket. Consumer-friendly demo on Christmas week. |

## What one thing BasketPay lacks compared with the top visible entries

**A real broadcast transaction / live money movement.** Dowser has live vault moves; Sentinel has deployed transactions. BasketPay's evidence is mainnet-state simulations with no signature. We cannot fix this without the user's funded wallet in the time left; it is labelled `planned` openly rather than hidden. Everything else — working app, real chain reads, fresh quotes, fail-closed tests, public repo, receipts — is in place.

## Patterns to copy into our packaging (done)

- A single memorable line: **"Get paid in a whole basket."**
- A hook number in the first seconds: **12/12 quotes, +28.5 bps median at $100.**
- Proof above story; a 4-click path; receipts and a one-command re-check.
- Publish failures: pre-fix sweep 39/47, then fixed and re-run; no real wallet payment; docs discrepancy.
- Real execution beats simulation: stated where it is real (mainnet state) and where it is not (no broadcast).
