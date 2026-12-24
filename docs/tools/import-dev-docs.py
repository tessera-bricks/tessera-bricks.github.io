#!/usr/bin/env python3
"""Imports the developer documentation of the three Tessera repositories into the site.

    docs/tools/import-dev-docs.py [--root DIR]

The Markdown files stay in their repository (`tessera-core/docs`, `tessera-engine/docs`,
`tessera-studio/docs`, the READMEs): the Rust examples they contain are compiled by `cargo test`, so
they cannot go out of date unnoticed. This script copies them into
`docs/src/content/docs/developer/` (and `en/developer/`, so the English interface finds them) with the
front matter Starlight wants, rewritten links and no rustdoc-hidden lines. The output is committed:
the deployment workflow only has this repository.

`--root` is the folder that holds the three repositories (default: the folder next to this one).
The pages are English only. Do not edit the generated files: edit the source and run this again.
"""
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE_DOCS = HERE.parent
CONTENT = SITE_DOCS / "src" / "content" / "docs"
BASE = "/docs"

# (repository, source path, page slug, sidebar order); the first page of a repository is its overview.
PAGES = [
    ("core", "README.md", "index", 0),
    ("core", "docs/ARCHITECTURE.md", "architecture", 1),
    ("core", "docs/LOADING.md", "loading", 2),
    ("core", "docs/COORDINATES.md", "coordinates", 3),
    ("core", "docs/ANCHORS.md", "anchors", 4),
    ("core", "docs/EDITING.md", "editing", 5),
    ("core", "docs/EXPORT.md", "export", 6),
    ("core", "docs/CATALOG.md", "catalogues", 7),
    ("core", "docs/LDRAW_RULES.md", "ldraw-rules", 8),
    ("core", "crates/tessera-core/tests/ldpe/README.md", "test-fixtures-ldpe", 20),
    ("core", "crates/tessera-core/tests/checks/README.md", "test-fixtures-checks", 21),
    ("engine", "README.md", "index", 0),
    ("engine", "docs/ARCHITECTURE.md", "architecture", 1),
    ("engine", "docs/STAGING.md", "staging", 2),
    ("engine", "docs/ANIMATION.md", "animation", 3),
    ("engine", "docs/RENDERING.md", "rendering", 4),
    ("engine", "docs/PLAYER.md", "player", 5),
    ("engine", "docs/NOTICE.md", "instructions", 6),
    ("engine", "docs/ARCHIVE.md", "files", 7),
    ("engine", "docs/WEB.md", "web-viewer", 8),
    ("engine", "crates/tessera-stage/README.md", "crate-tessera-stage", 20),
    ("engine", "crates/tessera-timeline/README.md", "crate-tessera-timeline", 21),
    ("engine", "crates/tessera-render/README.md", "crate-tessera-render", 22),
    ("engine", "crates/tessera-player/README.md", "crate-tessera-player", 23),
    ("engine", "crates/tessera-web/README.md", "crate-tessera-web", 24),
    ("studio", "README.md", "index", 0),
    ("studio", "docs/ARCHITECTURE.md", "architecture", 1),
    ("studio", "docs/DESKTOP.md", "desktop", 3),
    ("studio", "docs/WEB.md", "web", 4),
    ("studio", "docs/PART_CHECKS.md", "part-checks", 7),
    ("studio", "crates/tessera-studio-ui/README.md", "crate-tessera-studio-ui", 20),
    ("studio", "crates/tessera-studio/README.md", "crate-tessera-studio", 21),
]
REPOS = {"core": "tessera-core", "engine": "tessera-engine", "studio": "tessera-studio"}
TITLES = {"core": "Core", "engine": "Engine", "studio": "Studio"}

INDEX = """---
title: Developer documentation
description: How Tessera is built, repository by repository.
---

Tessera is three Rust projects that depend on each other in one direction only.

```text
tessera-core  ←  tessera-engine  ←  tessera-studio
```

- **[Core](__CORE__)** reads, edits, measures and exports LDraw models. No GPU, no interface.
- **[Engine](__ENGINE__)** shows a model in a setting, animated, with wgpu, on the desktop or in a web page. It also holds the standalone web viewer and its JavaScript API.
- **[Studio](__STUDIO__)** is the editor: a desktop application and a web page, built with egui.

These pages are generated from the documentation kept in each repository, where the Rust examples are
tested with `cargo test`. They are in English. For using the software, see the other sections of this
documentation.
"""


