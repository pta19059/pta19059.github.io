"""Offline checks for retrieval, data hygiene, and classification."""
from contextlib import redirect_stdout
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlparse

from scripts import update
from scripts.classify import classify


def repo(number, stars=10_000):
    return {
        "id": number, "full_name": f"example/project-{number}",
        "private": False, "visibility": "public", "description": None,
        "topics": ["ai"], "stargazers_count": stars, "forks_count": 40,
        "pushed_at": "2026-01-01T10:20:30Z", "archived": False, "fork": False,
    }


def mock_search(rows):
    def search(stars, page=1):
        if stars.startswith(">="):
            remaining = [row for row in rows if row["stargazers_count"] >= int(stars[2:])]
        else:
            remaining = [row for row in rows if row["stargazers_count"] == int(stars)]
        start = (page - 1) * update.PAGE_SIZE
        assert start < 1000
        return {
            "total_count": len(remaining), "incomplete_results": False,
            "items": remaining[start:start + update.PAGE_SIZE],
        }
    return search


class MockResponse(io.BytesIO):
    headers = {}

    def __init__(self, value):
        super().__init__(json.dumps(value).encode())


class SearchTests(unittest.TestCase):
    def test_scans_more_than_one_thousand_with_overlapping_ties(self):
        rows = [repo(i, 10_000 + i // 7) for i in range(1784)]
        with redirect_stdout(io.StringIO()):
            found = update.collect(mock_search(rows))
        self.assertEqual(found, rows)

    def test_full_page_tied_at_minimum(self):
        rows = [repo(i, 10_000 + i // 218) for i in range(551)]
        with redirect_stdout(io.StringIO()):
            self.assertEqual(update.collect(mock_search(rows)), rows)

    def test_rejects_unexpected_hole(self):
        def search(_):
            return {"total_count": 300, "items": []}
        with self.assertRaises(RuntimeError), redirect_stdout(io.StringIO()):
            update.collect(search)

    @patch.dict(os.environ, {"GH_TOKEN": "", "GITHUB_TOKEN": ""})
    @patch("scripts.update.time.sleep")
    @patch("scripts.update.urlopen")
    def test_retries_incomplete_and_throttled_responses(self, fetch, sleep):
        success = {"incomplete_results": False, "items": [], "total_count": 0}
        fetch.side_effect = [
            MockResponse({"incomplete_results": True}),
            HTTPError("", 429, "Rate limited", {"Retry-After": "75"}, None),
            MockResponse(success),
        ]
        client = update.GitHub()
        with redirect_stdout(io.StringIO()):
            self.assertEqual(client.search(">=10000"), success)
        self.assertGreaterEqual(client.interval, 6)
        self.assertGreater(sleep.call_args.args[0], 74)
        request = fetch.call_args.args[0]
        self.assertFalse(request.has_header("Authorization"))
        query = parse_qs(urlparse(request.full_url).query)
        self.assertEqual(query["q"], ["stars:>=10000 is:public fork:true"])
        self.assertEqual(query["order"], ["asc"])
        self.assertEqual(query["sort"], ["stars"])

    @patch.dict(os.environ, {"GH_TOKEN": "fixture"})
    @patch("scripts.update.time.sleep")
    @patch("scripts.update.urlopen")
    def test_authenticated_search_does_not_accept_permanent_partial_results(self, fetch, sleep):
        fetch.side_effect = lambda *a, **k: MockResponse({"incomplete_results": True})
        client = update.GitHub()
        self.assertGreater(client.interval, 2)
        with self.assertRaises(RuntimeError), redirect_stdout(io.StringIO()):
            client.search(">=10000")
        self.assertEqual(fetch.call_count, update.ATTEMPTS)


class CatalogTests(unittest.TestCase):
    def test_only_unique_public_eligible_repos_sorted_including_forks_and_archives(self):
        rows = [
            repo(1, 9999), repo(2), repo(2, 10001),
            dict(repo(3), private=True), dict(repo(4), visibility="internal"),
            dict(repo(5), archived=True), dict(repo(6, 10010), fork=True),
            dict(repo(7), topics=[]),
        ]
        result, audit = update.build(rows)
        self.assertEqual(result["scanned"], 4)
        self.assertEqual([x["id"] for x in result["repositories"]], [6, 2, 5])
        self.assertTrue(result["repositories"][0]["fork"])
        self.assertTrue(result["repositories"][-1]["archived"])
        self.assertEqual([x["id"] for x in audit], [7])

    def test_fields(self):
        entry = update.format_repo(dict(repo(1), license={"spdx_id": "NOASSERTION"}))
        self.assertEqual(entry["description"], "")
        self.assertEqual(entry["url"], "https://github.com/example/project-1")
        self.assertEqual(entry["updatedAt"], "2026-01-01T10:20:30Z")
        self.assertIsNone(entry["license"])
        self.assertIsNone(entry["language"])

    def test_output_atomic_and_preserves_unicode(self):
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder) / "data" / "list.json"
            data = {"text": "Édition • 智能体"}
            update.write_json(dest, data)
            self.assertEqual(json.loads(dest.read_bytes()), data)
            self.assertEqual(list(dest.parent.iterdir()), [dest])


class ClassificationTests(unittest.TestCase):
    def test_general_tools_are_not_machine_learning_projects(self):
        self.assertEqual(classify("org/charts", "Plotting library", ["data-science"]), [])
        self.assertEqual(classify("org/desktop", "Fine-tuning Windows 11"), [])
        self.assertEqual(classify("org/charts", "LLM training", ["data-science"]), ["ai", "ml"])
        self.assertEqual(classify("org/cpu", "LLM inference in C++"), ["ai", "ml"])
        self.assertEqual(classify("org/forecast", "Time series foundation model"), ["ai", "ml"])

    def test_incidental_topics_preserve_other_categories(self):
        self.assertEqual(classify("googleworkspace/cli", "", ["auth", "ai-agent"]), ["ai", "agents"])
        self.assertEqual(classify("ramitsurana/awesome-kubernetes", "", ["ml"]), ["modernisation"])
        self.assertEqual(classify("ShareX/ShareX", "", ["ocr"]), [])
        self.assertEqual(classify("org/web", "AI for user-agent detection"), ["ai"])
        self.assertEqual(classify("org/web", "AI for user-agent detection using AI agents"), ["ai", "agents"])

    def test_long_descriptions_keep_explicit_topics(self):
        text = "Book list " * 400 + "machine learning"
        self.assertEqual(classify("org/books", text), [])
        self.assertEqual(classify("org/books", text, ["machine-learning"]), ["ai", "ml"])

    def test_sparse_and_specialised_metadata(self):
        self.assertEqual(classify("meituan-longcat/LongCat-Video"), ["ai", "ml"])
        self.assertEqual(classify("org/demo", "Generative UI framework"), ["ai"])
        self.assertEqual(classify("org/demo", "", ["aiops"]), ["ai"])
        for topic in ("release-automation", "event-sourcing", "cqrs"):
            self.assertEqual(classify("org/demo", "", [topic]), ["modernisation"])

    def test_examples(self):
        cases = [
            ("org/learning", "machine-learning models", [], ["ai", "ml"]),
            ("org/abc", "AI agents for Kubernetes", [], ["ai", "agents", "modernisation"]),
            ("org/abc", "Vulnerability scanner", ["cloud-native"], ["security", "modernisation"]),
            ("org/abc", "基于LLM的智能体", [], ["ai", "agents"]),
            ("org/abc", "Application modernisation", [], ["modernisation"]),
            ("org/abc", "APP MODERNIZATION", [], ["modernisation"]),
            ("org/abc", "Web application firewall", [], ["security"]),
            ("org/abc", "Aplicaciones de inteligencia artificial", [], ["ai"]),
            ("org/abc", "Apprendimento automatico", [], ["ai", "ml"]),
            ("org/abc", "Agent for monitoring modern cloud models", [], []),
            ("org/mail", "Secure and fast e-mail", [], []),
            ("org/usb", "USB formatting utility", ["gpt", "uefi"], []),
            ("org/web", "See https://tools.example.ai/ for details", [], []),
            ("org/addon", "Build an app with GPT-4", [], ["ai"]),
            ("org/mcp-server", "Database integration", [], ["ai", "agents"]),
            ("org/identity", "Identity management", [], ["security"]),
            ("org/k8s", "Cluster administration", [], ["modernisation"]),
            ("org/abc", "Migration guide and modern UI framework", [], []),
            ("org/abc", "", ["ai-agents", "mlops", "security", "gitops"],
             ["ai", "ml", "agents", "security", "modernisation"]),
            ("OpenAI/Codex", None, None, ["ai", "agents"]),
            ("hashicorp/vault", "", [], ["security"]),
            ("dotnet/eShop", "", [], ["modernisation"]),
        ]
        for name, description, topics, expected in cases:
            with self.subTest(name=name, text=description):
                self.assertEqual(classify(name, description, topics), expected)


if __name__ == "__main__":
    unittest.main()
