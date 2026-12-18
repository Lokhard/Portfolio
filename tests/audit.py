"""Offline structural check of all included HTML, assets and local links."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
from collections import Counter
import sys

ROOT = Path(__file__).resolve().parents[1]
PAGES = sorted(ROOT.rglob("*.html"))
ERRORS = []
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.links = []
        self.tags = Counter()
        self.has_lang = False
        self.has_description = False
        self.images = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tags[tag] += 1
        if tag == "html": self.has_lang = bool(a.get("lang"))
        if tag == "meta" and a.get("name") == "description":
            self.has_description = bool(a.get("content"))
        if a.get("id"): self.ids.append(a["id"])
        if tag in ("a", "link", "script", "img", "source"):
            key = "href" if tag in ("a", "link") else "src"
            if a.get(key): self.links.append((tag, a[key]))
        if tag == "img":
            self.images.append(a)
    handle_startendtag = handle_starttag

docs = {}
for path in PAGES:
    parser = Page()
    parser.feed(path.read_text(encoding="utf-8"))
    docs[path] = parser
    for test, ok in (("one title",parser.tags["title"]==1),("one H1",parser.tags["h1"]==1),
                     ("lang",parser.has_lang),("description",parser.has_description),
                     ("unique IDs",len(parser.ids)==len(set(parser.ids))),
                     ("image alt attributes",all("alt" in i for i in parser.images))):
        if not ok: ERRORS.append(f"{path.relative_to(ROOT)}: {test}")

links=0
for path, parser in docs.items():
    for tag, raw in parser.links:
        url=urlsplit(raw)
        if url.scheme or url.netloc:
            if tag in ("script","img","link"): ERRORS.append(f"External asset {path}: {raw}")
            continue
        target=(path.parent/unquote(url.path)).resolve() if url.path else path
        if target.is_dir(): target=target/"index.html"
        links+=1
        if not target.is_relative_to(ROOT) or not target.is_file():
            ERRORS.append(f"Broken local reference {path.relative_to(ROOT)}: {raw}")
            continue
        if url.fragment and target in docs and url.fragment not in docs[target].ids:
            ERRORS.append(f"Unknown fragment {path.relative_to(ROOT)}: {raw}")

for path in PAGES: print("AUDIT",path.relative_to(ROOT))
print(f"{len(PAGES)} HTML documents, {links} local references")
for error in ERRORS: print("FAIL",error)
sys.exit(bool(ERRORS))
