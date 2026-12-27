#!/usr/bin/env python3
"""Build a static catalog from public GitHub repository metadata.

Run from the root of the repository. No third-party libraries are required.
Search includes archived projects and forks with their own 10,000+ stars.
"""
import argparse
from collections import Counter
import datetime as dt
import http.client
import json
import os
from pathlib import Path
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

if __package__:
    from .classify import classify
else:
    from classify import classify

MIN_STARS = 10_000
PAGE_SIZE = 100
ATTEMPTS = 6


class GitHub:
    """Serial search requests, respecting primary and secondary rate limits."""

    def __init__(self):
        token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
        self.interval = 2.12 if token else 6.2
        self.next_request = 0
        self.headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "10k-repository-catalog",
        }
        if token:
            self.headers["Authorization"] = f"Bearer {token}"

    def rate_headers(self, headers):
        if headers.get("Retry-After", "").isdigit():
            self.next_request = max(self.next_request, time.time() + int(headers["Retry-After"]) + 1)
        if headers.get("X-RateLimit-Remaining") == "0":
            self.next_request = max(self.next_request, int(headers.get("X-RateLimit-Reset", 0)) + 2)

    def search(self, stars, page=1):
        params = urlencode({
            "q": f"stars:{stars} is:public fork:true", "per_page": PAGE_SIZE,
            "sort": "stars", "order": "asc", "page": page,
        })
        request = Request(f"https://api.github.com/search/repositories?{params}", headers=self.headers)
        for attempt in range(ATTEMPTS):
            time.sleep(max(0, self.next_request - time.time()))
            self.next_request = time.time() + self.interval
            delay = 2 ** (attempt + 1)
            try:
                with urlopen(request, timeout=40) as response:
                    self.rate_headers(response.headers)
                    data = json.load(response)
                if data.get("incomplete_results") is False and "items" in data and "total_count" in data:
                    return data
                reason = "incomplete search"
            except HTTPError as exc:
                self.rate_headers(exc.headers)
                if exc.code in (403, 429):
                    delay = max(delay, 60 * (attempt + 1))
                elif exc.code not in (408, 500, 502, 503, 504):
                    raise
                reason = f"HTTP {exc.code}"
            except (URLError, TimeoutError, ConnectionError, http.client.HTTPException, ValueError) as exc:
                reason = type(exc).__name__
            if attempt < ATTEMPTS - 1:
                print(f"Retrying stars:{stars} page {page} after {reason}", flush=True)
                self.next_request = max(self.next_request, time.time() + delay)
        raise RuntimeError(f"GitHub search failed for stars:{stars} page {page}: {reason}")


def collect(search):
    """Use a moving star threshold instead of paging past GitHub's 1,000-hit cap.

    Windows overlap so repositories tied at the cutoff are fetched again, and
    small ranking changes during the scan are less likely to skip a project.
    """
    by_id = {}
    low = MIN_STARS
    expected = None
    while True:
        data = search(f">={low}")
        items = data["items"]
        total = data["total_count"]
        if expected is None:
            expected = total
        by_id.update((row["id"], row) for row in items)
        print(f"stars:>={low} | {total} in range | {len(by_id)} unique", flush=True)
        if total <= len(items):
            break
        if not items:
            raise RuntimeError("GitHub returned an empty page in a non-empty range")
        stars = sorted(item["stargazers_count"] for item in items)
        # Keep a small margin for star counts changing during pagination.
        cursor = stars[max(0, len(stars) - 5)]
        if cursor <= low:
            cursor = stars[-1]
        if cursor > low:
            low = cursor
            continue
        # A tie filling a whole page needs its own exact-star query.
        first = search(str(low))
        size = first["total_count"]
        if size > 1_000:
            raise RuntimeError(f"Over 1,000 repositories tied at {low} stars")
        for page in range(1, (size + PAGE_SIZE - 1) // PAGE_SIZE + 1):
            batch = first if page == 1 else search(str(low), page)
            by_id.update((row["id"], row) for row in batch["items"])
        low += 1
    # Search is live, not a transactional snapshot. Allow small fluctuations,
    # but never replace a good snapshot if a window was probably missed.
    if len(by_id) < expected - max(2, expected // 500):
        raise RuntimeError(f"Search returned only {len(by_id)} of about {expected} repositories")
    return list(by_id.values())


def format_repo(row):
    name = row["full_name"]
    description = " ".join((row.get("description") or "").split())
    topics = sorted(set(row.get("topics") or []))
    license_id = (row.get("license") or {}).get("spdx_id")
    return {
        "id": row["id"], "fullName": name,
        "description": description, "stars": row["stargazers_count"],
        "forks": row["forks_count"], "language": row.get("language"),
        "topics": topics, "categories": classify(name, description, topics),
        "updatedAt": row.get("pushed_at"), "archived": row["archived"],
        "fork": row["fork"], "url": f"https://github.com/{name}",
        "license": None if license_id == "NOASSERTION" else license_id,
    }


def build(rows):
    by_id = {row["id"]: row for row in rows}
    public = [
        format_repo(row) for row in by_id.values()
        if row.get("private") is False and row.get("visibility", "public") == "public"
        and row["stargazers_count"] >= MIN_STARS
    ]
    public.sort(key=lambda row: (-row["stars"], row["fullName"].casefold()))
    catalog = {
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "minStars": MIN_STARS, "scanned": len(public),
        "repositories": [row for row in public if row["categories"]],
    }
    return catalog, [row for row in public if not row["categories"]]


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
        temp = Path(f.name)
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        f.write("\n")
    temp.chmod(0o644)
    temp.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, help="Reuse a JSON array of raw GitHub repository objects")
    parser.add_argument("--output", type=Path, default=Path("data/catalog.json"))
    parser.add_argument("--audit", type=Path, help="Optional local list of public repositories without topic matches")
    args = parser.parse_args()
    if args.audit and args.audit.resolve() == args.output.resolve():
        parser.error("--audit must differ from --output")
    rows = json.loads(args.input.read_bytes()) if args.input else collect(GitHub().search)
    catalog, excluded = build(rows)
    repos = catalog["repositories"]
    if not repos:
        raise RuntimeError("Refusing to publish an empty catalog")
    if args.audit:
        write_json(args.audit, excluded)
    write_json(args.output, catalog)
    counts = Counter(tag for repo in repos for tag in repo["categories"])
    print(f"Published data for {len(repos)} of {catalog['scanned']} repositories: {dict(counts)}")


if __name__ == "__main__":
    main()
