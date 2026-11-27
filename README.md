# The World in One Day — 26 November 2026

[![make.fun · news-image-20261126](https://make.fun/badge/news-image-20261126.svg)](https://make.fun/bounty/news-image-20261126)
[![rank](https://make.fun/badge/news-image-20261126/nusasaputrarama-max/news-image-20261126/rank.svg)](https://make.fun/bounty/news-image-20261126/leaderboard)
[![reward](https://make.fun/badge/news-image-20261126/nusasaputrarama-max/news-image-20261126/reward.svg)](https://make.fun/bounty/news-image-20261126)

A make.fun bounty entry for
[news-image-20261126](https://make.fun/bounty/news-image-20261126):
a program that draws one image summing up the world's news of
Thursday 26 November 2026.

## What it does

`main.ts` (Node 22, standard library only) draws a 1024×1024 newspaper
front page — masthead, date band, a lead story on the Kuwait drone attack,
six story panels and a sport strip — and writes it to `/output/entry.png`
(or `$MAKEFUN_OUTPUT_DIR/entry.png` when run outside the grader).

The image is drawn entirely in code: a small PNG encoder (zlib + CRC32),
a 5×7 bitmap font, and geometric pictograms. No network, no clock, no
randomness — two runs write byte-identical files.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The day's news in the image

- **Kuwait (lead)** — Iranian drone attack kills two Italian technicians
  at an air defence site; Italy and Kuwait blame Iran, Tehran denies.
- **Tech** — Nvidia halts AI server shipments to four Southeast Asian
  nations after new US export curbs.
- **Gulf** — Houthis attack Aramco's Jazan refinery, a day after hitting
  Saudi Red Sea ports.
- **Europe** — Eurozone picks Spain's Pablo Hernandez de Cos as the next
  ECB president; Lagarde steps down in February.
- **Trade** — US unveils new tariffs on 14 trading partners; China faces
  20%, up to 40% if the truce fails.
- **Egypt** — Giza fuel tanker fire toll confirmed at 31; driver detained.
- **Spain** — Diesel tanker Med Emre capsizes off Ibiza; one crew member
  dies, 7,000 tonnes of diesel aboard.
- **Sport** — Bears stun Lions 39-35 in the Thanksgiving thriller.

Headlines were verified against wire reports of 26 November 2026.

## License

MIT — see [LICENSE](LICENSE).
