#!/usr/bin/env python3
"""Restore da890da0 colors and map them onto global CSS tokens."""
from __future__ import annotations

import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REF = "da890da0aaf1be7485ed2a72f52e187e01394c56"
SKIP_NAMES = {"tokens.css", "retokenize-colors.py"}

HEX_MAP = {
    "#18C98B": "var(--brand-primary)",
    "#18c98b": "var(--brand-primary)",
    "#15B77E": "var(--button-primary-hover)",
    "#15b77e": "var(--button-primary-hover)",
    "#10B981": "var(--palette-emerald-500)",
    "#10b981": "var(--palette-emerald-500)",
    "#059669": "var(--palette-emerald-600)",
    "#047857": "var(--palette-emerald-700)",
    "#065F46": "var(--palette-emerald-800)",
    "#065f46": "var(--palette-emerald-800)",
    "#064E3B": "var(--palette-emerald-900)",
    "#064e3b": "var(--palette-emerald-900)",
    "#6EE7B7": "var(--palette-emerald-mint)",
    "#6ee7b7": "var(--palette-emerald-mint)",
    "#53E6B4": "var(--palette-emerald-bright)",
    "#53e6b4": "var(--palette-emerald-bright)",
    "#34D399": "var(--palette-emerald-300)",
    "#34d399": "var(--palette-emerald-300)",
    "#ECFDF5": "var(--palette-emerald-50)",
    "#ecfdf5": "var(--palette-emerald-50)",
    "#F0FDF4": "var(--palette-emerald-100)",
    "#f0fdf4": "var(--palette-emerald-100)",
    "#D1FAE5": "var(--palette-emerald-light)",
    "#d1fae5": "var(--palette-emerald-light)",
    "#F8FAFC": "var(--palette-slate-50)",
    "#f8fafc": "var(--palette-slate-50)",
    "#F1F5F9": "var(--palette-slate-100)",
    "#f1f5f9": "var(--palette-slate-100)",
    "#E2E8F0": "var(--palette-slate-200)",
    "#e2e8f0": "var(--palette-slate-200)",
    "#CBD5E1": "var(--palette-slate-300)",
    "#cbd5e1": "var(--palette-slate-300)",
    "#94A3B8": "var(--palette-slate-400)",
    "#94a3b8": "var(--palette-slate-400)",
    "#64748B": "var(--palette-slate-500)",
    "#64748b": "var(--palette-slate-500)",
    "#475569": "var(--palette-slate-600)",
    "#334155": "var(--palette-slate-700)",
    "#1E293B": "var(--palette-slate-800)",
    "#1e293b": "var(--palette-slate-800)",
    "#3B82F6": "var(--palette-blue-500)",
    "#3b82f6": "var(--palette-blue-500)",
    "#2563EB": "var(--palette-blue-600)",
    "#2563eb": "var(--palette-blue-600)",
    "#38BDF8": "var(--palette-blue-400)",
    "#38bdf8": "var(--palette-blue-400)",
    "#8B5CF6": "var(--palette-purple-500)",
    "#8b5cf6": "var(--palette-purple-500)",
    "#7C3AED": "var(--palette-purple-600)",
    "#7c3aed": "var(--palette-purple-600)",
    "#F59E0B": "var(--palette-amber-500)",
    "#f59e0b": "var(--palette-amber-500)",
    "#D97706": "var(--palette-amber-600)",
    "#d97706": "var(--palette-amber-600)",
    "#EF4444": "var(--palette-red-500)",
    "#ef4444": "var(--palette-red-500)",
    "#DC2626": "var(--palette-red-600)",
    "#dc2626": "var(--palette-red-600)",
    "#F87171": "var(--palette-red-400)",
    "#f87171": "var(--palette-red-400)",
    "#991B1B": "var(--palette-red-800)",
    "#991b1b": "var(--palette-red-800)",
    "#F43F5E": "var(--palette-rose-500)",
    "#f43f5e": "var(--palette-rose-500)",
    "#020605": "var(--palette-page-darker)",
}

