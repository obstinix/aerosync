"""Turns raw position reports into flights, and measures how far they can be trusted.

python data/build.py      reads data/raw, writes public/data

A flight is a stretch of one aircraft's track under one flight number. Where the track starts or ends out of
receiver range, the airport is inferred from the published route, from the same flight on other days and from where
the aircraft turns up next. Nothing is guessed when these disagree: the flight is left out.
"""

import csv
import gzip
import json
import math
import re
import statistics
from bisect import bisect_left
from collections import Counter, defaultdict
from datetime import UTC, datetime, timedelta
from multiprocessing import Pool
from pathlib import Path

HERE = Path(__file__).parent
RAW, OUT = HERE / "raw", HERE.parent / "public" / "data"
AIRLINES = {
    "IGO": "IndiGo", "AIC": "Air India", "AXB": "Air India Express", "AKJ": "Akasa Air", "SEJ": "SpiceJet",
    "LLR": "Alliance Air", "SDG": "Star Air", "BDA": "Blue Dart",
}  # fmt: skip
CITIES = {
    "AIP": "Jalandhar", "AYJ": "Ayodhya", "BLR": "Bengaluru", "CCJ": "Kozhikode", "DED": "Dehradun", "DEL": "Delhi", "DHM": "Dharamshala", "DXN": "Noida",
    "GOI": "Goa (Dabolim)", "GOX": "Goa (Mopa)", "HSR": "Rajkot", "HWR": "Ludhiana", "IXD": "Prayagraj", "IXE": "Mangaluru", "IXG": "Belagavi", "JRG": "Jharsuguda",
    "JSA": "Jaisalmer", "KJB": "Kurnool", "MYQ": "Mysuru", "PNY": "Puducherry", "RJA": "Rajahmundry", "SAG": "Shirdi", "TCR": "Thoothukudi",
}  # fmt: skip
IST = timedelta(hours=5, minutes=30)
DAY_STARTS = 4 * 60  # An operating day runs from 04:00 to 04:00 in India.
LOW = 9000  # Feet. Below this and within NEAR km, an aircraft belongs to that airport.
NEAR = 40


