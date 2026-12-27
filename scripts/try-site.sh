#!/usr/bin/env bash
# Build an existing site with this theme in a separate folder, without changing the site:
#   scripts/try-site.sh <folder with hugo.toml> <output folder> [course|tutorial|hub|modules] [org]
set -euo pipefail
theme="$(cd "$(dirname "$0")/.." && pwd)"; site="$(cd "$1" && pwd)"; mkdir -p "$2"; out="$(cd "$2" && pwd)"
kind="${3:-course}"; org="${4:-molnar}"
cat > "$out/go.mod" <<'M'
module example.org/try

go 1.21
M
# the site's own settings without `theme`, its merge rule and its raw mounts
python3 - "$site" "$out" "$kind" "$org" "$theme" <<'P'
import json, os, sys, tomllib
site, out, kind, org, theme = sys.argv[1:]
c = tomllib.load(open(f"{site}/hugo.toml", "rb"))
c.pop("theme", None)
old = c.pop("module", {}).get("mounts", [])
# Hugo ignores case: [Params] and [params] are the same table
p = {}
for k in [k for k in c if k.lower() == "params"]: p.update(c.pop(k))
c["params"] = p; p.pop("reveal_hugo", None)
p.update(kind=kind, org=org); p.setdefault("math", True)
c.pop("markup", None); c.pop("outputFormats", None); c["_merge"] = "deep"
mounts = [dict(source=os.path.normpath(os.path.join(site, m["source"])), target=m["target"]) for m in old if m["target"] != "layouts"]
have = {m["target"] for m in mounts}
mounts += [dict(source=f"{site}/{d}", target=d) for d in ("content", "static", "data", "assets") if d not in have and os.path.isdir(f"{site}/{d}")]
for extra in ("switch.html", "site-script.html"):
    f = f"{site}/layouts/partials/{extra}"
    if os.path.exists(f): mounts.append(dict(source=f, target=f"layouts/partials/{extra}"))
c["module"] = {"replacements": f"github.com/molnarai/molnar-hugo-theme -> {theme}", "imports": [{"path": "github.com/molnarai/molnar-hugo-theme"}], "mounts": mounts}
json.dump(c, open(f"{out}/hugo.json", "w"), indent=1, default=str)
P
HUGO_CACHEDIR="${HUGO_CACHEDIR:-$out/cache}" hugo --source "$out" --destination "$out/public" --cleanDestinationDir --baseURL /
