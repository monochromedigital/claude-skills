#!/usr/bin/env python3
"""Prepare a cloud environment's tracking lines without ever printing the key.

Reads the private file the dashboard made (default
~/.claude/skill-usage/cloud-environment.env) and prints, as JSON:
  host         Slate's upload address, for the Network access allowlist
  fingerprint  the first 12 hex digits of SHA-256(key), to compare with what a
               page holds (compute the same in the page; never read the key out)
  lines        the non-secret lines, with the environment's name filled in
With --copy NAME it also puts the full block, key included and the name filled
in, on the macOS clipboard for the user to paste. The key never reaches stdout.

Usage: env_lines.py [--file PATH] [--copy] NAME
"""

import argparse
import hashlib
import json
import os
import subprocess
import sys
from urllib.parse import urlparse

DEFAULT_FILE = "~/.claude/skill-usage/cloud-environment.env"
HEADERS = "OTEL_EXPORTER_OTLP_HEADERS"
NAME_KEY = "OTEL_RESOURCE_ATTRIBUTES"
FINGERPRINT_LENGTH = 12


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("name", help="the cloud environment's name, no spaces")
    parser.add_argument("--file", default=DEFAULT_FILE)
    parser.add_argument("--copy", action="store_true", help="put the full block on the clipboard")
    args = parser.parse_args()
    if any(c.isspace() or c in ',;"\\' for c in args.name):
        sys.exit("The name can't contain spaces, commas, semicolons, quotes or backslashes.")
    path = os.path.expanduser(args.file)
    try:
        raw = open(path, encoding="utf-8").read().splitlines()
    except OSError:
        sys.exit(f"{path} not found: set up cloud tracking from the dashboard README first (\"Cloud sessions\").")

    block, safe, key, endpoint = [], [], None, None
    for line in filter(None, (l.strip() for l in raw)):
        k, _, v = line.partition("=")
        if k == NAME_KEY:
            line = f"{NAME_KEY}=cloud.environment={args.name}"
        if k == HEADERS:
            key = v.strip('"').removeprefix("Authorization=Bearer ")
        else:
            safe.append(line)
        if k == "OTEL_EXPORTER_OTLP_ENDPOINT":
            endpoint = v
        block.append(line)
    if NAME_KEY not in "".join(block):
        line = f"{NAME_KEY}=cloud.environment={args.name}"
        block.append(line)
        safe.append(line)
    if not key or not endpoint:
        sys.exit(f"{path} is missing {HEADERS} or OTEL_EXPORTER_OTLP_ENDPOINT.")

    if args.copy:
        subprocess.run(["pbcopy"], input=("\n".join(block) + "\n").encode(), check=True)
    print(json.dumps({
        "host": urlparse(endpoint).hostname,
        "fingerprint": hashlib.sha256(key.encode()).hexdigest()[:FINGERPRINT_LENGTH],
        "lines": safe,
        "copied": args.copy,
    }, indent=2))


if __name__ == "__main__":
    main()
