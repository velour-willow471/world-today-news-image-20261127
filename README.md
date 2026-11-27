[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/velour-willow471/world-today-news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/velour-willow471/world-today-news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

# The World Today — Friday 27 November 2026

A one-day newspaper front page summing up the world news of
**Friday 27 November 2026**, drawn from scratch in pure Node (standard
library only) by `main.ts`. Running it writes one deterministic
1024×1024 PNG to the output directory.

## The day's stories

| Story | What the image says |
|---|---|
| Kuwait | Two Italian technicians are killed in a strike Kuwait and Italy blame on Iran. Tehran denies any role. It is the second such attack blamed on Iran in Kuwait this month. |
| Gaza | Israeli strikes kill 10 in Gaza, including a senior Hamas official. Hamas weighs its response. |
| United Kingdom | Net migration falls to 77,000 in the year to June, the lowest since 1997, official figures show. |
| Spain | One person dies and 17 crew are rescued after a diesel tanker carrying up to 7,000 tonnes capsizes off Ibiza. |
| United States | A nor'easter lashes the East Coast, cutting power to hundreds of thousands. The 100th Macy's parade moves to Saturday. |
| France | A French court orders actor Gerard Depardieu to stand trial over an alleged rape in 2018. |
| Also today | Black Friday shoppers cautious as inflation bites; Gukesh and Sindarov draw Game 3 of the chess title match. |

Every story was verified against at least two independent reputable
sources (Reuters, BBC, CNN, The New York Times, The Times, Al Jazeera,
The Hindu) on 27 November 2026.

## Run it

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024×1024, under 1 MiB). Two runs write
identical bytes.

## How the image is made

`main.ts` holds a tiny raster canvas, a hand-drawn 5×7 pixel font, six
small flat-colour scene illustrations (drone and radar, Gaza skyline,
falling migration bars, capsized tanker, storm cloud, courthouse) and a
PNG encoder built on Node's built-in `zlib`. No network, no
dependencies, no randomness.

## License

MIT — see `LICENSE`.
