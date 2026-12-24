# Demand Research — BasketPay (Montra Holidays 2026, Composites)

Question: before committing the sprint, what does **Montra's own public data** say about who could use BasketPay and how big the rails are? This is a supply/ecosystem measurement, not a survey of freelancers. It is honest about what it cannot show.

## What was measured

- **Source:** Montra public API (`https://api.montramarkets.xyz`), read-only, no key. Snapshot saved at **24 Dec 2026, 18:32:55 UTC** in `evidence/receipts/ecosystem-snapshot.json` by `scripts/evidence-ecosystem.mjs`.
- **Population:** every composite Montra's indexer lists (`/api/composites?limit=100&show=all`, n = 53), every quote asset Montra lists (`/api/quotes?limit=100`, n = 54), and every token launched against a composite quote (`/api/tokens?quote={address}` for the four Montra-made composites).
- **Why this population:** BasketPay can only settle in composites that exist, are priced, and have a zap route. The freelancer side cannot be sampled from Montra's API.

## Findings (measured)

| Metric | Value | Receipt field |
| --- | --- | --- |
| Composites listed | **53** | `composites.listed` |
| Composites with a USD value | **52** | `composites.priced` |
| Composites with a Uniswap v4 pool | **26** | `composites.withPool` |
| Composites made by Montra | **4** (BEDROCK, ELON, MEGACAP, COMPUTE) | `composites.byMontraCount` |
| Unique wallets across all composites | **32** | `composites.totals.uniqueHolders` |
| Dollars held in all composites | **$33,568** | `composites.totals.heldUsd` |
| Dollars held in Montra's 4 composites | **$32,863** (97.9% of all) | `composites.byMontraHeldUsd` |
| Largest single non-Montra composite by value held | **$231** (AGRES) — the long tail is tiny | `composites.top` |
| Recommended composite launch quotes | **4** (ELON, BEDROCK, COMPUTE, MEGACAP; `recommended: true`) | `launchpadQuotes.compositesListed` |
| Tokens launched with a composite as quote | **9** (Dec 12–13 2026: 1 in BEDROCK, 4 in ELON, 4 in COMPUTE) | `quotedLaunches.total`, `byQuote` |
| Those 9 tokens with any 24h volume | **0** | `quotedLaunches.withAny24hVolume` |
| Those 9 tokens with any holder | **4** | `quotedLaunches.withHolders` |
| Docs vs live | `/docs/launch-quotes` and the FAQ say no composite is listed as a launch quote today; the live `/api/quotes` lists 4 as recommended and 5 more as listed | `launchpadQuotes.compositesListed` |

Additionally, the **BasketPay sweep** (same day, 18:38 UTC, `evidence/receipts/sweep-summary.json`) shows how many composites can actually be quoted for a $100 payment: **47 of 52 priced composites** are marked zap-reachable (`inKindOnly == false`); all 47 quote after the bound fix. Five priced composites are `inKindOnly`; the long tail beyond the four flagships costs +100 to +201,783 bps at $100, so only **6 composites** (4 flagships + AGRES + AI) meet BasketPay's "trusted, zap-reachable and holding ≥ $100" filter in the create form.

## What this means for BasketPay

- **The rails exist and work today**: 4 liquid-enough flagship composites made by Montra, each a real quote asset on the launchpad, with enough depth to quote a $100 invoice at a median +28.5 bps and a $500 invoice at up to +77 bps (graded run).
- **The audience inside the sponsor's data is small**: 32 unique wallets hold any composite; almost all value sits in Montra's own four. Composites are new (mainnet since ~late Nov 2026, house composites created 4 Dec 2026).
- **Composite-quoted launches are a live capability with near-zero demand so far**: 9 test launches, $0 volume. That weakens a "launch in a basket" idea and is consistent with choosing payments over launching.
- **BasketPay's addressable customer is not in this dataset.** Freelancers and studios who invoice crypto clients are not visible to Montra's API; no survey, no landing-page conversions, no sign-ups exist. "Would a freelancer ask a client to pay in a composite?" is a thesis, not a measured demand. That is the weakest point in the idea filter and is labelled as such in `IDEA-SCORECARD.md` and `RUBRIC.md`.
- **Implication for the build:** zero BasketPay fee, no new contracts, no account, a link with no backend. The first users have to come from crypto-native freelancer circles (Elysium/Hyperliquid/Farcaster/X), not from the current 32 composite holders.

## One-stat summary (with caveat)

> **53 composites exist; 4 hold 98% of the $33.6k in them, across 32 unique wallets; all 47 zap-reachable priced composites quote a $100 invoice (median +20 bps) — but 0 of 9 composite-quoted token launches have any volume, and freelancer demand for basket invoicing is unmeasured.**

## What was not done

- No user interviews, no landing-page funnel, no willingness-to-pay test, no traffic.
- Snapshot is one moment (24 Dec 2026 18:32 UTC); held amounts move with prices and flows. Rerun `node scripts/evidence-ecosystem.mjs` to refresh; `check-quotes.mjs` validates the stored snapshot's internal consistency, not live drift.
