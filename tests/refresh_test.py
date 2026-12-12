import copy
import datetime as dt
import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("refresh", pathlib.Path(__file__).resolve().parents[1] / "scripts/refresh_data.py")
r = importlib.util.module_from_spec(spec)
spec.loader.exec_module(r)

def row(c, y, v):
    return {"countryiso3code": c, "date": str(y), "value": v, "indicator": {"id": "X"}}

class RefreshTests(unittest.TestCase):
    def setUp(self):
        self.series = {"indicator": "X", "min": 0, "max": 100, "points": {"AUS": {"2022": 1}, "NZL": {}}}
        self.history = {"series": {"x": self.series}, "lastRefresh": None}
        self.indicators = {"metrics": [{"id": "x", "observations": {"AUS": None, "NZL": {"source": "other", "year": "2020", "value": 3}}}]}
        self.now = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)

    def test_missing_and_source_protection(self):
        getter = lambda url: [{"pages": 1}, [row("AUS", 2025, 8), row("AUS", 2024, None), row("NZL", 2025, 9)]]
        self.assertEqual(r.update(self.history, self.indicators, getter, self.now), 1)
        self.assertEqual(self.series["points"]["AUS"], {"2022": 1, "2025": 8})
        self.assertEqual(self.indicators["metrics"][0]["observations"]["NZL"]["value"], 3)
        self.assertEqual(self.indicators["metrics"][0]["observations"]["AUS"]["value"], 8)

    def test_bad_rows(self):
        for x in [row("AUS", 2025, 101), row("AUS", 2027, 3), row("XXX", 2025, 1), row("AUS", 2025, True)]:
            with self.assertRaises(ValueError):
                r.parse_page([{"pages": 1}, [x]], "X", ["AUS"], 0, 100, 2026)

    def test_paging(self):
        def getter(url):
            return [{"pages": 2}, [row("AUS", 2024, 3) if r.urllib.parse.parse_qs(r.urllib.parse.urlparse(url).query)["page"] == ["1"] else row("NZL", 2025, 4)]]
        self.assertEqual(len(r.collect(self.series, 2026, getter)), 2)

    def test_downgrade(self):
        self.indicators["metrics"][0]["observations"]["AUS"] = {"source": "wb_x", "year": "2026", "value": 6}
        r.update(self.history, self.indicators, lambda url: [{"pages": 1}, [row("AUS", 2025, 8)]], self.now)
        self.assertEqual(self.indicators["metrics"][0]["observations"]["AUS"]["value"], 6)

    def test_empty(self):
        with self.assertRaises(ValueError):
            r.collect(self.series, 2026, lambda url: [{"pages": 1}, []])

if __name__ == "__main__":
    unittest.main()
