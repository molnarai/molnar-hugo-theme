# molnar-hugo-theme

The shared Hugo theme of molnar.ai: the hub, courses, tutorials and modules. It holds everything the sites have in
common (layouts, styles, shorthands, slides, brands, deploy steps). A site holds content and settings only.

- New site: start from [molnar-site-template](https://github.com/molnarai/molnar-site-template).
- All features in use: `hugo server --source exampleSite`.
- Tests: `node test/smoke.mjs` (Node 22+, Chrome). They cover brands, organization-only content, print, math and diagrams.

## How a site uses it

```toml
_merge = "deep"          # at the top of hugo.toml: take the theme's defaults

[module]
  [[module.imports]]
    path = "github.com/molnarai/molnar-hugo-theme"

[params]
  kind = "course"        # hub | course | tutorial | modules
  org = "gsu"            # default organization
```

With `notebooks_url = "https://github.com/OWNER/REPO/blob/main/notebooks"` under `[params]`, notebook names in code
style (`intro.ipynb`) become links to the notebook. Do not set `relativeURLs = true`: the page-not-found page would
look for its styles below the wrong address.

`go.mod` in the site pins the version. `./site update` takes the newest release, `./site update v1.2.0` a specific one.
A course can keep its version for a whole term. With this folder next to the site's folder, `./site serve` uses it
directly, so a change here is visible at once.

## Releasing

Run the tests, commit, then tag: `git tag v1.1.0 && git push --tags`. Use a new minor version for features. The
deploy steps in `.github/workflows/site.yml` are called as `@v1`: move that tag along (`git tag -f v1 && git push -f origin v1`).
A new major version (v2) would need `/v2` in the module path, so avoid breaking changes.

## Organizations

An organization sets the brand of slides and which organization-only content is visible. Web pages always look like
molnar.ai. Choice, in this order: `?org=gsu` in the address (remembered for the browser tab), `org` in the page's front
matter, `params.org` of the site. `?org=none` forgets the choice.

To add one: `data/orgs/<id>.yaml` (name, footer, logo), `assets/css/orgs/<id>.css` (tokens only, see `gsu.css`), and
the logo in `static/orgs/<id>/`. This is presentation, not access control: hidden content is still in the page source.

## Shorthands (pages and slides)

| Shorthand | Result |
|---|---|
| `{{< org "gsu" >}}…{{< /org >}}`, `{{< not-org "gsu" >}}…{{< /not-org >}}`, `{{< org-inline "gsu" >}}…{{< /org-inline >}}` | content for one organization, or for all others |
| `{{< figure src="" alt="" caption="" width="" >}}` | picture |
| `{{< podcast src="" title="" >}}`, `{{< video src="" title="" poster="" >}}` | player; a transcript is added if a `.md` file of the same name exists at the same address |
| ` ```mermaid ` | diagram |
| `<a class="button primary" href="…">…</a>` | link as a button |
| `$…$`, `$$…$$` | math, with `math = true` in the page or site |
| `{{< publication "helbing1995social" >}}` | reference from `data/publications.json` |
| `{{< remote-markdown url="" >}}` | Markdown from another address |
| `{{< todo >}}…{{< /todo >}}` | reminder, visible in the local preview only |

## Slides

A deck is one Markdown file with `type: slides` (or the older `outputs = ["Reveal"]`). `---` or `***` starts a slide.

| Shorthand | Result |
|---|---|
| `{{< slide class="section" >}}` | attributes of the slide it stands in: `class`, `id`, `background-color`, `background-image`, `transition`, `state`, … |
| `{{< slide content-image="/imgs/x.png" >}}` | one picture, shown whole |
| `{{< slide org="gsu" >}}`, `{{< slide not-org="gsu" >}}` | slide for one organization, or for all others |
| `{{% note %}}…{{% /note %}}` | speaker notes (press S) |
| `{{% section %}}…{{% /section %}}` | vertical stack |
| `{{< frag c="text" >}}`, `{{% fragment %}}…{{% /fragment %}}` | appears on the next click |

Classes for cards, columns, flows, tables and text sizes: `assets/css/slide-shorthands.css`, shown in
`exampleSite/content/slides/shorthands.md`. Use them, or tokens such as `var(--km-highlight)`, instead of fixed colours:
a fixed colour stays the same in every brand. PDF: open `…/?print-pdf&org=gsu` and print.

Front matter `slides: {width: , height: , transition: , body_size: }` sets options for a deck; `params.slides` for a site.

## Scripts

| Script | Purpose |
|---|---|
| `scripts/fetch-vendor.sh` | download reveal.js, KaTeX, Mermaid and the Syncopate font at pinned versions |
| `scripts/try-site.sh <site> <output> course gsu` | build an existing site with this theme in a separate folder, without changing the site |
| `tools/bib2json.py` | BibTeX to `data/publications.json` |
| `tools/check-links.py` | find broken internal links in a built site |
