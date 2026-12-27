# Decisions

Differences from the design document (v0.3, 2026-12-27) and choices it leaves open.

1. **One shared theme as a Hugo module, plus a thin template repo.** Six copies of the former theme had drifted apart in 20 of 62 files.
2. **Hugo renders the slides, not reveal's Markdown plugin** (differs from 11.4). Shorthands, highlighting and diagrams then work the same on pages and slides. Still a custom reveal.js shell, no reveal-hugo.
3. **Default organization per site or deck** (differs from 11.1). `?org=` still overrides it.
4. **One file per organization, `data/orgs/<id>.yaml`** (11.2 has one `orgs.yaml`), so that a site can add its own without copying the list.
5. **`format: post | article`** for writing; `type` and `kind` have a meaning of their own in Hugo.
6. **Slide headings use a normal-width font**; Syncopate only on title and divider slides. It is so wide that decks written for GSU overflowed.
7. **Overfull slides shrink a little** (to 75% at most), because fonts differ between brands.
8. **GSU colours follow the Robinson Brand Guidelines v2.1**: GSU Blue is #0039A6. The former slides used #003478.
9. **No third-party requests**: libraries and fonts are part of the theme. Exceptions a site can switch on: `chat = true` (chat.molnar.ai) and Google Analytics, if the site sets an ID.
10. **The module path has no `/v2`**, so releases stay v1.x.
