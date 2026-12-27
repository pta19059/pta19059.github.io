"""Read-only publication check for the monthly GitHub catalog."""
import argparse
import json
import re
import sys
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path

CATEGORIES = ("ai", "ml", "agents", "security", "modernisation")
NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]*/[A-Za-z0-9_.-]+")


def check(ok, message):
    if not ok:
        raise ValueError(message)


def timestamp(value, field):
    try:
        date = datetime.fromisoformat(value[:-1] + "+00:00" if value.endswith("Z") else value)
        check(date.utcoffset() == timedelta(0), field)
        return date
    except (AttributeError, TypeError, ValueError):
        raise ValueError(f"{field} must be an ISO timestamp in UTC") from None


def inspect_snapshot(data):
    check(isinstance(data, dict), "expected a JSON object")
    generated = timestamp(data.get("generatedAt"), "generatedAt")
    rows = data.get("repositories")
    check(data.get("minStars") == 10000, "expected a 10,000-star threshold")
    check(isinstance(rows, list) and rows, "empty or missing repositories")
    scanned = data.get("scanned")
    check(type(scanned) is int and scanned >= len(rows), "invalid scanned count")
    ids, names = set(), set()
    counts = Counter()
    for i, row in enumerate(rows):
        check(isinstance(row, dict), f"invalid row {i}")
        name, rid = row.get("fullName"), row.get("id")
        check(isinstance(name, str) and NAME.fullmatch(name) and name.split("/")[1] not in (".", ".."),
              f"invalid repository name at row {i}")
        check(type(rid) is int and rid > 0, f"{name} invalid ID")
        check(rid not in ids and name.lower() not in names, f"{name} duplicate repository")
        ids.add(rid)
        names.add(name.lower())
        check(row.get("url") == f"https://github.com/{name}", f"{name} invalid URL")
        for field, minimum in (("stars", 10000), ("forks", 0)):
            check(type(row.get(field)) is int and row[field] >= minimum, f"{name} invalid {field}")
        check(isinstance(row.get("archived"), bool), f"{name} invalid archive flag")
        check("fork" not in row or isinstance(row["fork"], bool), f"{name} invalid fork flag")
        for field in ("description", "language", "license"):
            check(field in row and (row[field] is None or isinstance(row[field], str)),
                  f"{name} invalid {field}")
        topics = row.get("topics")
        check(isinstance(topics, list) and all(isinstance(t, str) for t in topics), f"{name} invalid topics")
        cats = row.get("categories")
        check(isinstance(cats, list) and cats and all(c in CATEGORIES for c in cats)
              and len(cats) == len(set(cats)), f"{name} invalid categories")
        counts.update(cats)
        check("updatedAt" in row, f"{name} missing updatedAt")
        if row["updatedAt"] not in (None, ""):
            timestamp(row["updatedAt"], f"{name} updatedAt")
    check(all(counts[c] for c in CATEGORIES), "at least one category has no repositories")
    return generated, {"scanned": scanned, "repositories": len(rows), **{c: counts[c] for c in CATEGORIES}}


def verify(data, previous=None):
    generated, counts = inspect_snapshot(data)
    if previous is not None:
        last, baseline = inspect_snapshot(previous)
        check(generated >= last, "snapshot predates the previous one")
        for key, old in baseline.items():
            minimum_pct = 75 if key in CATEGORIES else 85
            check(100 * counts[key] >= minimum_pct * old,
                  f"unexpected drop in {key} from {old} to {counts[key]}")
    return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--previous", type=Path)
    args = parser.parse_args()
    try:
        snapshot = json.loads(args.snapshot.read_text(encoding="utf-8"))
        previous = json.loads(args.previous.read_text(encoding="utf-8")) if args.previous else None
        check(not args.previous or previous is not None, "invalid previous snapshot")
        print(json.dumps(verify(snapshot, previous)))
    except (OSError, ValueError) as error:
        sys.exit(f"Catalog check failed: {error}")


if __name__ == "__main__":
    main()
