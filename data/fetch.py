"""Downloads the open sources into data/raw. Keeps only aircraft registered in India.

python data/fetch.py 2026-12-14 2026-12-20

Each day streams about 3.6 GB from github.com/adsblol and keeps about 40 MB of it.
"""

import io
import sys
import tarfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

RAW = Path(__file__).with_name("raw")
AIRPORTS = "https://davidmegginson.github.io/ourairports-data/airports.csv"
ROUTES = "https://raw.githubusercontent.com/vradarserver/standing-data/main/routes/schema-01/{0}/{1}-all.csv"
AIRLINES = ["IGO", "AIC", "AXB", "AKJ", "SEJ", "LLR", "SDG", "BDA"]


class Parts(io.RawIOBase):
    """The parts of a split archive, read as one stream."""

    def __init__(self, urls: list[str]):
        self.urls, self.part = urls, None

    def readable(self) -> bool:
        return True

    def readinto(self, buffer) -> int:
        while True:
            if self.part is None:
                if not self.urls:
                    return 0
                self.part = urllib.request.urlopen(self.urls.pop(0), timeout=60)
            data = self.part.read(len(buffer))
            if data:
                buffer[: len(data)] = data
                return len(data)
            self.part = None


def tracks(day: date) -> None:
    folder = RAW / day.isoformat()
    if (folder / "done").exists():
        return
    folder.mkdir(parents=True, exist_ok=True)
    tag = f"v{day:%Y.%m.%d}-planes-readsb-prod-0"
    base = f"https://github.com/adsblol/globe_history_{day.year}/releases/download/{tag}/{tag}.tar"
    with tarfile.open(fileobj=io.BufferedReader(Parts([base + ".aa", base + ".ab"]), 1 << 20), mode="r|") as archive:
        for member in archive:
            name = Path(member.name).name
            if member.isfile() and name.startswith("trace_full_80"):  # 0x800000 to 0x83ffff is India's block.
                (folder / f"{name}.gz").write_bytes(archive.extractfile(member).read())
    (folder / "done").touch()
    print(day, len(list(folder.glob("*.gz"))), "aircraft", flush=True)


def main() -> None:
    first, last = (date.fromisoformat(a) for a in sys.argv[1:3])
    RAW.mkdir(exist_ok=True)
    urllib.request.urlretrieve(AIRPORTS, RAW / "airports.csv")
    for code in AIRLINES:
        urllib.request.urlretrieve(ROUTES.format(code[0], code), RAW / f"routes-{code}.csv")
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(tracks, [first + timedelta(n) for n in range((last - first).days + 1)]))


if __name__ == "__main__":
    main()
