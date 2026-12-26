<a href="https://obstinix.github.io/aerosync/"><img src="assets/readme/banner.webp" alt="AeroSync. What does one closed runway do to a whole day of flying? India at night, with every late flight of one day glowing orange from Delhi across the country."></a>

AeroSync replays a real day of flights by Indian airlines as a film. Close an airport, and it works out every later flight that would leave late because its aircraft was still stuck somewhere else.

On 16 December 2026, closing Delhi from 05:30 to 08:30 makes **269 flights** late. Only 95 of them are held up directly. The other **174** are late because their own aircraft came in late from an earlier flight.

**[Open AeroSync](https://obstinix.github.io/aerosync/)**

<img src="assets/readme/loop.webp" width="100%" alt="A looping recording. Delhi's lights go out at 05:30, waiting aircraft gather there, the sun rises, the delay spreads across India, and the day ends as one long exposure.">

<sub>The key moment, shortened. After 10:00 it jumps to the end of the day.</sub>

## Contents

- [What you can do](#what-you-can-do)
- [How a delay travels](#how-a-delay-travels)
- [From radio signals to flights](#from-radio-signals-to-flights)
- [How far to trust it](#how-far-to-trust-it)
- [How the film is drawn](#how-the-film-is-drawn)
- [Built with](#built-with)
- [Run it yourself](#run-it-yourself)
- [What it leaves out](#what-it-leaves-out)
- [Sources and licences](#sources-and-licences)

<img src="assets/readme/line-1.svg" width="100%" alt="">

## What you can do

### Close an airport

<img src="assets/readme/close.webp" width="100%" alt="Delhi seen from the south at 08:16, with the Himalaya behind. 67 waiting aircraft are gathered around the closed airport as orange lamps, and red trails approach it.">

Press any Indian airport on the land, or find it by name. Its city goes dark, and aircraft that should have left gather around it as embers. Up to five airports can be closed at once.

The line at the bottom is the whole day. Drag the sun to move through time, and the two orange handles to change the closed hours. Every dot is one late flight, at the time it leaves: **red** if it was held up directly, **orange** if its aircraft came in late.

### Wind the watch

<img src="assets/readme/watch.webp" width="100%" alt="The clock reads 10:49. Beside it is a watch with an orange arc over the hours in which Delhi was closed. Its long hand has a small orange handle.">

Spin the long hand, and the day winds on or back with it: one turn is an hour. Give it a flick, and it runs on until it comes to rest. The short hand moves half a day a turn. The orange arc on the dial marks the closed hours.

### Follow one aircraft, and hold its flights

<table>
<tr>
<td width="50%"><img src="assets/readme/follow.webp" alt="The film follows aircraft VT-ICB from Delhi to Deoghar, 84 minutes late. Its eight flights lie on the day line."></td>
<td width="50%"><img src="assets/readme/hold.webp" alt="The list of flights of VT-ICB. The third is held for an hour and a half, and the five after it are late."></td>
</tr>
<tr>
<td>Press an aircraft in the air, or find it by tail, flight, airline or city. The film follows it, and its flights appear on the day line. The pale lines show when it really flew.</td>
<td>Drag a flight later on the day line, or use − and + in its list. Everything the aircraft still had to do that day follows from it. Up to eight flights can be held.</td>
</tr>
</table>

### See what it did

<table>
<tr>
<td width="50%"><img src="assets/readme/worst.webp" alt="Columns of light stand on the land, one for each airport. Delhi's is by far the tallest, with 300 hours lost."></td>
<td width="50%"><img src="assets/readme/chains.webp" alt="The longest chain of delays: VT-ICB, eight late flights, lit in gold from Delhi to Deoghar, Jharsuguda and Nagpur."></td>
</tr>
<tr>
<td><b>Worst hit airports.</b> Each column is as tall as the time lost by flights leaving there. Red began at that airport, orange came in with a late aircraft.</td>
<td><b>Longest chains.</b> One late flight, and every flight it made late, with places and times.</td>
</tr>
<tr>
<td><img src="assets/readme/swaps.webp" alt="With eight aircraft swaps, 245 flights are late instead of 269."></td>
<td><img src="assets/readme/whole.webp" alt="The whole day in one long exposure. Late flights glow orange, all others are pale."></td>
</tr>
<tr>
<td><b>Swaps that help.</b> Two aircraft of one airline and type can trade the rest of their day. In the example, 8 swaps save 66 h 40 min of 548 h 39 min. One press compares the day with and without them.</td>
<td><b>The whole day.</b> The film ends in a single long exposure, with every late flight glowing.</td>
</tr>
</table>

### On a phone

<img src="assets/readme/phones.webp" width="100%" alt="Three phone screens: Delhi closed, one aircraft followed, and the worst hit airports.">

### Share it

The address holds the scenario, so a link shows someone else the same day.

| Part | Meaning | Example |
|---|---|---|
| `day` | One of six days, 15 to 20 December 2026 | `day=2026-12-16` |
| `close` | Airport, start and end, in minutes after 04:00 in India | `close=DEL.90.270` |
| `hold` | Aircraft, which of its flights (counted from 0), and minutes | `hold=VT-ICB.2.90` |
| `follow` | The aircraft the film follows | `follow=VT-ICB` |

Swaps are not part of the link.

### Without a mouse

| Key | What it does |
|---|---|
| Tab | Moves through airports, the watch, handles, flights and buttons |
| Space | Plays and pauses the film, unless a button is selected |
| Arrow keys | Move the sun by 10 minutes and the watch by 5. Closed hours and held flights move by 15 |
| Page Up, Page Down | An hour on the watch. Everything else moves four times as far as with the arrow keys |
| Home, End | The start and the end of the day, with the sun selected |
| Escape | Closes a panel or the result |

With reduced motion switched on in the system, the film waits to be started and the camera stays still. The result is also given as text for screen readers.

<img src="assets/readme/line-2.svg" width="100%" alt="">

## How a delay travels

One rule carries everything: **an aircraft cannot leave before it has landed and been turned around.** A late arrival makes the next departure late, unless the gap on the ground is long enough to absorb it.

The replay takes the flights of all aircraft in order of time and asks the same questions of each:

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':30,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','tertiaryColor':'#141821','edgeLabelBackground':'#141821','fontFamily':'Georgia, serif'}}}%%
flowchart TD
    A["Take the earliest flight<br/>that is still waiting"] --> B{{"Has its aircraft landed<br/>and been turned around?"}}
    B -- "not yet" --> C["Wait for the aircraft<br/><b>knock-on delay</b>"]
    B -- yes --> D{{"Are both airports open,<br/>at takeoff and at landing?"}}
    C --> D
    D -- no --> E["Wait until it can fly<br/><b>direct delay</b>"]
    E --> F
    D -- yes --> F{{"Is there a free slot<br/>at both airports?"}}
    F -- no --> G["Try again<br/>5 minutes later"]
    G --> D
    F -- yes --> H["Take off, and keep<br/>the real flying time"]
    H --> I["Note how late it is,<br/>and where the delay began"]
    I --> J["Queue the next flight<br/>of the same aircraft"]
    J --> A
```

- **Turnaround.** The time that the quickest tenth of that aircraft type managed in the six days, from landing to takeoff: 45 minutes for an A320neo, 29 for an ATR 72. If the crew was really quicker that day, the replay allows the quicker time.
- **Slots.** Flights that have been moved must find room. An airport handles at most as many takeoffs and landings in a quarter of an hour as in its busiest quarter hour of the six days. So after a closure, the backlog clears in a queue.
- **Beginning.** Every late flight remembers the flight where its delay began. That is how direct and knock-on delays are told apart, and how the chains are found.
- **Late** means 15 minutes or more.
- **Nothing changed, nothing moved.** An undisturbed day replays exactly as it was flown. A test checks this for all six days.

**The swap search** looks at pairs of aircraft of the same airline and type that stand at the same airport. It judges the 40 most promising pairs by a full replay, keeps the best, and starts again: up to 8 swaps, as long as each saves at least 30 minutes. That finds good swaps, not provably the best ones. It runs in a web worker, away from the film.

The engine is one file without dependencies: [`src/engine.ts`](src/engine.ts).

<img src="assets/readme/line-3.svg" width="100%" alt="">

## From radio signals to flights

Aircraft broadcast their position. Volunteers receive it, and [adsb.lol](https://www.adsb.lol/) publishes it. Nobody publishes which airport each flight used, so that has to be worked out.

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':30,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','clusterBkg':'#0b0e15','clusterBorder':'#5b4a3a','titleColor':'#fff4e2','tertiaryColor':'#0b0e15','tertiaryTextColor':'#fff4e2','edgeLabelBackground':'#141821','fontFamily':'Georgia, serif'}}}%%
flowchart TD
    subgraph SRC [Open sources]
        P["Position reports<br/>adsb.lol, 14 to 20 December"]
        R["Published routes<br/>Virtual Radar Server"]
        O["Airports<br/>OurAirports"]
    end
    subgraph PY ["Python, data/"]
        F["fetch.py<br/>keeps aircraft registered in India"]
        S["Cut each track into<br/>stretches under one flight number"]
        E["Find the airport at each end:<br/>seen, or inferred from evidence"]
        T["Estimate takeoffs and landings<br/>that no receiver saw"]
        X["Leave out what does not fit"]
    end
    subgraph PUB ["public/data/"]
        D["Six days of flights"]
        L["limits.json<br/>turnarounds and slots"]
        K["backtest.json<br/>accuracy"]
    end
    W["The film, in the browser"]
    P --> F
    R --> F
    O --> F
    F --> S --> E --> T --> X --> D
    D -- "npm run backtest" --> L
    D -- "npm run backtest" --> K
    D --> W
    L --> W
    K --> W
```

Where a track begins or ends out of range of the receivers, the airport is inferred from the published route, the same flight on other days, and where the aircraft turns up next. If these disagree, the flight is left out.

| Step | Stretches |
|---|---:|
| Flown under a flight number during the week | 22,958 |
| Left out: an airport could not be established | 3,207 |
| Left out: overlaps another flight of the same aircraft | 65 |
| Left out: came back to the same airport, or was seen only near it | 50 |
| Left out: the time does not fit the distance | 3 |
| **Flights rebuilt** | **19,633** |

16,850 of these fall into the six complete days that can be replayed, each from 04:00 to 04:00 in India. A day has between 2,599 and 2,934 flights by 594 to 639 aircraft of seven airlines: IndiGo, Air India, Air India Express, Akasa Air, Blue Dart, Star Air and Alliance Air. They connect 162 airports, 99 of them in India.

<img src="assets/readme/line-4.svg" width="100%" alt="">

## How far to trust it

Aircraft are late every day, so the rule can be tested on delays that really happened. Turnaround times came from the first three days. The last three gave 420 flights whose aircraft had left at least 15 minutes late on the flight before. How well does each guess predict the next departure?

<img src="assets/readme/accuracy.webp" width="100%" alt="Average error for the next departure of a late aircraft: AeroSync 13.8 minutes, assuming the same delay again 22.7 minutes, assuming it leaves on time 23.9 minutes.">

| Test | Result |
|---|---:|
| Average error for a late aircraft's next departure | 13.8 min |
| The same, assuming the same delay again | 22.7 min |
| The same, assuming it leaves on time | 23.9 min |
| Average error over all 2,765 pairs of flights | 12.2 min |
| The same, assuming they all leave on time | 14.2 min |
| Flights it expected to be 15 minutes late or more | 164 |
| Of these, really that late | 141 (86.0%) |
| Flights that were really that late, for any reason | 478 |

So when it says a flight will be late because of its aircraft, it is usually right. But most late flights have other causes, which this model does not know.

There is no open timetable for these flights. "Late" is therefore measured against the usual time of the same flight on the other days.

The rebuilt flights were tested too:

| Test | Result |
|---|---:|
| Known airports hidden, to see whether they come back | 5,194 |
| Got an answer | 5,114 |
| Of these, right | 5,005 (97.9%) |
| Unseen takeoff times, median error | 1.8 min (one in ten is off by more than 4.6) |
| Unseen landing times, median error | 2.6 min (one in ten is off by more than 6.9) |

`npm run backtest` repeats the accuracy test, and CI fails if its result differs from the published one.

<img src="assets/readme/line-5.svg" width="100%" alt="">

## How the film is drawn

The land is a relief made from open elevation data, with the heights raised so that they can be seen from afar. The sun stands where it really stands in the middle of December: dawn crosses India from east to west, and the mountains throw their shadows accordingly. A flight is a long exposure, and each point of its trail remembers the minute it was flown.

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':30,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','tertiaryColor':'#141821','edgeLabelBackground':'#141821','fontFamily':'Georgia, serif'}}}%%
flowchart LR
    U["Address<br/>day, closures, holds"] --> E["engine.ts<br/>simulate the day"]
    E --> S["story.ts<br/>what to say, whom to follow"]
    S --> P["player.ts<br/>time and camera"]
    P --> F["film.ts<br/>full or light, WebGL"]
    P --> T["still.ts<br/>canvas over finished pictures"]
    S --> D["Day line<br/>and panels"]
    D -- "drag, press, type" --> U
```

There are three versions of the picture. The site starts with a guess, measures the time between frames, and steps down when half of them take longer than 23 ms. You can also choose one under *How it works*.

| Picture | What changes | Frame time |
|---|---|---:|
| **Full** | Fine relief and shadows, smoothed edges | 8.4 ms |
| **Light** | Coarser relief and shadows, fewer points in each trail | 4.2 ms |
| **Still** | Flights on a plain canvas over eight pictures taken from the film. Needs no WebGL | 4.2 ms |

<sub>Median frame time while the film plays, measured on one laptop with Intel integrated graphics, in Chrome at 1440 × 900 on a 240 Hz screen. 16.7 ms is 60 frames a second. Your device will differ.</sub>

While the land loads, India appears as its own airports, lit one after the other exactly where the film will show them.

<img src="assets/readme/line-6.svg" width="100%" alt="">

## Built with

| | Version | Used for |
|---|---|---|
| [React](https://react.dev/) | 19 | The day line, panels and labels |
| [three.js](https://threejs.org/) | 0.188 | The film, with its own shaders for land, sky, trails and columns |
| [TypeScript](https://www.typescriptlang.org/) | 7 | Everything in the browser, and the engine |
| [Vite](https://vite.dev/) | 8 | Development server and build |
| [Playwright](https://playwright.dev/) and [axe](https://github.com/dequelabs/axe-core) | 1.66, 4.14 | Browser and accessibility tests |
| [Python](https://www.python.org/) | 3.11 | Rebuilding the flights, with the standard library only |
| [Spectral](https://fonts.google.com/specimen/Spectral) | | The typeface |

There is no server. The site is a folder of static files on GitHub Pages.

```text
data/                fetch.py downloads the open sources, build.py turns them into flights
public/data/         the finished flight files, limits and accuracy
src/
  engine.ts          the replay and the swap search
  data.ts            loads the days, reads and writes the address
  worker.ts          runs the swap search in the background
  main.tsx           the page: scenario, panels, links
  film/
    story.ts         what the film says, whom it follows, how fast time runs
    camera.ts        camera, projection, height of the sun
    player.ts        moves time, camera and light
    film.ts          the picture in WebGL, full and light
    shaders.ts       land, shadows, sky, trails, columns, colour
    still.ts         the picture without WebGL
    quality.ts       measures speed and chooses between them
    maps/            relief, ground and city lights, and the script that made them
    stills/          eight pictures for the still version
  ui/                day line, watch, stage, panels, How it works
scripts/             backtest, and the scripts that make the pictures
tests/               17 tests: engine, flight files, story, camera, quality
e2e/                 24 tests in a browser, with accessibility checks at five sizes
```

<img src="assets/readme/line-7.svg" width="100%" alt="">

## Run it yourself

You need [Node.js](https://nodejs.org/) 24.

```sh
git clone https://github.com/obstinix/aerosync.git
cd aerosync
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site on your computer |
| `npm run build` | Checks the types and builds the site into `dist/` |
| `npm test` | Tests the engine, the flight files and the film's logic |
| `npm run e2e` | Builds the site and tests it in a browser. Run `npx playwright install chromium` once before, or set `PW_CHANNEL=chrome` to use your own Chrome |
| `npm run backtest` | Repeats the accuracy test and writes its result for the site |

Every push runs the tests, the backtest and the browser tests. A push to `main` then publishes the site.

<details>
<summary><b>Rebuild the flights from the raw reports</b></summary>
<br>

This needs Python 3.11 and downloads about 25 GB. Only aircraft registered in India are kept, about 300 MB.

```sh
python data/fetch.py 2026-12-14 2026-12-20
python data/build.py
npm run backtest
```

</details>

<details>
<summary><b>Remake the pictures</b></summary>
<br>

These need Chrome, and the development server running in another terminal. Each takes the server's address, if it is not `http://localhost:5173/`.

```sh
node scripts/stills.mjs    # the eight pictures of the still version
node scripts/cards.mjs     # link preview and home screen icon
node scripts/readme.mjs    # everything you see on this page
```

`src/film/maps/build.py` made the relief and the light maps. It is kept as a record: the originals have to be downloaded by hand, from the places listed in [`SOURCES.md`](src/film/maps/SOURCES.md).

</details>

<img src="assets/readme/line-8.svg" width="100%" alt="">

## What it leaves out

- **This is a replay of past days, not a live view.** It is not connected to any airline and is not for planning real flights.
- **Aircraft only.** Crew hours, connecting passengers and spare aircraft are not in the data, so they are not in the model.
- **No cancellations or diversions.** On a bad day, real airlines cancel and re-route. The true numbers would differ.
- **Not every flight.** Receivers do not hear every aircraft, and flights that could not be placed between two airports are missing. Foreign airlines are left out, and so are aircraft that Indian airlines fly under a foreign registration.
- **One week.** Turnarounds and slots come from six days in December 2026. Another season would give other limits.
- **Trails are drawn as gentle arcs** between airports, not as the paths that were flown.
- **Some flights leave the picture.** Airports far outside the relief, such as those in Europe, count in every number but lie beyond its edge.

<img src="assets/readme/line-9.svg" width="100%" alt="">

## Sources and licences

| What | From | Terms |
|---|---|---|
| Position reports | [adsb.lol](https://www.adsb.lol/), its feeders and partners ([daily history](https://github.com/adsblol/globe_history_2026)) | [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Routes | [Virtual Radar Server standing data](https://github.com/vradarserver/standing-data) | Public domain |
| Airports | [OurAirports](https://ourairports.com/data/) | Public domain |
| Elevation | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS | See its [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |
| Ground and city lights | NASA Blue Marble and Black Marble, through [GIBS](https://nasa-gibs.github.io/gibs-api-docs/) | NASA open data |
| Coastline | [Natural Earth](https://www.naturalearthdata.com/) | Public domain |
| Typeface | [Spectral](https://fonts.google.com/specimen/Spectral) by Production Type | SIL Open Font License |

The code is under the [MIT licence](LICENSE). **The flight files in [`public/data/`](public/data/) are a database derived from adsb.lol and stay under the Open Database License.** If you pass them on or build on them, keep [the notice](public/data/LICENSE.md) and the same licence.

The land is shown without political borders.