def km(a: tuple, b: tuple) -> float:
    p = math.pi / 180
    h = math.sin((b[0] - a[0]) * p / 2) ** 2 + math.cos(a[0] * p) * math.cos(b[0] * p) * math.sin((b[1] - a[1]) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def bearing(a: tuple, b: tuple) -> float:
    p = math.pi / 180
    y = math.sin((b[1] - a[1]) * p) * math.cos(b[0] * p)
    x = math.cos(a[0] * p) * math.sin(b[0] * p) - math.sin(a[0] * p) * math.cos(b[0] * p) * math.cos((b[1] - a[1]) * p)
    return math.degrees(math.atan2(y, x)) % 360


class Airports:
    def __init__(self):
        self.at, self.info, self.icao, self.grid = {}, {}, {}, defaultdict(list)
        for r in csv.DictReader((RAW / "airports.csv").open(encoding="utf-8")):
            code = r["iata_code"]
            if not code or r["scheduled_service"] != "yes" or "airport" not in r["type"]:
                continue
            self.at[code] = (float(r["latitude_deg"]), float(r["longitude_deg"]))
            self.info[code] = {"name": r["name"], "city": CITIES.get(code) or r["municipality"] or r["name"], "country": r["iso_country"], "elevation": float(r["elevation_ft"] or 0)}
            for key in (r["icao_code"], r["gps_code"], r["ident"]):
                self.icao.setdefault(key, code)
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    self.grid[math.floor(self.at[code][0]) + i, math.floor(self.at[code][1]) + j].append(code)

    def nearest(self, point: tuple, within: float) -> str | None:
        found = min(((km(point, self.at[c]), c) for c in self.grid[math.floor(point[0]), math.floor(point[1])]), default=(1e9, None))
        return found[1] if found[0] <= within else None


AIRPORTS = Airports()


def read_track(files: list[Path]) -> tuple[dict, list[tuple]]:
    """(time, lat, lon, altitude or 0 on the ground, flight number) for one aircraft over all days."""
    about, points, name = {}, [], ""
    for file in files:
        data = json.loads(gzip.decompress(file.read_bytes()))
        about = {"tail": data.get("r") or about.get("tail"), "type": data.get("t") or about.get("type")}
        for p in data["trace"]:
            if p[8] and p[8].get("flight"):
                name = p[8]["flight"].strip()
            if p[3] is not None:
                points.append((data["timestamp"] + p[0], p[1], p[2], 0 if p[3] == "ground" else max(1, p[3]), name))
    points.sort()
    return about, points


def stopped_between(p: tuple, q: tuple) -> bool:
    """Whether the silence between two reports is too long for the distance, so there was a stop in between."""
    minutes = (q[0] - p[0]) / 60
    if minutes < 20:
        return False
    speed = km(p[1:3], q[1:3]) / minutes
    return speed < (9 if minutes > 45 else 5)


def pieces(points: list[tuple]) -> list[list[tuple]]:
    """The airborne stretches under one airline flight number, with the ground reports that touch them."""
    out: list[list[tuple]] = []
    for p in points:
        if not re.match(r"^[A-Z]{3}\d", p[4]) or p[4][:3] not in AIRLINES:
            continue
        if out and out[-1][-1][4] == p[4]:
            last = out[-1]
            landed = last[-1][3] == 0 and any(q[3] for q in last[-40:])
            if not (landed and p[3]) and not stopped_between(last[-1], p):
                last.append(p)
                continue
        out.append([p])
    # Crews change the number late. A stretch that repeats the last number and runs straight into a new one is the start of the new flight.
    for i in range(len(out) - 2, 0, -1):
        if out[i][0][4] == out[i - 1][0][4] and out[i + 1][0][4] != out[i][0][4] and out[i + 1][0][0] - out[i][-1][0] < 1200:
            name = out[i + 1][0][4]
            out[i : i + 2] = [[(*q[:4], name) for q in out[i]] + out[i + 1]]
    flown = []
    for piece in out:
        air = [i for i, p in enumerate(piece) if p[3]]
        if len(air) > 5 and piece[air[-1]][0] - piece[air[0]][0] > 300:
            flown.append(piece[max(0, air[0] - 1) : air[-1] + 2])
    return flown


def end_of(piece: list[tuple], last: bool) -> dict:
    p = piece[-1 if last else 0]
    seen = AIRPORTS.nearest(p[1:3], NEAR) if p[3] < LOW else None
    q = piece[-12 if last and len(piece) > 12 else 0] if last else piece[min(11, len(piece) - 1)]
    course = bearing(q[1:3], p[1:3]) if last else bearing(p[1:3], q[1:3])
    return {"time": p[0], "at": p[1:3], "alt": p[3], "seen": seen, "course": course}


def flights_of(files: list[Path]) -> list[dict]:
    about, points = read_track(files)
    if not about.get("tail") or not about.get("type"):
        about = {"tail": about.get("tail") or files[0].name[11:17].upper(), "type": about.get("type") or ""}
    return [{**about, "flight": piece[0][4], "from": end_of(piece, False), "to": end_of(piece, True)} for piece in pieces(points)]


def published() -> dict[str, list[str]]:
    routes = {}
    for file in RAW.glob("routes-*.csv"):
        for r in csv.DictReader(file.open(encoding="utf-8-sig")):
            codes = [AIRPORTS.icao.get(c) for c in r["AirportCodes"].split("-")]
            if all(codes):
                routes[r["Callsign"]] = codes
    return routes


class Minutes:
    """Minutes between the runway and a point in the air, fitted on flights that were seen all the way."""

    def __init__(self, samples: list[tuple[float, float, float]]):
        # Least squares for minutes = a + b * km + c * thousands of feet.
        rows = [(1.0, d, h) for d, h, _ in samples]
        m = [[sum(r[i] * r[j] for r in rows) for j in range(3)] + [sum(r[i] * s[2] for r, s in zip(rows, samples, strict=True))] for i in range(3)]
        for i in range(3):
            m[i] = [v / m[i][i] for v in m[i]]
            for k in range(3):
                if k != i:
                    m[k] = [a - m[k][i] * b for a, b in zip(m[k], m[i], strict=True)]
        self.k = [m[i][3] for i in range(3)]

    def __call__(self, distance: float, feet: float) -> float:
        return max(0.0, self.k[0] + self.k[1] * distance + self.k[2] * feet / 1000)


def towards(end: dict, code: str, last: bool) -> bool:
    """Whether the track points at (or away from) this airport, as it must when the airport is out of sight."""
    distance = km(end["at"], AIRPORTS.at[code])
    if distance < 80:
        return True
    want = bearing(end["at"], AIRPORTS.at[code]) if last else bearing(AIRPORTS.at[code], end["at"])
    return abs((end["course"] - want + 180) % 360 - 180) < (75 if distance < 250 else 50)


def infer(flight: dict, last: bool, known: dict, routes: dict, neighbour: str | None) -> str | None:
    """The airport at the unseen end. Needs evidence that fits the track, and no equal evidence against it."""
    other = flight["from" if last else "to"]["airport"]
    votes: Counter = Counter()
    for (origin, destination), count in known.get(flight["flight"], {}).items():
        if other is None or other == (origin if last else destination):
            votes[destination if last else origin] += min(3, 1 + count)
    route = routes.get(flight["flight"], [])
    if len(route) > 1:
        i = 1 if last else 0
        pairs = [pair for pair in zip(route, route[1:], strict=False) if other in (None, pair[1 - i])]
        if len(pairs) == 1:
            votes[pairs[0][i]] += 2
    if neighbour:
        votes[neighbour] += 3
    end = flight["to" if last else "from"]
    votes = Counter({c: n for c, n in votes.items() if c != other and towards(end, c, last)})
    ranked = votes.most_common(2)
    if not ranked or ranked[0][1] < 2 or (len(ranked) > 1 and ranked[1][1] == ranked[0][1]):
        return None
    return ranked[0][0]


def settle(by_tail: dict[str, list[dict]], routes: dict, hide: set[int] = frozenset()) -> None:
    """Fills in the airports. `hide` pretends some seen ends were not seen, to test the inference."""
    known: dict = defaultdict(Counter)
    for flights in by_tail.values():
        for f in flights:
            for side in ("from", "to"):
                f[side]["airport"] = None if id(f[side]) in hide else f[side]["seen"]
            if f["from"]["airport"] and f["to"]["airport"] and f["from"]["airport"] != f["to"]["airport"]:
                known[f["flight"]][f["from"]["airport"], f["to"]["airport"]] += 1
    for _ in range(3):
        for flights in by_tail.values():
            for i, f in enumerate(flights):
                if not f["from"]["airport"]:
                    before = flights[i - 1]["to"]["airport"] if i and f["from"]["time"] - flights[i - 1]["to"]["time"] < 20 * 3600 else None
                    f["from"]["airport"] = infer(f, False, known, routes, before)
                if not f["to"]["airport"]:
                    after = flights[i + 1]["from"]["airport"] if i + 1 < len(flights) and flights[i + 1]["from"]["time"] - f["to"]["time"] < 20 * 3600 else None
                    f["to"]["airport"] = infer(f, True, known, routes, after)


def percentile(values: list[float], share: float) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, int(len(ordered) * share))]


