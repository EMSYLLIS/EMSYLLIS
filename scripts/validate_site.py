#!/usr/bin/env python3
"""Validate local HTML asset references without executing application code."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import sys

ROOT = Path(__file__).resolve().parents[1]
CHECKED = {".html", ".css", ".js", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".json", ".webmanifest"}

class Refs(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        for key in ("href", "src"):
            value = a.get(key)
            if value:
                self.refs.append((tag, key, value))

errors = []
pages = sorted(ROOT.rglob("*.html"))
for page in pages:
    if any(part in {".git", "node_modules"} for part in page.parts):
        continue
    parser = Refs()
    try:
        parser.feed(page.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{page.relative_to(ROOT)}: HTML read/parse error: {exc}")
        continue
    for tag, attr, raw in parser.refs:
        value = raw.strip()
        if not value or value.startswith(("#", "//")):
            continue
        parsed = urlsplit(value)
        if parsed.scheme or parsed.netloc:
            continue
        target = unquote(parsed.path)
        if not target:
            continue
        candidate = (ROOT / target.lstrip("/")) if target.startswith("/") else (page.parent / target)
        candidate = candidate.resolve()
        if candidate.suffix.lower() not in CHECKED:
            continue
        if candidate.is_dir():
            candidate = candidate / "index.html"
        if not candidate.is_file():
            errors.append(f"{page.relative_to(ROOT)}: missing {attr}={value!r}")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"Validated {len(pages)} HTML pages: all local HTML/CSS/JS/media/manifest references exist.")
