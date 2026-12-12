"""Refresh annual World Bank WDI observations, with fail-closed validation."""
import argparse
import datetime as dt
import json
import math
import pathlib
import tempfile
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]

def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

def atomic_json(path, obj):
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
        json.dump(obj, f, ensure_ascii=False, indent=2, allow_nan=False)
        f.write("\n")
        tmp = pathlib.Path(f.name)
    tmp.replace(path)

def fetch(url):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "GlobalLifeCompare/2.0 (public WDI data)"})
            with urllib.request.urlopen(req, timeout=45) as response:
                return json.load(response)
        except (OSError, ValueError):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)

def parse_page(payload, indicator, countries, min_value, max_value, year_limit):
    if not isinstance(payload, list) or len(payload) != 2 or not isinstance(payload[0], dict) or not isinstance(payload[1], list):
        raise ValueError("Unexpected WDI response: " + indicator)
    meta, rows = payload
    result = {}
    for row in rows:
        country = row.get("countryiso3code")
        year = str(row.get("date", ""))
        if country not in countries or row.get("indicator", {}).get("id") != indicator or not year.isdigit() or not 2000 <= int(year) <= year_limit:
            raise ValueError("Unexpected WDI row: " + repr(row))
        value = row.get("value")
        if value is None:
            continue
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not min_value <= value <= max_value:
            raise ValueError("Invalid observation: " + repr(row))
        key = (country, year)
        if key in result and result[key] != value:
            raise ValueError("Conflicting observation: " + repr(key))
        result[key] = value
    return int(meta["pages"]), result

def collect(series, year_limit, getter=fetch):
    countries = sorted(series["points"])
    url = "https://api.worldbank.org/v2/country/" + ";".join(countries) + "/indicator/" + series["indicator"]
    values = {}
    page, pages = 1, 1
    while page <= pages:
        query = urllib.parse.urlencode({"format": "json", "source": 2, "date": f"2000:{year_limit}", "per_page": 1000, "page": page})
        pages, result = parse_page(getter(url + "?" + query), series["indicator"], countries, series["min"], series["max"], year_limit)
        if not 1 <= pages <= 100:
            raise ValueError("Invalid page count")
        for key, value in result.items():
            if key in values and values[key] != value:
                raise ValueError("Duplicate conflicting observation")
            values[key] = value
        page += 1
    if len({c for c, y in values}) < len(countries) // 2:
        raise ValueError("Insufficient country coverage for " + series["indicator"])
    return values

def update(history, indicators, getter=fetch, now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    metrics = {m["id"]: m for m in indicators["metrics"]}
    changed = 0
    for key, series in history["series"].items():
        points = collect(series, now.year, getter)
        for (country, year), value in points.items():
            series["points"][country][year] = value
        metric = metrics[key]
        for country, years in series["points"].items():
            # Never erase missing observations; never mix a different source into
            # an already populated metric (e.g. OECD life expectancy).
            fresh = {year: value for (c, year), value in points.items() if c == country}
            if not fresh:
                continue
            year = max(fresh)
            old = metric["observations"][country]
            source = "wb_" + key
            if old and old["source"] != source:
                continue
            if old and old["year"].isdigit() and int(old["year"]) > int(year):
                continue
            new = {"value": fresh[year], "year": year, "source": source,
                   "reference": series["indicator"] + " · WDI API",
                   "status": "verified", "note": "WDI年度原始API数值；历史数据可能修订。"}
            if old != new:
                metric["observations"][country] = new
                changed += 1
    history["lastRefresh"] = now.isoformat(timespec="seconds")
    return changed

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fetch and validate without writing")
    args = parser.parse_args()
    hp, ip = ROOT / "data/history.json", ROOT / "data/indicators.json"
    history, indicators = read(hp), read(ip)
    changed = update(history, indicators)
    print(f"Validated all {len(history['series'])} series; {changed} latest observations changed.")
    if not args.check:
        atomic_json(hp, history)
        atomic_json(ip, indicators)

if __name__ == "__main__":
    main()
