<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo/aerosync-dark.svg">
    <img src="assets/logo/aerosync-light.svg" alt="" width="88">
  </picture>
</p>

# AeroSync

What does one closed runway do to a day of flying? AeroSync replays a real day of flights by Indian airlines. Close an airport or hold a plane, and it shows every later flight that would leave late.

[Open AeroSync](https://obstinix.github.io/aerosync/) | [Demo video](https://github.com/obstinix/aerosync/releases/download/v2.0.0/aerosync-demo.mp4)

![Delhi is closed for three hours. A headline gives the number of late flights, next to a map of India drawn by its flight routes.](assets/screenshots/day.png)

## Features

- Six real days in December 2026, with about 2,800 flights by 630 aircraft each
- Close up to five airports, or hold single flights
- Follows each delay through the rest of the aircraft's day, and separates direct delays from knock-on delays
- Finds aircraft swaps within an airline that would save the most time
- Plays the day on a map, and shows every aircraft on a board
- A link keeps the whole scenario

## How far to trust it

The replay rests on one rule: an aircraft cannot leave before it has landed and been turned around. That rule was tested on real delays from three days it was not fitted on.

| Average error for the next departure of a late aircraft (420 flights) | Minutes |
|---|---:|
| AeroSync | 13.8 |
| Assuming the same delay again | 22.7 |
| Assuming it leaves on time | 23.9 |

Crew hours, passengers, spare aircraft, cancellations, diversions and foreign airlines are not in the data, so they are not in the model. Some flights are missing, because receivers do not hear every aircraft. [How it works](https://obstinix.github.io/aerosync/#/about) has the numbers. AeroSync is not connected to any airline and is not for planning real flights.

## Run it

Needs Node.js 24.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Tests the replay, the swap search and the flight files |
| `npm run e2e` | Tests the site in a browser |
| `npm run backtest` | Repeats the test above and writes its result for the site |

## Rebuild the flights

Needs Python 3.11 and about 25 GB of downloads. Only the aircraft registered in India are kept, about 300 MB.

```
python data/fetch.py 2026-12-14 2026-12-20
python data/build.py
npm run backtest
```

| Folder | Contents |
|---|---|
| `data/` | Turns position reports into flights |
| `public/data/` | The finished flight files |
| `src/engine.ts` | The replay and the swap search |
| `src/pages/` | The site, in React |

## Sources and licence

The code is under the [MIT licence](LICENSE). The flight files are derived from [adsb.lol](https://www.adsb.lol/) and stay under the [Open Database License](public/data/LICENSE.md). The typeface is [B612](https://b612-font.com/), made for cockpit displays, under the SIL Open Font License.