TEXT_PROP = re.compile(
    r"(?<![-a-zA-Z])(?:color|-webkit-text-fill-color|caret-color|text-decoration-color|fill|stroke|stop-color)\s*:",
    re.I,
)
BG_PROP = re.compile(r"background(?:-color|-image)?\s*:", re.I)
WHITE_RE = re.compile(r"#(?:fff(?:fff)?|FFF(?:FFF)?)\b")
NAVY_RE = re.compile(r"#0[fF]172[aA]\b")
INK_RE = re.compile(r"#040605\b")
BLACK_RE = re.compile(r"#(?:000(?:000)?|000000)\b")
HEX_RE = re.compile("|".join(sorted((re.escape(k) for k in HEX_MAP), key=len, reverse=True)))

RGBA_MAP = [
    (re.compile(r"rgba\(\s*24\s*,\s*201\s*,\s*139\s*,", re.I), "rgba(var(--palette-emerald-rgb),"),
    (re.compile(r"rgba\(\s*16\s*,\s*185\s*,\s*129\s*,", re.I), "rgba(var(--palette-emerald-500-rgb),"),
    (re.compile(r"rgba\(\s*5\s*,\s*150\s*,\s*105\s*,", re.I), "rgba(var(--palette-emerald-600-rgb),"),
    (re.compile(r"rgba\(\s*255\s*,\s*255\s*,\s*255\s*,", re.I), "rgba(var(--palette-white-rgb),"),
    (re.compile(r"rgba\(\s*0\s*,\s*0\s*,\s*0\s*,", re.I), "rgba(var(--palette-black-rgb),"),
    (re.compile(r"rgba\(\s*15\s*,\s*23\s*,\s*42\s*,", re.I), "rgba(var(--palette-slate-900-rgb),"),
    (re.compile(r"rgba\(\s*4\s*,\s*6\s*,\s*5\s*,", re.I), "rgba(var(--palette-page-dark-rgb),"),
    (re.compile(r"rgb\(\s*24\s*,\s*201\s*,\s*139\s*\)", re.I), "var(--brand-primary)"),
    (re.compile(r"rgb\(\s*255\s*,\s*255\s*,\s*255\s*\)", re.I), "var(--palette-white)"),
    (re.compile(r"rgb\(\s*4\s*,\s*6\s*,\s*5\s*\)", re.I), "var(--palette-page-dark)"),
]


def white_token(line: str) -> str:
    if TEXT_PROP.search(line):
        return "var(--text-on-dark)"
    if BG_PROP.search(line):
        return "var(--bg-surface-light)"
    return "var(--palette-white)"


def navy_token(line: str) -> str:
    if TEXT_PROP.search(line):
        return "var(--text-on-light)"
    return "var(--palette-slate-900)"


def ink_token(line: str) -> str:
    if TEXT_PROP.search(line):
        return "var(--button-primary-text)"
    if BG_PROP.search(line):
        return "var(--bg-page-dark)"
    return "var(--palette-page-dark)"


def transform_line(line: str) -> str:
    if "url(" in line and "data:" in line:
        return line
    out = WHITE_RE.sub(lambda m: white_token(line), line)
    out = NAVY_RE.sub(lambda m: navy_token(line), out)
    out = INK_RE.sub(lambda m: ink_token(line), out)
    out = BLACK_RE.sub("var(--palette-black)", out)
    out = HEX_RE.sub(lambda m: HEX_MAP[m.group(0)], out)
    for pat, repl in RGBA_MAP:
        out = pat.sub(repl, out)
    return out


def transform(content: str) -> str:
    return "".join(transform_line(line) for line in content.splitlines(keepends=True))


def git_files() -> list[str]:
    return [str(p.relative_to(ROOT).as_posix()) for ext in ("*.css", "*.scss", "*.sass") for p in ROOT.joinpath("src").rglob(ext)]


def show_original(path: str) -> str | None:
    try:
        return subprocess.check_output(
            ["git", "show", f"{REF}:{path}"],
            cwd=ROOT,
            text=True,
            stderr=subprocess.DEVNULL,
        )
    except subprocess.CalledProcessError:
        return None


def main() -> None:
    changed = 0
    skipped = 0
    for rel in git_files():
        if Path(rel).name in SKIP_NAMES:
            skipped += 1
            continue
        dest = ROOT / rel
        original = show_original(rel)
        source = original if original is not None else dest.read_text(encoding="utf-8")
        updated = transform(source)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(updated, encoding="utf-8", newline="\n")
        changed += 1
    print(f"retokenized {changed} files, skipped {skipped}")


if __name__ == "__main__":
    main()