def main() -> None:
    files = defaultdict(list)
    for file in sorted(RAW.glob("20*/trace_full_*.gz")):
        files[file.name].append(file)
    with Pool() as pool:
        tails = {f[0]["tail"]: f for f in pool.map(flights_of, files.values(), chunksize=8) if f}
    routes = published()
    total = sum(len(f) for f in tails.values())
    print(len(tails), "aircraft", total, "stretches under a flight number")

    # Test the inference: hide one seen end in five, and see whether it comes back right.
    ends = [f[s] for fs in tails.values() for f in fs for s in ("from", "to") if f[s]["seen"]]
    hidden = {id(e) for i, e in enumerate(ends) if i * 7919 % 5 == 0}
    settle(tails, routes, hidden)
    tested = [e for e in ends if id(e) in hidden]
    answered = [e for e in tested if e["airport"]]
    airport_test = {"hidden": len(tested), "answered": len(answered), "right": sum(e["airport"] == e["seen"] for e in answered)}
    print("airport inference", airport_test)
    settle(tails, routes)

    # Fit how long the unseen part takes, on tracks seen down to the ground.
    samples = {False: [], True: []}
    with Pool() as pool:
        for part in pool.imap_unordered(approach_samples, files.values(), chunksize=8):
            for last, distance, feet, minutes in part:
                samples[last].append((distance, feet / 1000, minutes))
    timing, timing_test = {}, {}
    for last, rows in samples.items():
        fit, test = [r for i, r in enumerate(rows) if i % 4], rows[::4]
        timing[last] = Minutes(fit)
        errors = [abs(timing[last](d, h * 1000) - m) for d, h, m in test]
        timing_test["landing" if last else "takeoff"] = {"tested": len(test), "median_error": round(statistics.median(errors), 1), "p90_error": round(percentile(errors, 0.9), 1)}
    print("timing", timing_test)

    legs, dropped = [], Counter()
    for tail, flights in tails.items():
        for f in flights:
            a, b = f["from"], f["to"]
            if not a["airport"] or not b["airport"]:
                dropped["an airport could not be established"] += 1
                continue
            if a["airport"] == b["airport"]:
                dropped["came back to the same airport or was seen only near it"] += 1
                continue
            off = a["time"] - 60 * (0 if a["alt"] == 0 else timing[False](km(a["at"], AIRPORTS.at[a["airport"]]), a["alt"]))
            on = b["time"] + 60 * (0 if b["alt"] == 0 else timing[True](km(b["at"], AIRPORTS.at[b["airport"]]), b["alt"]))
            distance = km(AIRPORTS.at[a["airport"]], AIRPORTS.at[b["airport"]])
            if not distance / 16 < (on - off) / 60 < distance / 6 + 60:
                dropped["the time does not fit the distance"] += 1
                continue
            legs.append({"tail": tail, "type": f["type"], "flight": f["flight"], "from": a["airport"], "to": b["airport"], "off": off, "on": on, "seen": [bool(a["seen"]), bool(b["seen"])]})  # fmt: skip
    legs.sort(key=lambda x: (x["tail"], x["off"]))
    # An aircraft cannot fly two flights at once. Estimated times may overlap a little; beyond that, the worse-seen flight goes.
    kept: list[dict] = []
    for x in legs:
        while kept and kept[-1]["tail"] == x["tail"] and x["off"] < kept[-1]["on"] - 900:
            dropped["overlaps another flight of the same aircraft"] += 1
            if sum(kept[-1]["seen"]) >= sum(x["seen"]):
                break
            kept.pop()
        else:
            kept.append(x)
    legs = kept
    print(len(legs), "flights", dict(dropped))
    write(legs, {"stretches": total, "flights": len(legs), "dropped": dropped, "airports": airport_test, "timing": timing_test})


