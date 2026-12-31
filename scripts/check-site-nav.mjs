#!/usr/bin/env node
// Every built page opens with the skip link and carries the Main menu.
//
//   node scripts/check-site-nav.mjs [distDir]   # default: dist
//
// The menu comes from one source (data/nav.jsonld), but a page only gets it if
// its template asks for it. Three pages never did and two hand-wrote an older
// one, with every other gate green. This gate reads the built pages and FAILS
// CLOSED when a page:
//   - does not start its <body> with the skip link,
//   - has no <main id="main"> for the skip link to land on,
//   - does not have exactly one <nav aria-label="Main">, or
//   - has one whose links are not the source's links, in the source's order.
import { readdir, readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { nav, renderSite, SKIP_LINK } from "./nav.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, process.argv[2] || "dist");

const hrefs = (html) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]);
const want = hrefs(renderSite(nav.site)).join(" ");

const pages = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith(".html")).sort();
if (!pages.length) {
  console.error("✗ check-site-nav: no HTML in dist/ — run the build first.");
  process.exit(1);
}

let errors = 0;
const fail = (page, msg) => { console.error(`✗ check-site-nav: ${page}: ${msg}`); errors++; };

for (const page of pages) {
  const html = (await readFile(join(dist, page), "utf8")).replace(/<!--[\s\S]*?-->/g, "");
  const body = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? "";
  if (!body.trimStart().startsWith(SKIP_LINK)) fail(page, "the skip link is not the first thing in <body>");
  if (!/<main\b[^>]*\bid="main"/i.test(body)) fail(page, `no <main id="main">`);
  const menus = [...body.matchAll(/<nav\b[^>]*\baria-label="Main"[^>]*>([\s\S]*?)<\/nav>/gi)];
  if (menus.length !== 1) fail(page, `${menus.length} <nav aria-label="Main"> (want exactly 1)`);
  else if (hrefs(menus[0][1]).join(" ") !== want) fail(page, "the Main menu's links differ from data/nav.jsonld");
}

if (errors) process.exit(1);
console.log(`✓ check-site-nav: skip link and Main menu on ${pages.length} page(s)`);