def title_and_body(text):
    """The first `# ` heading as the title, and the text without it (and without the banner image above it)."""
    lines = text.split("\n")
    title, out, found = None, [], False
    in_code = False
    for line in lines:
        if line.startswith("```"):
            in_code = not in_code
        if not found and not in_code:
            if re.match(r"^!\[[^\]]*\]\([^)]*\)\s*$", line):
                continue  # the banner above the title
            m = re.match(r"^#\s+(.*)$", line)
            if m:
                title, found = m.group(1).strip(), True
                continue
        out.append(line)
    return title, "\n".join(out).lstrip("\n")


def strip_hidden_lines(text):
    """Removes the lines rustdoc hides (`# use …`, a lone `#`) from Rust code blocks, and the attributes of the fence."""
    out, in_rust = [], False
    for line in text.split("\n"):
        m = re.match(r"^```(\w+)([^\n]*)$", line)
        if m and not in_rust:
            lang = m.group(1)
            in_rust = lang in ("rust", "no_run", "ignore", "should_panic", "compile_fail")
            out.append("```rust" if in_rust else f"```{lang}")
            continue
        if line.startswith("```"):
            in_rust = False
            out.append(line)
            continue
        if in_rust and (line == "#" or line.startswith("# ")):
            continue
        out.append(line)
    return "\n".join(out)


def page_url(locale, repo, slug):
    prefix = f"{BASE}/en" if locale == "en" else BASE
    return f"{prefix}/developer/{repo}/" + ("" if slug == "index" else f"{slug}/")


def rewrite_links(text, repo, source, locale, table, warnings):
    """Links to another imported file become site links; links to files that are not imported become plain text."""
    def fix(m):
        label, target = m.group(1), m.group(2)
        if re.match(r"^(https?:|mailto:|#)", target):
            return m.group(0)
        path, _, fragment = target.partition("#")
        key = (repo, normalise(Path(source).parent / path))
        if key in table:
            return f"[{label}]({page_url(locale, key[0], table[key])}{'#' + fragment if fragment else ''})"
        warnings.append(f"{repo}/{source}: link to {target} dropped")
        return label

    return re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", fix, text)


def normalise(p):
    parts = []
    for part in Path(p).parts:
        if part == "..":
            if parts:
                parts.pop()
        elif part != ".":
            parts.append(part)
    return "/".join(parts)


def build(root):
    table = {(repo, src): slug for repo, src, slug, _ in PAGES}
    warnings = []
    for locale, sub in (("fr", "developer"), ("en", "en/developer")):
        target = CONTENT / sub
        if target.exists():
            shutil.rmtree(target)
        target.mkdir(parents=True)
        index = INDEX
        for repo in REPOS:
            index = index.replace(f"__{repo.upper()}__", page_url(locale, repo, "index"))
        (target / "index.md").write_text(index)
        for repo, src, slug, order in PAGES:
            source = root / REPOS[repo] / src
            if not source.exists():
                warnings.append(f"missing: {source}")
                continue
            title, body = title_and_body(source.read_text())
            title = title or slug
            if slug == "index":
                title = f"{TITLES[repo]}: {title}"
            body = strip_hidden_lines(body)
            body = rewrite_links(body, repo, src, locale, table, warnings)
            front = f"---\ntitle: {quote(title)}\nsidebar:\n  order: {order}\n---\n\n"
            note = f"<!-- Generated by docs/tools/import-dev-docs.py from {REPOS[repo]}/{src}. Do not edit. -->\n\n"
            out = target / repo / ("index.md" if slug == "index" else f"{slug}.md")
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(front + note + body.rstrip("\n") + "\n")
    return warnings


def quote(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


if __name__ == "__main__":
    root = SITE_DOCS.parent.parent
    if "--root" in sys.argv:
        root = Path(sys.argv[sys.argv.index("--root") + 1]).resolve()
    warns = build(root)
    for w in sorted(set(warns)):
        print("warning:", w, file=sys.stderr)
    print(f"{len(PAGES)} pages x 2 languages into {CONTENT / 'developer'}")
