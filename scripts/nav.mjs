// The one renderer for the primary site nav and the skip link. build.mjs fills
// the hand-authored pages with it; gen-blog.mjs and gen-conformance.mjs import it
// for the pages they write. check-site-nav.mjs proves every built page has both.
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

// data/nav.jsonld is the canonical source: site[] = separate pages/external (the
// <nav aria-label="Main"> landmark); sections[] = the home page's in-page anchors.
export const nav = JSON.parse(await readFile(join(root, "data", "nav.jsonld"), "utf8"));

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const renderSite = (items) => items.map((i) =>
  i.kind === "external"
    ? `<a class="nav__gh" href="${i.url}" rel="noopener">${esc(i.name)}&nbsp;&#8599;&#xFE0E;<span class="u-sr-only"> (external site)</span></a>`
    : `<a href="${i.url}">${esc(i.name)}</a>`
).join("\n          ");

export const renderToc = (items) =>
  items.map((i) => `<a href="${i.url}">${esc(i.name)}</a>`).join("\n            ");

// First thing in <body>, on every page; each page's <main> carries id="main".
export const SKIP_LINK = `<a class="skip-link" href="#main">Skip to main content</a>`;
