<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/logo-dark.svg">
  <img src="assets/readme/logo-light.svg" width="144" alt="The AeroSync mark: a sun on its way along the day, and the hours an airport was closed">
</picture>

# AeroSync

**What does one closed runway do to a whole day of flying?**

<a href="https://obstinix.github.io/aerosync/"><img alt="open AeroSync" src="https://img.shields.io/badge/open-AeroSync-ff9a4a?style=flat-square&labelColor=05070c"></a> <a href="https://github.com/obstinix/aerosync/actions/workflows/ci.yml"><img alt="Tests and deployment" src="https://github.com/obstinix/aerosync/actions/workflows/ci.yml/badge.svg?branch=main"></a> <a href="LICENSE"><img alt="code MIT" src="https://img.shields.io/badge/code-MIT-141821?style=flat-square&labelColor=05070c"></a> <a href="public/data/LICENSE.md"><img alt="flight data ODbL 1.0" src="https://img.shields.io/badge/flight_data-ODbL_1.0-141821?style=flat-square&labelColor=05070c"></a>

<a href="https://www.typescriptlang.org/"><img alt="TypeScript 7.1.2" src="https://img.shields.io/badge/TypeScript-7.1.2-141821?style=flat-square&labelColor=05070c&logo=typescript&logoColor=ff9a4a"></a> <a href="https://react.dev/"><img alt="React 19.3.1" src="https://img.shields.io/badge/React-19.3.1-141821?style=flat-square&labelColor=05070c&logo=react&logoColor=ff9a4a"></a> <a href="https://threejs.org/"><img alt="three.js 0.188.0" src="https://img.shields.io/badge/three.js-0.188.0-141821?style=flat-square&labelColor=05070c&logo=threedotjs&logoColor=ff9a4a"></a> <a href="https://www.khronos.org/webgl/"><img alt="WebGL 2" src="https://img.shields.io/badge/WebGL-2-141821?style=flat-square&labelColor=05070c&logo=webgl&logoColor=ff9a4a"></a> <a href="https://vite.dev/"><img alt="Vite 8.4.6" src="https://img.shields.io/badge/Vite-8.4.6-141821?style=flat-square&labelColor=05070c&logo=vite&logoColor=ff9a4a"></a> <a href="https://nodejs.org/"><img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-141821?style=flat-square&labelColor=05070c&logo=nodedotjs&logoColor=ff9a4a"></a> <a href="https://www.python.org/"><img alt="Python 3.11" src="https://img.shields.io/badge/Python-3.11-141821?style=flat-square&labelColor=05070c&logo=python&logoColor=ff9a4a"></a> <a href="https://playwright.dev/"><img alt="Playwright 1.66.1" src="https://img.shields.io/badge/Playwright-1.66.1-141821?style=flat-square&labelColor=05070c"></a> <a href="https://obstinix.github.io/aerosync/"><img alt="GitHub Pages static" src="https://img.shields.io/badge/GitHub_Pages-static-141821?style=flat-square&labelColor=05070c&logo=githubpages&logoColor=ff9a4a"></a>

</div>

<a href="https://obstinix.github.io/aerosync/"><img src="assets/readme/banner.webp" alt="AeroSync. What does one closed runway do to a whole day of flying? India at night, with every late flight of one day glowing orange from Delhi across the country."></a>

AeroSync replays a real day of flights by Indian airlines as a film. Close an airport, and it works out every later flight that would leave late because its aircraft was still stuck somewhere else.

On 16 December 2026, closing Delhi from 05:30 to 08:30 makes **269 flights** late. Only 95 of them are held up directly. The other **174** are late because their own aircraft came in late from an earlier flight.

<a href="https://obstinix.github.io/aerosync/film-4k.mp4"><img src="assets/readme/loop.webp" width="100%" alt="A looping recording. Delhi's lights go out at 05:30, waiting aircraft gather there, the sun rises, the delay spreads across India, and the day ends as one long exposure."></a>

