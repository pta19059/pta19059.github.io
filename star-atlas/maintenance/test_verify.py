import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

if __package__:
    from .verify import CATEGORIES, verify
else:
    from verify import CATEGORIES, verify


def snapshot(n=10):
    rows = [{"id": i + 1, "fullName": f"owner/tool{i}", "stars": 10000, "forks": 0,
             "url": f"https://github.com/owner/tool{i}", "archived": i == 0,
             "categories": list(CATEGORIES), "topics": [], "updatedAt": None, "language": None,
             "description": "", "license": None} for i in range(n)]
    return dict(generatedAt="2026-12-27T00:00:00Z", scanned=100, minStars=10000, repositories=rows)


class SnapshotTests(unittest.TestCase):
    def test_inclusive_threshold_and_multilabel(self):
        data = snapshot()
        data["repositories"][0]["updatedAt"] = "2024-01-02T03:04:05+00:00"
        counts = verify(data)
        self.assertEqual(counts["repositories"], 10)
        self.assertTrue(all(counts[c] == 10 for c in CATEGORIES))

    def test_invalid_metadata(self):
        for change in ({"minStars": 9999}, {"scanned": 9}, {"repositories": []},
                       {"generatedAt": "2026-01-01"}, {"generatedAt": None}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                verify({**snapshot(), **change})

    def test_invalid_rows(self):
        for change in ({"id": 2}, {"id": True}, {"fullName": "OWNER/Tool1", "url": "https://github.com/OWNER/Tool1"},
                       {"url": "https://github.com/owner/tool1"}, {"fullName": "owner/.."},
                       {"stars": 9999}, {"forks": -1}, {"archived": 0}, {"fork": 1}, {"topics": "ai"},
                       {"categories": []}, {"categories": ["ai", "ai"]}, {"categories": ["bad"]},
                       {"updatedAt": "invalid"}, {"license": {}}):
            data = snapshot()
            data["repositories"][0].update(change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                verify(data)

    def test_regressions(self):
        data = snapshot()
        for row in data["repositories"][:3]:
            row["categories"].remove("ml")
        for candidate in (snapshot(8), data, {**snapshot(), "scanned": 84},
                          {**snapshot(), "generatedAt": "2025-01-01T00:00:00Z"}):
            with self.assertRaises(ValueError):
                verify(candidate, snapshot())
        self.assertEqual(verify(snapshot(9), snapshot())["repositories"], 9)

    def test_cli_is_read_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            candidate, old = (Path(tmp) / s for s in ("catalog.json", "old.json"))
            for path, data in ((candidate, snapshot()), (old, snapshot(10))):
                path.write_text(json.dumps(data))
            command = [sys.executable, str(Path(__file__).with_name("verify.py")), str(candidate), "--previous", str(old)]
            self.assertEqual(json.loads(subprocess.check_output(command))["repositories"], 10)
            candidate.write_text(json.dumps(snapshot(2)))
            failed = subprocess.run(command, capture_output=True)
            self.assertNotEqual(failed.returncode, 0)
            self.assertIn(b"unexpected drop", failed.stderr)
            self.assertEqual(json.loads(old.read_text()), snapshot())
            self.assertEqual(json.loads(candidate.read_text()), snapshot(2))


if __name__ == "__main__":
    unittest.main()
