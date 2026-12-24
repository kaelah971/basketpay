# Demand Research — BasketPay (Montra Holidays 2026)

Date started: 2026-12-24
Status: draft / measured / final
Script: `scripts/<demand_sample>.py` (or link)
Read before filling: `references/harvo-playbook.md` section 4.

## The question

- Population: <who exactly, e.g. wallets that swapped through Jupiter in one week>
- Problem proxy: <what measurable condition means they have the problem, e.g. holds a coin with a >= $100 unrealised loss>
- Claim we want to test: "Among <population> in <window>, at least 1 in N has <problem>."

## Data sources and terms

| Source / endpoint | What it returns | Terms / attribution notes | Keys needed? |
| --- | --- | --- | --- |
| | | | |

- Raw data stored where (aggregate only; no PII; no raw API responses if terms forbid):
- Attach attribution exactly as required by the sponsor:

## Sampling method

- Sample frame: <where the IDs come from>
- Sampling rule: <random, every k-th, first N sorted by, etc.>
- Window / dates / filters:
- Sample sizes: Sample 1 n = __; Sample 2 n = __
- Why this frame is not all users (selection bias):

## Results

| Sample | n | Meeting proxy | Rate | 95% Wilson CI (or min–max across samples) | 1 in N | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
| Combined | | | | | | |

### Segments (optional, report the weak ones too)

| Segment | n | Rate | 1 in N | What it changes |
| --- | --- | --- | --- | --- |
| | | | | |

## Confounders and checks

- Does one token / wallet / venue / day drive it?
- Does a neutral or prior-period comparison change it?
- Does the proxy over-count (e.g. wallets not people, eligibility not filtered)?
- What we could not test:

## Headline demand sentence (with n, date, source, caveat)

<e.g. "In two samples of 253 and 240 wallets that swapped through Jupiter in one week (13 Dec 2026), between 1 in 16 and 1 in 27 held a crypto loss of $100 or more - about 1 in 20. Sample covers Jupiter swappers, not all Solana traders; tax eligibility not filtered.">

- Limitation sentence to publish with the stat:
- Where it appears: README first screen / launch post / demo script / landing FAQ

## Decision

- Go / reshape / kill:
- If reshape, the new segment or user to target:
- Next three actions:
