#!/usr/bin/env python3
"""Fail on internal links, images and #anchors that lead nowhere: check-links.py <public folder> [base path]"""
import os
import sys
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlparse

root = os.path.abspath(sys.argv[1])
base = sys.argv[2].strip("/") if len(sys.argv) > 2 else ""


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.links = set(), []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.ids.update(v for k, v in a.items() if k in ("id", "name") and v)
        self.links += [a[k] for k in ("href", "src", "data-background-image") if a.get(k) and a.get("rel") != "canonical"]


pages = {}
for folder, _, files in os.walk(root):
    for f in files:
        if f.endswith(".html"):
            p = Page()
            p.feed(open(os.path.join(folder, f), encoding="utf-8").read())
            pages[os.path.join(folder, f)] = p
bad = 0
for path, page in sorted(pages.items()):
    here = "/" + os.path.relpath(path, root).removesuffix("index.html")
    for link in dict.fromkeys(page.links):
        if urlparse(link).scheme or link.startswith("//"):
            continue
        u = urlparse(urljoin("http://x" + here, link))
        target = unquote(u.path).lstrip("/")
        if base and (target + "/").startswith(base + "/"):
            target = target[len(base):].lstrip("/")
        full = os.path.join(root, target)
        if os.path.isdir(full):
            full = os.path.join(full, "index.html")
        if not os.path.exists(full):
            print(f"{here}: {link} not found")
            bad += 1
        elif u.fragment and full in pages and unquote(u.fragment) not in pages[full].ids and "deck-options" not in pages[full].ids:
            print(f"{here}: {link} has no such anchor")
            bad += 1
print(f"{len(pages)} pages, {bad} broken links")
sys.exit(bool(bad))
