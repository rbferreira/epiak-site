#!/usr/bin/env python3
"""Builds the landing page in its three languages from src/template.html and src/i18n/*.json.

    python3 build.py

English is the default at /, Brazilian Portuguese at /pt/ and Spanish at /es/. Every {{key}} of
the template must have a value: a missing one stops the build. Values are escaped for HTML, so a
translation never carries markup.
"""
import hashlib
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SITE = "https://epiak-project.rafalab.dev"
LANGS = [
    # code, html lang, folder, base, screenshots, og locale
    ("en", "en", "", "", "en", "en_US"),
    ("pt", "pt-BR", "pt", "../", "pt", "pt_BR"),
    ("es", "es", "es", "../", "en", "es_ES"),
]
KEY = re.compile(r"\{\{([a-z0-9_.]+)\}\}")


def rev() -> str:
    h = hashlib.sha256()
    for name in ("assets/site.css", "assets/site.js"):
        h.update((ROOT / name).read_bytes())
    return h.hexdigest()[:10]


def main() -> int:
    template = (ROOT / "src/template.html").read_text(encoding="utf-8")
    keys = set(KEY.findall(template))
    version = rev()
    for code, lang, folder, base, shot, locale in LANGS:
        words = json.loads((ROOT / f"src/i18n/{code}.json").read_text(encoding="utf-8"))
        path = f"/{folder}/" if folder else "/"
        values = {k: html.escape(v, quote=True) for k, v in words.items() if k != "hero.words"}
        # The changing word of the headline: one span per word, the first one shown.
        rot = []
        for i, w in enumerate(words["hero.words"].split("|")):
            cls = ' class="on"' if i == 0 else ""
            rot.append(f"<span{cls}>{html.escape(w)}</span>")
        values["hero.rot"] = "".join(rot)
        values.update({
            "lang": lang, "code": code, "base": base, "home": base or "./", "shot": shot,
            "site": SITE, "url": SITE + path, "og_locale": locale, "rev": version,
        })
        for c in ("en", "pt", "es"):
            values[f"cur.{c}"] = 'aria-current="page"' if c == code else ""
        missing = sorted(keys - values.keys())
        if missing:
            print(f"{code}: missing {', '.join(missing)}", file=sys.stderr)
            return 1
        unused = sorted(set(words) - keys - {"hero.words"})
        if unused:
            print(f"{code}: unused {', '.join(unused)}", file=sys.stderr)
            return 1
        out = KEY.sub(lambda m: values[m.group(1)], template)
        target = ROOT / folder / "index.html" if folder else ROOT / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(out, encoding="utf-8", newline="\n")
        print(f"{code}: {target.relative_to(ROOT)} ({len(out) // 1024} KB)")
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for _, _, folder, *_ in LANGS:
        sitemap.append(f"  <url><loc>{SITE}/{folder + '/' if folder else ''}</loc></url>")
    sitemap.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sitemap) + "\n", encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
