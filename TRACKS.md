# Tracks and Prize Map — Montra Holidays 2026

Deadline for all tracks: **Fri 25 Dec 2026, 00:00 UTC** (7-day event, Fri 18 → Fri 25 Dec). Prizes paid in mYIELD on Christmas Day once winners are checked. One place per wallet per track; one wallet can place in several tracks and be paid together.

| Track | Prize | Slots / rules | What wins | Fit (1–5) | Competition guess | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| **Trade** | $5,000 | Top 10 paid ($1,250 / $900 / $650 / $500 / $400 / $350 / $300 / $250 / $200 / $200). Min 25 HYPE traded; counts launches with 10+ wallets traded. Anti-wash rules. | Most counted HYPE volume this week. | 1 | #10 already at ~613.5 HYPE volume; top 10 clustered 613–833 HYPE; places 11–25 hidden. | **Out.** Not reachable in ~5 hours without large capital and fees; wash-style round trips don't count and get withdrawn. |
| **Launch** | $5,000 | Top 5 paid ($2,000 / $1,250 / $750 / $600 / $400). Ranked by hourly-average market cap over the round's last 24h; needs ≥50 holders (bought + hold ≥0.05 HYPE) at the end. | A token launched this week, ranked by 24h-average market cap. | 1 | #1 TIDE $275.4K (345 holders); #2 Hype Casino $105.6K (85); #3 Smug Cat $4,155 (53). Places **4 and 5 open** ($600 / $400). | **Out.** Two open slots, but in ~5 hours that needs 50+ real holders and a > ~$4.2K 24h-average cap; not possible solo without an existing audience. |
| **Composites** | $5,000 pool (split not published) | Judged by the Montra team: "the most interesting real use of composites." Form: project (name, description, token status), how it uses composites + what makes it interesting, up to 4 links, Telegram. Not required to be a token. | A real, interesting use of composites. | 5 | **19 entries** at recon (was 6 → 15 → 19 in earlier snapshots). Visible repos listed below. | **Chosen.** Judged on idea + working artefact; a solo builder can ship a complete entry in a day; the field is mostly infrastructure/analytics, leaving consumer/payments use open. |

## Composites track — visible field at recon (24 Dec ~18:15 UTC)

| Entry | Repo / live | One-line what it is | Category | Implication for us |
| --- | --- | --- | --- | --- |
| Dowser | `jenzylove/dowser` · dowser.vercel.app | A vault token that rebuilds its composite by rule when a launch draws a crowd; live on Elysium. | Strategy / vault | Strongest visible entry; real live product. We cannot out-execute a live vault in one day; we can be the only payments use. |
| Montra Loom | `yuzuru99/montra-loom` · montra-loom.cloud.run | Multi-composite portfolio X-ray, anti-overlap HYPE mix planner, batched zap, exits, redeem builders. | Portfolio tooling | Covers X-ray, overlap, route-and-exit UX. Do not enter that wedge. |
| Montra Sky / Sextant | `ashanomage/montrasky` · montrasky.online | 3D map of every holder + route finder / cheapest way in and out of composites; claims 459 arbitrages taken by 3 bots. | Analytics + routing | Covers route-finding and arb framing. |
| Montra Sentinel | `itsolaph/montra-sentinel` | Router contract, safe harvest keeper, auditor, MCP server; live router on Elysium, 43-composite audit. | Execution infra + security | Covers rescue/skip exit, harvest, audit. |
| Montra LVR Lab | `Alvinagustus/montra-lvr-lab` · montra-lvr-lab.vercel.app | LP profitability / LVR leakage / rewardsInside yield terminal. | Analytics | Covers LP analytics. |
| Ziz | `kangmochi/ziz-montra` · ziz-montra.vercel.app | Flow reconciliation, weight overlap, supply split, read-only RPC verification. | Analytics | Covers flow/overlap analysis. |

Not visible among public repos at recon: a **payments / invoicing / gift** use. (The remaining ~13 entries may exist; we cannot know them. Even if one overlaps, our proof, live demo and honest limits are the differentiator.)

## Narrowest winnable slot

The Composites track is one open judged pool, not sub-themed. Within it, the narrowest wedge that is clearly ours: **"settling a third-party payment directly into a composite"** — the only entry (visible) that uses `zapIn`'s arbitrary `to` recipient to deliver shares to someone other than the payer. Tagline: *Get paid in a whole basket.*

## Multiple-submission check

Rule from the event page: "One place per wallet per track"; FAQ: "Can I win more than one track? Yes: one place per wallet in each track, paid together." One entry in Composites; no other tracks pursued (not feasible in the remaining hours).