**[Watch the whole film in 4K](https://obstinix.github.io/aerosync/film-4k.mp4)** (3840 × 2160), or **[open AeroSync](https://obstinix.github.io/aerosync/)** and play it yourself.

<sub>Above is the key moment, shortened: it jumps from the late morning to the end of the day.</sub>

## Contents

**The site**
- [What you can do](#what-you-can-do)

**The research**
- [What is known about knock-on delay](#what-is-known-about-knock-on-delay)
- [How a delay travels](#how-a-delay-travels), with the model in formulas
- [From radio signals to flights](#from-radio-signals-to-flights)
- [What the experiments show](#what-the-experiments-show)
- [How far to trust it](#how-far-to-trust-it)

**The engineering**
- [Architecture](#architecture)
- [How the film is drawn](#how-the-film-is-drawn)
- [Built with](#built-with), with every version
- [Run it yourself](#run-it-yourself)

**The small print**
- [What it leaves out](#what-it-leaves-out)
- [Sources and licences](#sources-and-licences), and [references](#references)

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

## What is known about knock-on delay

Airlines call it *reactionary* delay. In Europe it is the largest single cause of lateness: in 2023 it made up **46% of all delay minutes**, 8.1 of the average 17.5 minutes per flight [[1]](#references). The next question is what carries it from one flight to another.

| Study | Approach | What this project takes from it |
|---|---|---|
| Beatty and others, 1999 [[2]](#references) | Followed over 500 *delay trees* by aircraft and crew at American Airlines, and proposed a delay multiplier | A late flight is judged by everything it makes late. The chains in the film are such trees, for aircraft alone |
| Wang and others, 2003 [[3]](#references) | Split delay into a fixed and a variable part. *Slack* is ground time beyond the shortest turnaround | The same definition of slack, and the recursion below |
| AhmadBeygi and others, 2008 [[4]](#references) | Showed how schedules built for high use leave little slack to absorb disruption | The measurement of slack in Indian schedules |
| Pyrgiotis and others, 2013 [[5]](#references) | Joined a queue at every airport with an algorithm that passes delay on | Airports as queues, here with a fixed number of slots |
| Fleurquin and others, 2013 [[6]](#references) | Simulated aircraft, connections and congestion for the whole US network, and found passengers and crews to be the strongest internal cause | A warning. That part is not in open data, so this model gives the share carried by aircraft alone |

What this project adds is modest and concrete: a reproducible pipeline from open radio signals to aircraft rotations for India, a test against delays that really happened, and a way to see one closure travel through a day.

<img src="assets/readme/line-3.svg" width="100%" alt="">

## How a delay travels

One rule carries everything: **an aircraft cannot leave before it has landed and been turned around.** A late arrival makes the next departure late, unless the gap on the ground is long enough to absorb it.

The replay takes the flights of all aircraft in order of time and asks the same questions of each:

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':34,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','clusterBkg':'#0b0e15','clusterBorder':'#5b4a3a','titleColor':'#fff4e2','tertiaryColor':'#0b0e15','tertiaryTextColor':'#fff4e2','edgeLabelBackground':'#141821','actorBkg':'#141821','actorBorder':'#ff9a4a','actorTextColor':'#fff4e2','actorLineColor':'#c9793a','signalColor':'#c9793a','signalTextColor':'#c9793a','noteBkgColor':'#2a1d12','noteTextColor':'#fff4e2','noteBorderColor':'#ff9a4a','labelBoxBkgColor':'#141821','labelBoxBorderColor':'#ff9a4a','labelTextColor':'#fff4e2','loopTextColor':'#c9793a','activationBkgColor':'#ff9a4a','transitionLabelColor':'#c9793a','transitionColor':'#c9793a','stateLabelColor':'#fff4e2','stateBkg':'#141821','fontFamily':'Georgia, serif'}}}%%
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

### In formulas

Take one aircraft and its flights $k = 1, 2, \dots$ that day. Let $d_k$ and $a_k$ be the times it really took off and landed, $h_k$ the time someone holds it, and $\tau$ the usual shortest turnaround of its type. The turnaround it is given is the usual one, or the real one if that was quicker:

```math
\tau_k = \min(\tau,\; d_k - a_{k-1})
```

The replayed takeoff $d'_k$ is the first moment that satisfies everything:

```math
d'_k = \min \Big\lbrace t \;\Big|\; t \ge \max\left(d_k + h_k,\; a'_{k-1} + \tau_k\right),\;\; \text{both airports open},\;\; \text{a slot free at both} \Big\rbrace
```

```math
a'_k = d'_k + (a_k - d_k)
```

Where nothing is closed, held or full, this becomes a simple recursion for the delay $\delta_k = d'_k - d_k$. Each stop on the ground takes its slack $s_k$ out of it:

```math
\delta_k = \max(0,\; \delta_{k-1} - s_k), \qquad s_k = (d_k - a_{k-1}) - \tau_k \ge 0
```

So a delay dies as soon as the slack along its way adds up to more than the delay itself. Where an aircraft next appears at another airport than it landed at, a flight went unseen, and $\tau$ becomes $2\tau + 60$ minutes. Free slots are tried in steps of 5 minutes.

All flights are handled in order of time from one priority queue, because slots tie the aircraft together. One replay of a day takes about 3 ms on the author's laptop. That is why the film can answer while you drag, and why the swap search can afford a full replay for every candidate.

### The swap search

It looks at pairs of aircraft of the same airline and type that stand at the same airport. It judges the 40 most promising pairs by a full replay, keeps the best, and starts again: up to 8 swaps, as long as each saves at least 30 minutes. That finds good swaps, not provably the best ones. It runs in a web worker, away from the film.

The engine is one file without dependencies: [`src/engine.ts`](src/engine.ts).

<img src="assets/readme/line-4.svg" width="100%" alt="">

## From radio signals to flights

Aircraft broadcast their position. Volunteers receive it, and [adsb.lol](https://www.adsb.lol/) publishes it. Nobody publishes which airport each flight used, so that has to be worked out.

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':34,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','clusterBkg':'#0b0e15','clusterBorder':'#5b4a3a','titleColor':'#fff4e2','tertiaryColor':'#0b0e15','tertiaryTextColor':'#fff4e2','edgeLabelBackground':'#141821','actorBkg':'#141821','actorBorder':'#ff9a4a','actorTextColor':'#fff4e2','actorLineColor':'#c9793a','signalColor':'#c9793a','signalTextColor':'#c9793a','noteBkgColor':'#2a1d12','noteTextColor':'#fff4e2','noteBorderColor':'#ff9a4a','labelBoxBkgColor':'#141821','labelBoxBorderColor':'#ff9a4a','labelTextColor':'#fff4e2','loopTextColor':'#c9793a','activationBkgColor':'#ff9a4a','transitionLabelColor':'#c9793a','transitionColor':'#c9793a','stateLabelColor':'#fff4e2','stateBkg':'#141821','fontFamily':'Georgia, serif'}}}%%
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

<img src="assets/readme/line-5.svg" width="100%" alt="">

## What the experiments show

These are runs of the same engine over **all six days**. Bars show the average, thin lines the lowest and the highest day. `npm run study` repeats them and writes [`study.json`](assets/readme/study.json).

### 1. Damage grows much faster than the closure

<img src="assets/readme/study-length.webp" width="100%" alt="Late flights by length of the closure of Delhi, from 9 flights at half an hour to 613 at six hours.">

One closed hour makes 39 flights late, three hours 291, six hours 613. The time lost grows faster still: 24 hours, then 574, then 2,539. In the first hour most late flights are held directly. After six, there are more than three knock-on flights for each of them.

### 2. Evenings forgive

<img src="assets/readme/study-hour.webp" width="100%" alt="Late flights by the time at which Delhi closes for three hours. The total is highest from 07:00 to 12:00 and falls until the evening.">

Three closed hours hold up about as many flights directly at 07:00 as at 22:00 (90 and 92). But in the morning each of them makes 2.4 others late, in the evening only 0.2, because the aircraft have little left to do.

### 3. Three airports carry the country

<img src="assets/readme/study-airports.webp" width="100%" alt="Late flights when each of the twelve busiest airports is closed for three hours. Delhi 291, Bengaluru 263, Mumbai 250, Hyderabad 144, then fewer.">

Delhi, Bengaluru and Mumbai stand apart. Bengaluru handles a quarter fewer flights than Delhi, yet its closure does almost as much damage. The lines are long for Kolkata: the same closure makes 44 flights late on one day, 140 on another.

### 4. A delay fades quickly, but not completely

<img src="assets/readme/study-fade.webp" width="100%" alt="What is left of a delay: 63 percent after one more flight, 36 after two, 25 after three, 16 after four, 14 after five and 12 after six.">

On average, 63% of a delay is left on the aircraft's next flight, and 36% on the one after. Of 564 flights held directly by the closure of Delhi, 135 make no other flight late. The rest pull 2.8 with them on average, and up to 8. The averages take only aircraft that still had that many flights to go.

### 5. Schedules leave 26 minutes

Over 6,391 stops on the ground that were seen from both sides, the median aircraft had **26 minutes** more than the shortest usual turnaround. A quarter had 11 or fewer. This is the slack in the formula above, and the reason why a delay of an hour usually survives one stop and rarely three.

### 6. Slots matter more than turnarounds

<img src="assets/readme/study-assumptions.webp" width="100%" alt="The closure of Delhi under other assumptions: 291 late flights as published, 264 with shorter turnarounds, 318 with longer ones, 213 without a slot limit and 322 with a quarter fewer slots.">

How much does the answer depend on what was assumed? Ten minutes more or less for every turnaround move the result by 9%. Taking away the slot limit moves it by 27%, and halves the time lost. So the queue after reopening does as much harm as the closure itself, and the number of slots is the assumption most worth improving.

### 7. Swaps win back about an eighth

| Day in December 2026 | Late | Late after 8 swaps | Time saved |
|---|---:|---:|---:|
| 15 | 298 | 266 | 14.6% |
| 16 | 269 | 245 | 12.2% |
| 17 | 302 | 278 | 13.1% |
| 18 | 282 | 257 | 13.2% |
| 19 | 317 | 303 | 9.8% |
| 20 | 278 | 255 | 11.4% |

Trading aircraft helps on every day, but it cannot undo a closure. The search stops at 8 swaps and reaches that limit each time, so more swaps would probably save more.

<img src="assets/readme/line-6.svg" width="100%" alt="">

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

### What could make these numbers wrong

- **The test has no true timetable.** The usual time of a flight stands in for its schedule. A flight that is late every day looks punctual.
- **The turnaround is measured, not known.** The quickest tenth was chosen as the shortest usual time. Experiment 6 shows what other choices would change.
- **Capacity is what was seen, not what is possible.** An airport may be able to handle more than its busiest quarter hour of these days.
- **Selection.** The test only covers pairs of flights that were seen at the airport between them and that fly on enough days. Flights at airports with poor reception count less.
- **Nobody reacts.** In the model, no airline cancels, re-routes or calls in a spare aircraft. For long closures the numbers are an upper view of what aircraft alone would carry.

<img src="assets/readme/line-7.svg" width="100%" alt="">

## Architecture

Everything that is slow or needs trust happens before the site is published. What reaches the browser is a folder of static files, and the whole simulation runs there. There is no server, no account and no tracking.

### The whole system

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':34,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','clusterBkg':'#0b0e15','clusterBorder':'#5b4a3a','titleColor':'#fff4e2','tertiaryColor':'#0b0e15','tertiaryTextColor':'#fff4e2','edgeLabelBackground':'#141821','actorBkg':'#141821','actorBorder':'#ff9a4a','actorTextColor':'#fff4e2','actorLineColor':'#c9793a','signalColor':'#c9793a','signalTextColor':'#c9793a','noteBkgColor':'#2a1d12','noteTextColor':'#fff4e2','noteBorderColor':'#ff9a4a','labelBoxBkgColor':'#141821','labelBoxBorderColor':'#ff9a4a','labelTextColor':'#fff4e2','loopTextColor':'#c9793a','activationBkgColor':'#ff9a4a','transitionLabelColor':'#c9793a','transitionColor':'#c9793a','stateLabelColor':'#fff4e2','stateBkg':'#141821','fontFamily':'Georgia, serif'}}}%%
flowchart TD
    subgraph DEV ["Once, on a computer"]
        RAW["Raw reports<br/>about 25 GB"] --> PY["data/*.py<br/>flights"]
        MAPS["Elevation, ground,<br/>city lights"] --> REL["maps/build.py<br/>relief"]
        REL --> SHOT["stills.mjs<br/>eight still pictures"]
    end
    subgraph GIT ["Repository"]
        DATA["public/data<br/>six days, limits, accuracy"]
        SRC["src<br/>engine, film, interface"]
    end
    subgraph CI ["GitHub Actions, on every push"]
        T1["Engine and film tests"] --> T2["Backtest must repeat<br/>the published result"] --> T3["Build and browser tests"]
    end
    PAGES["GitHub Pages"]
    subgraph WEB ["Browser"]
        APP["React page"] --> ENG["engine.ts"]
        APP --> FILM["Film"]
        APP --> WORK["Web worker<br/>swap search"]
        WORK --> ENG
    end
    PY --> DATA
    REL --> SRC
    SHOT --> SRC
    DATA --> T1
    SRC --> T1
    T3 -- "main only" --> PAGES
    PAGES --> APP
```

### The modules

Dependencies point one way. The engine knows nothing about the film, and the film knows nothing about React. That is what lets the engine run unchanged in the page, in a worker, in the tests and in the experiments.

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':34,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','clusterBkg':'#0b0e15','clusterBorder':'#5b4a3a','titleColor':'#fff4e2','tertiaryColor':'#0b0e15','tertiaryTextColor':'#fff4e2','edgeLabelBackground':'#141821','actorBkg':'#141821','actorBorder':'#ff9a4a','actorTextColor':'#fff4e2','actorLineColor':'#c9793a','signalColor':'#c9793a','signalTextColor':'#c9793a','noteBkgColor':'#2a1d12','noteTextColor':'#fff4e2','noteBorderColor':'#ff9a4a','labelBoxBkgColor':'#141821','labelBoxBorderColor':'#ff9a4a','labelTextColor':'#fff4e2','loopTextColor':'#c9793a','activationBkgColor':'#ff9a4a','transitionLabelColor':'#c9793a','transitionColor':'#c9793a','stateLabelColor':'#fff4e2','stateBkg':'#141821','fontFamily':'Georgia, serif'}}}%%
flowchart TD
    MAIN["main.tsx<br/>scenario and address"]
    subgraph UI ["ui/, React"]
        STAGE["Stage"]
        LINE["DayLine, Strip, Watch"]
        PANELS["Airports, Planes,<br/>After, How"]
    end
    subgraph FILM ["film/, no React"]
        PLAYER["player<br/>time, camera, light"]
        QUALITY["quality<br/>measures speed"]
        SCREEN["screen<br/>one interface"]
        GL["film + shaders<br/>WebGL"]
        CANVAS["still<br/>2D canvas"]
        STORY["story<br/>words, chains, lost time"]
        CAMERA["camera<br/>projection, sun"]
    end
    DATA["data.ts<br/>loading and links"]
    ENGINE["engine.ts<br/>simulate, findSwaps"]
    WORKER["worker.ts"]
    MAIN --> STAGE
    MAIN --> PANELS
    STAGE --> LINE
    STAGE --> PLAYER
    PLAYER --> QUALITY
    PLAYER --> SCREEN
    GL -. "is a" .-> SCREEN
    CANVAS -. "is a" .-> SCREEN
    PANELS --> WORKER --> ENGINE
    PLAYER --> STORY
    PLAYER --> CAMERA
    STORY --> DATA --> ENGINE
    STORY --> ENGINE
```

### What happens when you drag a handle

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':34,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','clusterBkg':'#0b0e15','clusterBorder':'#5b4a3a','titleColor':'#fff4e2','tertiaryColor':'#0b0e15','tertiaryTextColor':'#fff4e2','edgeLabelBackground':'#141821','actorBkg':'#141821','actorBorder':'#ff9a4a','actorTextColor':'#fff4e2','actorLineColor':'#c9793a','signalColor':'#c9793a','signalTextColor':'#c9793a','noteBkgColor':'#2a1d12','noteTextColor':'#fff4e2','noteBorderColor':'#ff9a4a','labelBoxBkgColor':'#141821','labelBoxBorderColor':'#ff9a4a','labelTextColor':'#fff4e2','loopTextColor':'#c9793a','activationBkgColor':'#ff9a4a','transitionLabelColor':'#c9793a','transitionColor':'#c9793a','stateLabelColor':'#fff4e2','stateBkg':'#141821','fontFamily':'Georgia, serif'}}}%%
sequenceDiagram
    participant You
    participant Line as Day line
    participant Page as main.tsx
    participant Engine as engine.ts
    participant Story as story.ts
    participant Player as player.ts
    participant Film as film.ts
    You->>Line: drag the end of the closure
    Line->>Page: new hours, in steps of 15 minutes
    Page->>Engine: simulate(day, change, limits)
    Engine-->>Page: every flight: how late, why, and where it began
    Page->>Story: tellOf(...)
    Story-->>Page: late flights, waiting aircraft, chains, whom to follow
    Page->>Player: tell(tale)
    Player->>Film: rebuild the trails
    Page->>Line: move the dots
    loop every frame while something moves
        Player->>Film: draw(minute, camera, light)
        Player->>Line: move the sun, the watch and the names
    end
    You->>Line: let go
    Player->>Player: play from just before the closure
```

### How it finds the right picture for a device

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':34,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','clusterBkg':'#0b0e15','clusterBorder':'#5b4a3a','titleColor':'#fff4e2','tertiaryColor':'#0b0e15','tertiaryTextColor':'#fff4e2','edgeLabelBackground':'#141821','actorBkg':'#141821','actorBorder':'#ff9a4a','actorTextColor':'#fff4e2','actorLineColor':'#c9793a','signalColor':'#c9793a','signalTextColor':'#c9793a','noteBkgColor':'#2a1d12','noteTextColor':'#fff4e2','noteBorderColor':'#ff9a4a','labelBoxBkgColor':'#141821','labelBoxBorderColor':'#ff9a4a','labelTextColor':'#fff4e2','loopTextColor':'#c9793a','activationBkgColor':'#ff9a4a','transitionLabelColor':'#c9793a','transitionColor':'#c9793a','stateLabelColor':'#fff4e2','stateBkg':'#141821','fontFamily':'Georgia, serif'}}}%%
flowchart LR
    G{{"A first guess"}}
    F["<b>Full</b>"]
    L["<b>Light</b>"]
    S["<b>Still</b>"]
    G -- "most computers" --> F
    G -- "touch screens,<br/>or up to 4 cores" --> L
    G -- "no WebGL" --> S
    F -- "too slow" --> L
    L -- "too slow" --> S
    L -. "no quicker" .-> F
```

*Too slow* means that half of 50 frames in a row took longer than 23 ms. *No quicker* catches phones that cap every page at 30 frames a second to save power: there a lighter picture gains nothing, so the better one comes back. If the browser takes WebGL away in the middle of the film, the still picture steps in. A picture that someone chose by hand is never changed by the measurement.

### Decisions, and what they cost

| Decision | Why | The price |
|---|---|---|
| Simulate in the browser | An answer while you drag, no server to run or pay | Everything must fit into a small download |
| One replay for everything | The result, the swaps, the tests and the experiments cannot disagree | The swap search runs hundreds of replays, so it lives in a worker |
| Flight files rounded to minutes | About 32 KB per day, compressed | Seconds are lost. They would be false precision anyway |
| The scenario lives in the address | Links work without a database | Swaps are not in the link |
| Shadows on a flat map of the land | The sun moves slowly, so they are redrawn every few frames instead of for every pixel | One more pass on the graphics chip |
| Time touches the page directly | React does not render 60 times a second | Labels, sun and watch are moved by hand-written code |
| Draw only when something moves | A paused film uses almost no power | Every change has to announce itself |

A first visit downloads about 1.2 MB with the full or light picture, and about 0.5 MB with the still one.

<img src="assets/readme/line-8.svg" width="100%" alt="">

## How the film is drawn

The land is a relief made from open elevation data, with the heights raised so that they can be seen from afar. The sun stands where it really stands in the middle of December: dawn crosses India from east to west, and the mountains throw their shadows accordingly. A flight is a long exposure, and each point of its trail remembers the minute it was flown.

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':340,'nodeSpacing':34,'rankSpacing':34,'padding':12,'subGraphTitleMargin':{'top':6,'bottom':16}},'themeVariables':{'primaryColor':'#141821','primaryTextColor':'#fff4e2','primaryBorderColor':'#ff9a4a','lineColor':'#c9793a','clusterBkg':'#0b0e15','clusterBorder':'#5b4a3a','titleColor':'#fff4e2','tertiaryColor':'#0b0e15','tertiaryTextColor':'#fff4e2','edgeLabelBackground':'#141821','actorBkg':'#141821','actorBorder':'#ff9a4a','actorTextColor':'#fff4e2','actorLineColor':'#c9793a','signalColor':'#c9793a','signalTextColor':'#c9793a','noteBkgColor':'#2a1d12','noteTextColor':'#fff4e2','noteBorderColor':'#ff9a4a','labelBoxBkgColor':'#141821','labelBoxBorderColor':'#ff9a4a','labelTextColor':'#fff4e2','loopTextColor':'#c9793a','activationBkgColor':'#ff9a4a','transitionLabelColor':'#c9793a','transitionColor':'#c9793a','stateLabelColor':'#fff4e2','stateBkg':'#141821','fontFamily':'Georgia, serif'}}}%%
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

<img src="assets/readme/line-9.svg" width="100%" alt="">

## Built with

| In the browser | Version | Used for |
|---|---|---|
| [TypeScript](https://www.typescriptlang.org/) | 7.1.2 | Engine, film and interface, in strict mode |
| [React](https://react.dev/) and React DOM | 19.3.1 | The day line, watch, panels and labels |
| [three.js](https://threejs.org/) | 0.188.0 | The film, with its own shaders for land, shadows, sky, trails and columns |
| [WebGL](https://www.khronos.org/webgl/) | 2 | Drawing on the graphics chip. The still picture uses the 2D canvas instead |
| Web Workers, Pointer Events, `<dialog>` | | The swap search, dragging and spinning, and the panels |
| [Spectral](https://fonts.google.com/specimen/Spectral), from [Fontsource](https://fontsource.org/) | 6.0.0 | The typeface, served with the site |

| For development | Version | Used for |
|---|---|---|
| [Node.js](https://nodejs.org/) | 24 | Tests, backtest and experiments. It runs TypeScript directly and brings the test runner |
| [Vite](https://vite.dev/) and its React plugin | 8.4.6 and 6.4.0 | Development server and build |
| [Playwright](https://playwright.dev/) | 1.66.1 | Browser tests, and every picture on this page |
| [axe-core](https://github.com/dequelabs/axe-core) | 4.14.1 | Accessibility checks |
| Types for Node, React and three.js | 26.6.12, 19.3.4, 0.188.0 | Type checking |
| [Python](https://www.python.org/) | 3.11 | Rebuilding the flights, with the standard library only |
| [GitHub Actions](https://github.com/features/actions) and [Pages](https://pages.github.com/) | | Tests on every push, and hosting |

NumPy, SciPy and Pillow made the relief once, and are not needed for anything else.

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
scripts/             backtest, experiments, and the scripts that make the pictures
tests/               17 tests: engine, flight files, story, camera, quality
e2e/                 25 tests in a browser, with accessibility checks at five sizes
```

<img src="assets/readme/line-10.svg" width="100%" alt="">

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
| `npm run study` | Repeats the experiments and prints their tables |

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
node scripts/readme.mjs    # the screenshots and charts on this page
node scripts/readme.mjs http://localhost:5173/ loop    # the short recording
node scripts/readme.mjs http://localhost:5173/ film    # the film in 4K. Needs ffmpeg
```

`src/film/maps/build.py` made the relief and the light maps. It is kept as a record: the originals have to be downloaded by hand, from the places listed in [`SOURCES.md`](src/film/maps/SOURCES.md).

</details>

<img src="assets/readme/line-11.svg" width="100%" alt="">

## What it leaves out

- **This is a replay of past days, not a live view.** It is not connected to any airline and is not for planning real flights.
- **Aircraft only.** Crew hours, connecting passengers and spare aircraft are not in the data, so they are not in the model.
- **No cancellations or diversions.** On a bad day, real airlines cancel and re-route. The true numbers would differ.
- **Not every flight.** Receivers do not hear every aircraft, and flights that could not be placed between two airports are missing. Foreign airlines are left out, and so are aircraft that Indian airlines fly under a foreign registration.
- **One week.** Turnarounds and slots come from six days in December 2026. Another season would give other limits.
- **Trails are drawn as gentle arcs** between airports, not as the paths that were flown.
- **Some flights leave the picture.** Airports far outside the relief, such as those in Europe, count in every number but lie beyond its edge.

<img src="assets/readme/line-12.svg" width="100%" alt="">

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

## References

1. EUROCONTROL. *CODA Digest, annual report 2023.* 2024. [Report](https://www.eurocontrol.int/sites/default/files/2024-12/eurocontrol-coda-digest-annual-report-2023.pdf)
2. R. Beatty, R. Hsu, L. Berry, J. Rome. Preliminary evaluation of flight delay propagation through an airline schedule. *Air Traffic Control Quarterly* 7(4), 1999. Described here after a [later paper that builds on it](https://ageconsearch.umn.edu/record/207266).
3. P. Wang, L. Schaefer, L. Wojcik. Flight connections and their impacts on delay propagation. The MITRE Corporation, 2003. [Paper](https://www.mitre.org/sites/default/files/pdf/wang_delay.pdf)
4. S. AhmadBeygi, A. Cohn, Y. Guan, P. Belobaba. Analysis of the potential for delay propagation in passenger airline networks. *Journal of Air Transport Management* 14(5), 221–236, 2008. [Abstract](https://ideas.repec.org/a/eee/jaitra/v14y2008i5p221-236.html)
5. N. Pyrgiotis, K. Malone, A. Odoni. Modelling delay propagation within an airport network. *Transportation Research Part C* 27, 60–75, 2013. [Abstract](https://trid.trb.org/view/1245698)
6. P. Fleurquin, J. Ramasco, V. Eguíluz. Systemic delay propagation in the US airport network. *Scientific Reports* 3, 1159, 2013. [Open access](https://www.nature.com/articles/srep01159)
