#!/usr/bin/env python3
"""Automatikusan frissíti a villanyszerelői tapasztalat éveit a weboldal fájljaiban."""

from __future__ import annotations

import argparse
from datetime import datetime
from pathlib import Path
import re
from zoneinfo import ZoneInfo

START_YEAR = 2012
SITE_ORIGIN = "https://www.kolleraggregat.hu"
TIMEZONE = ZoneInfo("Europe/Budapest")

HU_MONTHS = (
    "január",
    "február",
    "március",
    "április",
    "május",
    "június",
    "július",
    "augusztus",
    "szeptember",
    "október",
    "november",
    "december",
)

EXPERIENCE_PATTERN = re.compile(
    r'(?P<stat_prefix><div class="stat-num">)(?P<stat_num>\d+)(?P<stat_suffix> év</div>)'
    r"|(?P<exp_prefix>\b)(?P<exp_num>\d+)(?P<exp_suffix>\s+év\s+(?:szakmai\s+|villanyszerelői\s+)?tapasztalat(?:tal)?)"
    r"|(?P<work_prefix>\b)(?P<work_num>\d+)(?P<work_suffix>\s+éve\s+dolgozom)"
)

DATE_MODIFIED_PATTERN = re.compile(r'("dateModified"\s*:\s*")\d{4}-\d{2}-\d{2}(")')
FOOTER_TIME_PATTERN = re.compile(
    r'(Utolsó frissítés:\s*<time datetime=")\d{4}-\d{2}-\d{2}(">)[^<]+(</time>)'
)


def format_hu_date(dt: datetime) -> str:
    """Magyar formátumú dátum (pl. 2027. január 1.)."""
    return f"{dt.year}. {HU_MONTHS[dt.month - 1]} {dt.day}."


def replace_experience_years(text: str, target_years: int) -> tuple[str, int]:
    """Lecseréli a tapasztalati éveket a szövegben, visszaadva az új szöveget és a cserék számát."""
    changes = 0
    target_str = str(target_years)

    def _repl(match: re.Match[str]) -> str:
        nonlocal changes
        if match.group("stat_num") is not None:
            current = match.group("stat_num")
            if current != target_str:
                changes += 1
            return f"{match.group('stat_prefix')}{target_str}{match.group('stat_suffix')}"
        if match.group("exp_num") is not None:
            current = match.group("exp_num")
            if current != target_str:
                changes += 1
            return f"{match.group('exp_prefix')}{target_str}{match.group('exp_suffix')}"
        current = match.group("work_num")
        if current != target_str:
            changes += 1
        return f"{match.group('work_prefix')}{target_str}{match.group('work_suffix')}"

    updated = EXPERIENCE_PATTERN.sub(_repl, text)
    return updated, changes


def update_html_timestamps(text: str, iso_date: str, hu_date: str) -> str:
    """Frissíti a JSON-LD dateModified és a lábléc Utolsó frissítés dátumát."""
    text = DATE_MODIFIED_PATTERN.sub(rf"\g<1>{iso_date}\g<2>", text)
    text = FOOTER_TIME_PATTERN.sub(rf"\g<1>{iso_date}\g<2>{hu_date}\g<3>", text)
    return text


def html_path_to_sitemap_loc(path: Path) -> str | None:
    """Visszaadja a HTML fájlhoz tartozó kanonikus sitemap URL-t."""
    if path.name == "404.html":
        return None
    if path.name == "index.html":
        return f"{SITE_ORIGIN}/"
    return f"{SITE_ORIGIN}/{path.stem}"


def update_sitemap_lastmod(sitemap_path: Path, changed_locs: set[str], iso_date: str, dry_run: bool) -> bool:
    """Frissíti a <lastmod> értékét a módosult oldalaknál a sitemap.xml-ben."""
    if not changed_locs or not sitemap_path.exists():
        return False

    original = sitemap_path.read_text(encoding="utf-8")
    updated = original

    for loc in sorted(changed_locs):
        url_pattern = re.compile(
            rf"(<loc>{re.escape(loc)}</loc>\s*<lastmod>)\d{{4}}-\d{{2}}-\d{{2}}(</lastmod>)"
        )
        updated = url_pattern.sub(rf"\g<1>{iso_date}\g<2>", updated)

    if updated == original:
        return False

    if not dry_run:
        sitemap_path.write_text(updated, encoding="utf-8")
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Tapasztalati évek frissítése")
    parser.add_argument("--year", type=int, default=None, help="Célév (alapértelmezett: aktuális év Budapest időzónában)")
    parser.add_argument("--start-year", type=int, default=START_YEAR, help="Kezdőév (alapértelmezett: 2012)")
    parser.add_argument("--dry-run", action="store_true", help="Csak szimuláció, fájlírás nélkül")
    args = parser.parse_args()

    now = datetime.now(TIMEZONE)
    if args.year is not None:
        now = now.replace(year=args.year, month=1, day=1)

    target_years = now.year - args.start_year
    if target_years <= 0:
        raise ValueError(f"Érvénytelen tapasztalati év: {target_years} (célév: {now.year}, kezdőév: {args.start_year})")

    iso_date = now.strftime("%Y-%m-%d")
    hu_date = format_hu_date(now)

    repo_root = Path(__file__).resolve().parents[2]
    target_files = sorted(repo_root.glob("*.html")) + [
        repo_root / "llms.txt",
        repo_root / "llms-full.txt",
    ]

    total_replacements = 0
    changed_files: list[Path] = []
    changed_locs: set[str] = set()

    for file_path in target_files:
        if not file_path.exists():
            continue
        original = file_path.read_text(encoding="utf-8")
        updated, replacements = replace_experience_years(original, target_years)
        if replacements == 0:
            continue

        if file_path.suffix == ".html":
            updated = update_html_timestamps(updated, iso_date, hu_date)
            loc = html_path_to_sitemap_loc(file_path)
            if loc:
                changed_locs.add(loc)

        if updated != original:
            total_replacements += replacements
            changed_files.append(file_path)
            if not args.dry_run:
                file_path.write_text(updated, encoding="utf-8")

    sitemap_changed = update_sitemap_lastmod(
        repo_root / "sitemap.xml",
        changed_locs,
        iso_date,
        args.dry_run,
    )
    if sitemap_changed:
        changed_files.append(repo_root / "sitemap.xml")

    mode = "DRY-RUN" if args.dry_run else "FRISSÍTVE"
    print(f"[{mode}] Célév: {now.year} -> {target_years} év tapasztalat")
    print(f"Módosított előfordulások: {total_replacements}, érintett fájlok: {len(changed_files)}")
    for path in changed_files:
        print(f" - {path.relative_to(repo_root)}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
