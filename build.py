#!/usr/bin/env python3
"""Bundle the whole app into ONE self-contained file: dist/index.html.

Local <link rel="stylesheet"> and <script src> tags in index.html are inlined
in their original order (so css/pengeluaran.css still loads after
css/style.css). Stdlib only, no npm needed.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"

LINK_RE = re.compile(r'[ \t]*<link\b[^>]*rel=["\']stylesheet["\'][^>]*>[ \t]*\n?', re.I)
SCRIPT_RE = re.compile(r'[ \t]*<script\b[^>]*\bsrc=["\']([^"\']+)["\'][^>]*>\s*</script>[ \t]*\n?', re.I)
HREF_RE = re.compile(r'href=["\']([^"\']+)["\']', re.I)


def is_local(url: str) -> bool:
    return not re.match(r"^(?:[a-z]+:)?//|^data:", url, re.I)


def read(rel: str) -> str:
    path = ROOT / rel
    if not path.is_file():
        sys.exit(f"build.py: file not found: {rel}")
    return path.read_text(encoding="utf-8")


def bundle(html: str, pattern, get_url, label: str, sep: str):
    """Collect local files in order; return (html with first tag replaced, text)."""
    parts, first = [], True

    def repl(m):
        nonlocal first
        url = get_url(m)
        if not url or not is_local(url):
            return m.group(0)
        parts.append(f"/* ===== {url} ===== */\n" + read(url).strip() + "\n")
        if first:
            first = False
            return f"@@{label}@@\n"
        return ""

    html = pattern.sub(repl, html)
    return html, sep.join(parts)


def main() -> None:
    html = read("index.html")

    html, css = bundle(
        html, LINK_RE,
        lambda m: (HREF_RE.search(m.group(0)) or [None, None])[1],
        "CSS", "\n",
    )
    html, js = bundle(html, SCRIPT_RE, lambda m: m.group(1), "JS", "\n;\n")

    # Keep inline code from closing its own tag early.
    js = re.sub(r"</(script)", r"<\\/\1", js, flags=re.I)
    css = re.sub(r"</(style)", r"<\\/\1", css, flags=re.I)

    if "@@CSS@@" in html:
        html = html.replace("@@CSS@@", f"<style>\n{css}</style>")
    if "@@JS@@" in html:
        html = html.replace("@@JS@@", f"<script>\n{js}</script>")

    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    (DIST / "index.html").write_text(html, encoding="utf-8")
    (DIST / ".nojekyll").touch()

    for asset in ("manifest.webmanifest", "sw.js", "icon.svg"):
        shutil.copy2(ROOT / asset, DIST / asset)

    size = (DIST / "index.html").stat().st_size
    print(f"Built dist/index.html: {size:,} B (single file)")


if __name__ == "__main__":
    main()
