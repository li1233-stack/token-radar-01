# Token Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/li1233-stack/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/li1233-stack/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)


A token launch radar for the make.fun bounty **token-radar-01**: it reads a sealed
DefiLlama snapshot of every protocol at or above $5M TVL, finds the ones that record
no token, ranks them by the implied value of the token they may one day issue, and
hands in a web dashboard with a farm plan for each one.

## How it works

`main.ts` (Node 22, standard library only) reads `input/snapshot.json`, scores the
board with the model in `lib/model.ts`, and writes `board.json`, `data.js`,
`dashboard/` and `screenshots/` plus `dossier.json` (via `vendor/makefun-board.ts`).

The board covers the whole 40-protocol watchlist and adds every further pre-token
protocol below the $50M floor that passes the watchlist's own test — 178 rows in all
on this snapshot — and sets the wrapped, staked and bridged products aside instead
of ranking them. Protocols whose token already trades are shown apart, at market value.

## The value model (radar-2)

`implied = TVL × category multiple × growth × maturity × breadth`

- **Category multiple**: the median market-cap / TVL of the live-token protocols in
  the same category, when at least three of them trade (fewer than three, and the
  category takes the global median instead, so one small live protocol cannot set
  the price of a whole category), shrunk toward the global median (weight 3) and
  clamped to 0.05×–1.50×. It is computed from the snapshot at run time, never
  written down in advance, so the same program prices a future snapshot from that
  snapshot's own market.
- **Growth**: the 7-day TVL change, clamped to −50%…+100%, weight 0.6.
- **Maturity**: 0.7 + up to 0.3 for up to 730 days tracked with no token.
- **Breadth**: +1.5% per chain, up to 8 chains.

Each row also carries a six-step farm plan with a cost and a time for every step,
generated from the protocol's own category, chains, TVL and age.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

The run is deterministic: the same snapshot always writes the same bytes.

## Dashboard

`dashboard/` is a static page with no network: a sortable, filterable board, a
detail view per protocol (value breakdown, farm plan, live comparables), the live
protocols shown apart, the model with its category multiples, and the set-aside list.

Implied values are this entry's own claims, from the snapshot as it stands — not
predictions that a protocol will issue a token, or when.

---

<sub>Entered on [make.fun](https://make.fun/?ref=li1233-stack&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
