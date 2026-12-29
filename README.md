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

## Icons in the menu

A menu entry can show a logo in place of its name; the name stays as the tooltip and for screen readers. `icon` is a file
name in `assets/imgs/brands` (github, linkedin, medium, ...):

```toml
[[menu.main]]
  name = "GitHub"
  url = "https://github.com/OWNER/REPO"
  weight = 9
  [menu.main.params]
    icon = "github"
```

The menu folds into a button in windows up to 60rem wide; a menu of six entries (except on the hub) already up to 63.5rem, seven or more up to 69rem.

## Releasing

Run the tests, commit, then tag: `git tag v1.1.0 && git push --tags`. Use a new minor version for features. The
deploy steps in `.github/workflows/site.yml` are called as `@v1`: move that tag along (`git tag -f v1 && git push -f origin v1`).
A new major version (v2) would need `/v2` in the module path, so avoid breaking changes.

## Backdrop and pictures

Off unless a site asks for them under `[params]`: `backdrop = "rainbow"` puts muted concentric bands behind the page, and
`pictures = true` gives the hub's topics, projects and tutorials a picture. The file is found by the entry's `id`:
`assets/imgs/tiles/<id>.png` (or .jpg, .webp). Any size works, it is cropped and shrunk in the build: topics square, projects and
tutorials 3:2. Entries without a file show a placeholder.

The hub uses one typeface in four sizes (`--fs-title`, `--fs-section`, 1rem, `--fs-small`); Syncopate is for the wordmark and
the titles of top-level pages. Links to GitHub, LinkedIn,
ResearchGate, Medium, AWS and the RSS feed get their logo by address (`partials/brand-icon.html`). Its
home page fills the window with three zones from the front matter of `_index.md`: `hero` (title, text), `work` (the topics: id, title,
text, and for the opened tile `detail` and `links` with kind, name, url) and `steps` (title with Markdown links, text).
The topics' pictures stay between 4:3 and 3:4: four in a row in a wide window, 2 x 2 in a taller or narrower one, a list with small
square pictures on phones.

The hub's bar keeps one size on every page, with the menu as tabs beside the wordmark; its footer is a bar that stays at the bottom of
the window. (`large_title` of v1.4.0 is gone; the setting is ignored.)

## The assistant (chat.molnar.ai)

`chat = true` under `[params]` adds the button of the assistant to every page; `chat = false` in the front matter of a page, or in the
`cascade` of a section, keeps it away and its text out of the search. `"json"` in `home` under `[outputs]` publishes `index.json`, the text
that the assistant searches. For a course that is every page and slide deck, with class dates, due dates and the schedule of
`data/schedule.json`; speaker notes and comments are left out. Decks themselves have no button.

## Organizations

An organization sets the brand of slides and which organization-only content is visible. Web pages always look like
molnar.ai. Choice, in this order: `?org=gsu` in the address (remembered for the browser tab), `org` in the page's front
matter, `params.org` of the site. `?org=none` forgets the choice.

To add one: `data/orgs/<id>.yaml` (name, `logo` lower left, `logo_right` lower right), `assets/css/orgs/<id>.css`
(colours and fonts only, see `gsu.css`), if wanted `assets/css/orgs/<id>-dark.css` (see `molnar-dark.css`), and the logos
in `static/orgs/<id>/`. This is presentation, not access control: hidden content is still in the page source.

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

Styles come in three layers: `assets/css/slides.css` (layout, in neutral greys), `slide-shorthands.css` (classes for cards,
columns, processes, tables, terminal, drawings and text sizes, shown in `exampleSite/content/slides/shorthands.md`) and
`orgs/<id>.css` (the brand). Use them, or tokens such as `var(--km-highlight)`, instead of fixed colours:
a fixed colour stays the same in every brand. PDF: open `…/?print-pdf&org=gsu` and print.

Options, under `slides:` in the front matter of a deck or `params.slides` for a site (the deck's value replaces the site's):