def write(legs: list[dict], quality: dict) -> None:
    """One file per operating day, with times in minutes after 04:00 in India."""
    used = sorted({c for x in legs for c in (x["from"], x["to"])})
    days = defaultdict(list)
    for x in legs:
        local = datetime.fromtimestamp(x["off"], UTC) + IST - timedelta(minutes=DAY_STARTS)
        midnight = datetime(local.year, local.month, local.day, tzinfo=UTC)
        x["start"] = int((local - midnight).total_seconds() // 60)
        x["minutes"] = max(1, round((x["on"] - x["off"]) / 60))
        days[midnight.date().isoformat()].append(x)
    # Raw days start at 05:30 in India, so the first operating day lacks its early flights.
    raw = sorted(p.name for p in RAW.glob("20??-??-??"))
    complete = [d for d in sorted(days) if raw[0] < d <= raw[-1]]
    OUT.mkdir(parents=True, exist_ok=True)
    for file in OUT.glob("*.json"):
        file.unlink()
    for day in complete:
        planes = defaultdict(list)
        for x in days[day]:
            planes[x["tail"], x["type"]].append([x["flight"], used.index(x["from"]), used.index(x["to"]), x["start"], x["start"] + x["minutes"], x["seen"][0] + 2 * x["seen"][1]])
        rows = [[tail, kind, flights] for (tail, kind), flights in sorted(planes.items())]
        (OUT / f"{day}.json").write_text(json.dumps(rows, separators=(",", ":")), "utf-8")
        print(day, len(rows), "aircraft", sum(len(r[2]) for r in rows), "flights")
    airports = [[c, AIRPORTS.info[c]["city"], AIRPORTS.info[c]["country"], *(round(v, 3) for v in AIRPORTS.at[c])] for c in used]
    index = {"days": complete, "airports": airports, "airlines": AIRLINES, "quality": quality}
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), "utf-8")


def approach_samples(files: list[Path]) -> list[tuple]:
    """Points between 30 and 600 km from a runway whose takeoff or landing was seen, with the minutes to it."""
    out = []
    for piece in pieces(read_track(files)[1]):
        for last in (False, True):
            end = piece[-1 if last else 0]
            code = AIRPORTS.nearest(end[1:3], 6) if end[3] == 0 else None
            if not code or len(piece) < 30:
                continue
            times = [p[0] for p in piece]
            for minutes in (6, 12, 20, 35, 55):
                i = bisect_left(times, end[0] + (-60 if last else 60) * minutes)
                if 0 < i < len(piece) - 1 and piece[i][3] and abs(piece[i][0] - end[0]) / 60 < minutes + 3:
                    out.append((last, km(piece[i][1:3], AIRPORTS.at[code]), piece[i][3], abs(piece[i][0] - end[0]) / 60))
    return out


if __name__ == "__main__":
    main()
