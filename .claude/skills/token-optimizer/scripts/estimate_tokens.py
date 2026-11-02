#!/usr/bin/env python3
"""Fast, offline token-count estimator for the token-optimizer skill.

Estimates token counts from character counts using standard heuristics:
  - English prose:  ~chars / 4   (~0.75 tokens/word)
  - Code / JSON:    ~chars / 3.5 (denser punctuation & identifiers)

This is a BALLPARK for ranking components against each other, not an exact
billing figure. For exact Claude input-token counts (including system prompt
and tool schemas) use the Anthropic API `count_tokens` endpoint.

Usage:
    python estimate_tokens.py path/to/file
    python estimate_tokens.py --text "some string to estimate"
    python estimate_tokens.py path/to/dir               # totals for a directory (recursive)
    python estimate_tokens.py path/to/dir --by-file     # per-file breakdown, ranked

Exit code is 0 on success, 1 on usage/IO error.
"""
from __future__ import annotations

import argparse
import os
import sys

PROSE_DIVISOR = 4.0
CODE_DIVISOR = 3.5

# Extensions we treat as code/JSON/markup (denser tokenization).
CODE_EXTS = {
    ".py", ".js", ".ts", ".tsx", ".jsx", ".json", ".jsonl", ".yaml", ".yml",
    ".toml", ".xml", ".html", ".htm", ".css", ".scss", ".java", ".c", ".h",
    ".cpp", ".hpp", ".cs", ".go", ".rs", ".rb", ".php", ".sh", ".bash", ".ps1",
    ".sql", ".kt", ".swift", ".scala", ".lua", ".r", ".pl", ".proto", ".graphql",
}

# Files we skip when scanning a directory (binary / noise).
SKIP_EXTS = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".ico", ".pdf", ".zip",
    ".gz", ".tar", ".tgz", ".7z", ".rar", ".exe", ".dll", ".so", ".dylib",
    ".bin", ".woff", ".woff2", ".ttf", ".otf", ".mp3", ".mp4", ".mov", ".wav",
    ".pyc", ".class", ".o", ".a", ".lock",
}
SKIP_DIRS = {".git", "node_modules", "__pycache__", ".venv", "venv", "dist",
             "build", ".idea", ".mypy_cache", ".pytest_cache", "target"}


def is_code(path: str) -> bool:
    return os.path.splitext(path)[1].lower() in CODE_EXTS


def estimate_from_chars(chars: int, code: bool) -> int:
    """Return the estimate for the appropriate text class."""
    divisor = CODE_DIVISOR if code else PROSE_DIVISOR
    return round(chars / divisor)


def read_text(path: str) -> str:
    with open(path, "r", encoding="utf-8", errors="replace") as fh:
        return fh.read()


def report_text(label: str, text: str, code: bool) -> int:
    """Print a one-item report; return the chosen estimate."""
    chars = len(text)
    words = len(text.split())
    prose = round(chars / PROSE_DIVISOR)
    codey = round(chars / CODE_DIVISOR)
    chosen = codey if code else prose
    kind = "code/JSON" if code else "prose"
    print(f"{label}")
    print(f"  chars:            {chars:,}")
    print(f"  words:            {words:,}")
    print(f"  prose est (/4):   {prose:,} tokens")
    print(f"  code  est (/3.5): {codey:,} tokens")
    print(f"  -> using {kind} estimate: {chosen:,} tokens")
    return chosen


def iter_files(root: str):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            ext = os.path.splitext(name)[1].lower()
            if ext in SKIP_EXTS:
                continue
            yield os.path.join(dirpath, name)


def report_dir(root: str, by_file: bool) -> int:
    rows = []
    total = 0
    for path in iter_files(root):
        try:
            text = read_text(path)
        except (OSError, UnicodeError):
            continue
        est = estimate_from_chars(len(text), is_code(path))
        total += est
        rows.append((est, len(text), path))

    if not rows:
        print(f"No readable text files found under: {root}")
        return 0

    rows.sort(reverse=True)
    print(f"Directory: {root}")
    print(f"Files scanned: {len(rows)}")
    print(f"Estimated total: {total:,} tokens\n")
    if by_file:
        print(f"{'est tokens':>11}  {'chars':>10}  file")
        print(f"{'-'*11}  {'-'*10}  {'-'*40}")
        for est, chars, path in rows:
            rel = os.path.relpath(path, root)
            print(f"{est:>11,}  {chars:>10,}  {rel}")
    return total


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Estimate token counts from char counts (ballpark, for ranking).")
    parser.add_argument("path", nargs="?", help="file or directory to estimate")
    parser.add_argument("--text", help="estimate this literal string instead of a path")
    parser.add_argument("--code", action="store_true",
                        help="force the code/JSON estimate (chars/3.5) for --text or a file")
    parser.add_argument("--by-file", action="store_true",
                        help="when path is a directory, print a per-file ranked breakdown")
    args = parser.parse_args(argv)

    if args.text is not None:
        report_text("(string)", args.text, code=args.code)
        return 0

    if not args.path:
        parser.print_usage()
        print("error: provide a file/directory path or --text", file=sys.stderr)
        return 1

    if not os.path.exists(args.path):
        print(f"error: path not found: {args.path}", file=sys.stderr)
        return 1

    if os.path.isdir(args.path):
        report_dir(args.path, by_file=args.by_file)
        return 0

    try:
        text = read_text(args.path)
    except OSError as exc:
        print(f"error: could not read {args.path}: {exc}", file=sys.stderr)
        return 1
    report_text(args.path, text, code=args.code or is_code(args.path))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