| Option | Result |
|---|---|
| `width`, `height`, `margin`, `center`, `transition`, `slide_number` | as in reveal.js |
| `body_size: "20px"` | one fixed size for paragraphs and lists |
| `heading_size: "56px"` | size of the title on slides with a text size class such as `fs55` (52px) |
| `theme: dark` | starts in the brand's dark variant, if it has one |
| `class: "wide-code"` | variants for the whole deck: `wide-code`, `large-cards`, `side-by-side`, `code-nodes`, `kicker-h3`, `large-tables`, `fixed-tables`, `open-tables`, `airy-cards`, `wide-text` |
| `css: css/my.css` | your own styles, loaded last; a path or a list, in `assets/` or `static/` |

`custom_theme` under `[reveal_hugo]`, from the former class sites, is ignored: the brand comes from `org`.

## Scripts

| Script | Purpose |
|---|---|
| `scripts/fetch-vendor.sh` | download reveal.js, KaTeX, Mermaid and the Syncopate font at pinned versions |
| `scripts/try-site.sh <site> <output> course gsu` | build an existing site with this theme in a separate folder, without changing the site |
| `tools/bib2json.py` | BibTeX to `data/publications.json` |
| `tools/check-links.py` | find broken internal links in a built site |

## Modules site

`kind = "modules"` is for modules.molnar.ai: every folder in `content/` is a module, `_index.md` its page and front matter, other
Markdown files its lessons, `exercises/` its exercises. Pictures (Markdown or `figure`) and links to `assets/…` are taken from the
module's folder, also in lessons; pictures are shrunk to WebP. The home page groups the modules by their first topic, in the order of
`data/tags.yaml`. `home = ["html", "catalog"]` under `[outputs]` publishes `catalog.json`. With `chat = true`
and `"json"` in the same list, the pages get the assistant of chat.molnar.ai, and `index.json` gives it the text of all modules to search.

A course links to a module with a page that has no text, only front matter: `title`, `description`, `weight` and
`module: docker-desktop` (or `module: unix-command-line/01-overview` for a lesson). Lists link straight to the module, and the
page's own address forwards there, so a former post keeps its address.

## Learn page: catalogs of modules and tutorials

Every modules site and tutorial describes itself in `/catalog.json` (`"catalog"` in `home` under `[outputs]`), with the address of
a tile picture. The hub lists the sites, and its Learn page collects titles, summaries and pictures while it is built:

```toml
[params]
  catalogs = ["https://git-tutorial.molnar.ai/", "https://modules.molnar.ai/"]
```

Tutorials (with a ribbon) and modules share one list. A drawer at the left sorts it (newest first or by title) and filters by three types of
tags: languages, concepts and classes. Tags of one type widen the choice, types narrow it: Python or SQL, and MSA8700. The choice is
kept in the address, so a course can link to `/learn/?tag=MSA8700`. Nothing is loaded from other sites in the browser. If a site cannot be reached,
the build stops and the page online stays as it is (the local preview warns and leaves the site out). To pick up changes, the hub has
to be rebuilt, for example every night (`schedule` in its workflow). Without `catalogs` the page uses `data/modules.yaml`.

| Site | Describes itself in | Tile picture (png, jpg or webp, 3:2) |
|---|---|---|
| Tutorial | `[params.catalog]` in `hugo.toml`: `id`, `summary`, `updated`, `languages`, `concepts`, `used_in` (classes) | `assets/imgs/tiles/<id>.png` |
| Modules | front matter of each module; `data/tags.yaml` gives a topic's type: `language`, `group` (no tag) or none for a concept; `used_in` gives the classes | `cover_image: assets/cover.png` in the module; without one, the picture of its first topic, `assets/imgs/tiles/<topic>.png` |

## Class schedule on the home page

`data/schedule.json` holds `records` with `Session`, `Topic`, `InClass`, `Assignment` or `Milestone`, and either `Date` or one
field per weekday (`Monday`, `Wednesday`) for classes with sections on different days. With milestone pages in `content/project`
and `data/milestones_schedule.json` the home page also shows the project (`summary` of `content/project/_index.md`) and its milestones.
