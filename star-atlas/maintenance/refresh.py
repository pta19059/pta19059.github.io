"""Generate and validate the next snapshot before replacing the local file."""
from pathlib import Path
import argparse
import json
import os
import subprocess
import sys
import tempfile

from verify import verify

ROOT = Path(__file__).resolve().parents[1]
CURRENT = ROOT / "data" / "catalog.json"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, help="Local array of raw GitHub objects for replay")
    parser.add_argument("--audit", type=Path, help="Optional path for excluded projects outside the site")
    parser.add_argument("--check", action="store_true", help="Run without replacing the snapshot")
    args = parser.parse_args()
    if args.audit and args.audit.resolve().is_relative_to(ROOT):
        parser.error("Choose an audit path outside the site")
    old = json.loads(CURRENT.read_bytes())
    for directory in ("tests", "maintenance"):
        subprocess.run([sys.executable, "-B", "-m", "unittest", "discover", "-s", directory],
                       cwd=ROOT, check=True)
    with tempfile.TemporaryDirectory(dir=CURRENT.parent) as temp:
        file = Path(temp) / "candidate.json"
        command = [sys.executable, "-B", str(ROOT / "scripts" / "update.py"), "--output", str(file)]
        for flag, path in (("--input", args.input), ("--audit", args.audit)):
            if path:
                command.extend((flag, str(path.resolve())))
        subprocess.run(command, cwd=ROOT, check=True)
        candidate = json.loads(file.read_bytes())
        counts = verify(candidate, old)
        prev = {row["id"] for row in old["repositories"]}
        ids = {row["id"] for row in candidate["repositories"]}
        print(json.dumps({**counts, "added": len(ids - prev), "removed": len(prev - ids)}))
        if not args.check:
            if old != json.loads(CURRENT.read_bytes()):
                raise SystemExit("The index changed during this run. Recheck before replacing it.")
            os.replace(file, CURRENT)


if __name__ == "__main__":
    main()
