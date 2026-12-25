# bounded.tools

The website for **Bounded Systems** — the "read this first" entry path. Plain
static HTML/CSS, no runtime, built on the [`@bounded-systems/brand`][brand]
design system.

> Design fidelity reference lives in the design project as `bounded.tools.dc.html`.
> This repo is the productionized, deployable version.

## How it consumes the brand

The brand comes from [`bounded-systems/brand`][brand], pinned in two places: the npm
package `@bounded-systems/brand` for local work, and a flake input that the Nix build
copies into `brand/`. There is no `brand/` folder in this repository.
The page pulls everything visual from it — never hard-codes a brand value:

```html
<link rel="stylesheet" href="brand/css/fonts.css">     <!-- Space Grotesk + IBM Plex Mono -->
<link rel="stylesheet" href="brand/tokens/tokens.css"> <!-- --bnd-* vars + .bnd-text-* styles -->
<link rel="stylesheet" href="brand/css/base.css">      <!-- resets on the tokens -->
```

```css
/* styles.css — site layout references brand tokens, never raw hexes */
.hero { background: var(--bnd-color-forest); }
.eyebrow { /* paired with the brand .bnd-text-label slug style */ }
```

The mark is consumed as an asset: `brand/mark/mark-white.svg`. The link-card image
is the brand's wide lockup: `brand/lockup/lockup-forest-1200.png`. Site-only shades
(the dark "honesty" section) live in `styles.css` under `--site-*`, kept separate
from brand tokens on purpose.

## Setup

```bash
git clone https://github.com/bounded-systems/site.git
cd site
npm install
```

## Build & preview

```bash
npm run dev      # serve at http://localhost:8080 (opens index.html directly)
npm run build    # assemble dist/ (page + referenced brand assets) → deploy this
npm run check    # check the generated files, claims and copy
```

`prebuild` runs `check` automatically. The check that the brand's `tokens.css`
matches `tokens.json` runs only in the Nix build.

## The capability-seam grid is generated

The "capability seams" grid on the homepage is **not hand-written HTML**. It is
generated from [`data/seams.json`][seed] (the single source of truth, seeded
from the original copy) into the region marked
`<!-- seams:start … --> … <!-- seams:end -->` in `index.html`:

```bash
node scripts/gen-seams.mjs            # regenerate the grid in index.html
node scripts/gen-seams.mjs --check    # CI gate: fail if the grid is stale/hand-edited
node scripts/gen-seams.mjs --from-prx # refresh taglines from prx, then regenerate (network)
node scripts/gen-seams.mjs --reconcile  # cross-check the seam SET against prx (needs network)
node scripts/gen-seams.mjs --emit-seed  # emit seed/ payload to promote taglines upstream into prx
```

`.github/workflows/sync-seams.yml` runs `--check` on every PR (drift gate) and,
daily, runs `--from-prx` (refresh taglines) + `--reconcile` (set check against
`prx` — `packages/*` whose `package.json` `keywords` include `seam`), opening a
PR if anything changed. This is the same drift-as-CI-failure rule, and the same
[`bounded-systems`-flavored `synoptic-github`][synoptic] generate-and-commit
pattern, applied to the page's own content.

### The upstream cutover

`data/seams.json` is the source of truth **today**, seeded from the original
copy. The long-term home is each prx package's `package.json`. The cutover needs
no code change here — it's data-driven:

1. Add `"bounded": { "tagline": "…" }` to each seam package's `package.json` in
   `prx` (use `--emit-seed` for the exact payload).
2. The next `--from-prx` run (daily, or on demand) reads `bounded.tagline`,
   writes it into the local seed, and regenerates — automatically, per package,
   falling back to the current copy for any not yet seeded.

So `prx` becomes the single source of truth incrementally, and the local seed
degrades to a cache. The offline `--check` gate stays valid throughout because
the grid always renders from the committed seed.

## Updating the brand

Bump both pins together. First change the brand `ref` in `flake.nix`, then:

```bash
nix flake update brand
npm install @bounded-systems/brand@<version>
```

`brand-checks.yml` fails if the two pins differ.

## Deploy

Hosted on **Cloudflare Workers** as a static-assets site (GitHub Pages is
disabled at the org level). `wrangler.jsonc` serves the built `dist/` folder.

The build is a **Nix derivation** — `nodejs` and the `brand` source are pinned by
`flake.lock`, so the deployed bytes are reproducible on any machine:

```bash
nix build .#site        # → ./result (the complete dist/), hermetic
nix develop             # shell with the pinned nodejs + wrangler
```

**CI deploys from GitHub Actions, not Cloudflare's builder**
(`.github/workflows/deploy.yml`): on every push/PR it runs `nix build .#site`
(which runs the brand token-drift check first); on push to `main` it then
`wrangler deploy`s the result. Requires repo secret **`CLOUDFLARE_API_TOKEN`**
(an "Edit Cloudflare Workers" token); the account id lives in `wrangler.jsonc`.

> Cloudflare's own Workers Builds is **not** used — leave it disconnected so it
> doesn't double-deploy. Add the custom domain `bounded.tools` once to the Worker
> (Settings → Domains & Routes); DNS is already in Cloudflare.

Non-Nix paths still work for local dev (`npm run dev`, `npm run build`,
`npm run deploy`); the npm package provides the brand files for those.

## Before publishing

- [x] Wide OG/link-card image — `brand/lockup/lockup-forest-1200.png` (1.91:1)
- [ ] Point `hello@bounded.tools` at a real inbox
- [ ] Confirm the colophon copy / links read the way you want

[brand]: https://github.com/bounded-systems/brand
[seed]: data/seams.json
[synoptic]: https://github.com/bdelanghe/synoptic-github
