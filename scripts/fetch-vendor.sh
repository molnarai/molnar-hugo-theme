#!/usr/bin/env bash
# Download the third-party libraries at pinned versions into static/lib/ (Go leaves folders named "vendor" out of modules).
# Change a version here, run this, rebuild the example site, then commit the result.
set -euo pipefail
REVEAL=5.2.1; KATEX=0.16.47; MERMAID=11.17.2; SYNCOPATE=6.0.0
root="$(cd "$(dirname "$0")/.." && pwd)"; out="$root/static/lib"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
get() { # package version folder
  mkdir -p "$tmp/$3"
  (cd "$tmp" && npm pack --silent "$1@$2" >"$3.name" && tar -xzf "$(tail -1 "$3.name")" -C "$3" --strip-components 1)
}
get reveal.js "$REVEAL" reveal & get katex "$KATEX" katex & get mermaid "$MERMAID" mermaid & get @fontsource/syncopate "$SYNCOPATE" syncopate &
for j in $(jobs -p); do wait "$j"; done
rm -rf "$out/reveal" "$out/katex" "$out/mermaid" "$out/syncopate"
mkdir -p "$out/reveal/plugin" "$out/katex/fonts" "$out/mermaid" "$out/syncopate"
cp "$tmp"/reveal/dist/{reveal.js,reveal.css,reset.css} "$tmp/reveal/LICENSE" "$out/reveal/"
for p in notes zoom search; do mkdir "$out/reveal/plugin/$p"; cp "$tmp/reveal/plugin/$p/$p.js" "$out/reveal/plugin/$p/"; done
cp "$tmp"/katex/dist/{katex.min.js,katex.min.css} "$tmp/katex/dist/contrib/auto-render.min.js" "$tmp/katex/LICENSE" "$out/katex/"
cp "$tmp"/katex/dist/fonts/*.woff2 "$out/katex/fonts/"
cp "$tmp/mermaid/dist/mermaid.min.js" "$tmp/mermaid/LICENSE" "$out/mermaid/"
cp "$tmp"/syncopate/files/syncopate-latin-{400,700}-normal.woff2 "$tmp/syncopate/LICENSE" "$out/syncopate/"
printf 'reveal.js %s\nkatex %s\nmermaid %s\n@fontsource/syncopate %s\n' "$REVEAL" "$KATEX" "$MERMAID" "$SYNCOPATE" > "$out/VERSIONS.txt"
cat "$out/VERSIONS.txt"
