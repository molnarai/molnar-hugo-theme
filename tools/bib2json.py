#!/usr/bin/env python3
"""BibTeX -> data/publications.json for the theme's publication lists. Standard library only.

    bib2json.py assets/publications.bib > data/publications.json
"""
import json
import re
import sys
import unicodedata

ACCENTS = {"'": "\u0301", "`": "\u0300", "^": "\u0302", '"': "\u0308", "~": "\u0303", "c": "\u0327", "v": "\u030c", "=": "\u0304", ".": "\u0307", "H": "\u030b"}


def clean(s):
    s = re.sub(r"\\([\"'`^~=.])\s*\{?\\?([A-Za-z])\}?", lambda m: m[2] + ACCENTS[m[1]], s)
    s = re.sub(r"\\([cvH])\s*\{([A-Za-z])\}", lambda m: m[2] + ACCENTS[m[1]], s)
    s = s.replace(r"\ss", "ß").replace(r"\&", "&").replace(r"\%", "%").replace("{", "").replace("}", "")
    return unicodedata.normalize("NFC", re.sub(r"\s+", " ", s)).strip()


def entries(text):
    for m in re.finditer(r"^\s*@(\w+)\s*\{\s*([^,\s]+)\s*,", text, re.M):
        kind, key, i = m[1].lower(), m[2], m.end()
        if kind in ("comment", "string", "preamble"):
            continue
        fields = {}
        while f := re.compile(r"[\s,]*([\w-]+)\s*=\s*").match(text, i):
            i = f.end()
            if text[i] == "{":
                start, depth = i, 0
                while True:
                    depth += {"{": 1, "}": -1}.get(text[i], 0)
                    i += 1
                    if depth == 0:
                        break
                value = text[start + 1:i - 1]
            elif text[i] == '"':
                end = text.index('"', i + 1)
                value, i = text[i + 1:end], end + 1
            else:
                bare = re.compile(r"[^,}\s]+").match(text, i)
                value, i = bare[0], bare.end()
            if clean(value):
                fields[f[1].lower()] = clean(value)
        yield kind, key, fields


def people(s):
    out = []
    for name in re.split(r"\s+and\s+", s):
        last, _, first = name.partition(",")
        if not first:                       # "Peter Molnar"
            first, _, last = name.rpartition(" ")
        if last.strip().lower() == "others":
            out.append({"name": "et al."})
            continue
        initials = " ".join(p[0].upper() + "." for p in re.split(r"[\s.]+", first) if p)
        out.append({"name": f"{last.strip()}, {initials}" if initials else last.strip()})
    return out


def main():
    records = []
    for kind, key, f in entries(open(sys.argv[1], encoding="utf-8").read()):
        r = {"type": kind, "id": key, "title": f.get("title", ""), "year": f.get("year", "")}
        for k in ("author", "editor"):
            if k in f:
                r[k] = people(f[k])
        if "journal" in f:
            r["journal"] = {"name": f["journal"], **{k: f[k] for k in ("volume", "number", "pages") if k in f}}
        if "publisher" in f:
            r["publisher"] = {"name": f["publisher"]}
        for k in ("booktitle", "organization", "school", "institution", "volume", "number", "pages", "chapter", "doi", "url", "pdf", "code"):
            if k in f and not ("journal" in f and k in ("volume", "number", "pages")):
                r[k] = f[k]
        if not r["title"] or not r["year"]:
            sys.exit(f"{key}: title and year are required")
        records.append(r)
    json.dump({"records": records}, sys.stdout, ensure_ascii=False, indent=1)
    print()


if __name__ == "__main__":
    main()
