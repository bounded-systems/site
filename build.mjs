#!/usr/bin/env node
// Assemble the static site into dist/.
// Copies the page + the consumed brand assets, so dist/ is self-contained and
// deployable to any static host (GitHub Pages, Cloudflare Pages, Netlify).
import { rm, mkdir, cp, access, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { nav, renderSite, renderToc } from "./scripts/nav.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, "dist");

async function exists(p) { try { await access(p); return true; } catch { return false; } }

// `nix build` materializes the flake-pinned brand source directly at brand/
// (see flake.nix); everywhere else (npm run build, npm run dev, CI) it's the
// @bounded-systems/brand npm dependency. Prefer brand/ when it's actually
// populated so the same build.mjs works in both without an env-detection flag.
const brand = (await exists(join(root, "brand", "tokens", "tokens.css")))
  ? join(root, "brand")
  : join(root, "node_modules", "@bounded-systems", "brand");

if (!(await exists(join(brand, "tokens", "tokens.css")))) {
  console.error("✗ brand/ and node_modules/@bounded-systems/brand are both missing. Run: npm install (or nix build, which materializes brand/ itself).");
  process.exit(1);
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

// Page files
for (const f of ["index.html", "styles.css", "404.html", "llms.txt", "nav.js", "contracts.html", "ledger.html", "map.html"]) {
  await cp(join(root, f), join(dist, f));
}

// Only the brand assets the site actually references
await mkdir(join(dist, "brand"), { recursive: true });
for (const p of ["tokens/tokens.css", "css", "mark", "favicon-32.png", "lockup"]) {
  await cp(join(brand, p), join(dist, "brand", p), { recursive: true });
}

// Nav: render from the canonical JSON-LD source (scripts/nav.mjs) so the primary
// site nav is identical on every page and the section list can't drift.
const siteHtml = renderSite(nav.site);
const tocHtml = renderToc(nav.sections);
for (const f of ["index.html", "404.html", "map.html", "contracts.html", "ledger.html"]) {
  const p = join(dist, f);
  const html = await readFile(p, "utf8");
  await writeFile(
    p,
    html.replace("<!--SITE-NAV-->", siteHtml).replace("<!--DOC-TOC-->", tocHtml),
  );
}

console.log("✓ built dist/  (deploy this folder)");
