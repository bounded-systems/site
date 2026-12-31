#!/usr/bin/env node
// Every inline script in the final dist/ must have its hash in the script-src of
// dist/_headers. emit-artifacts.mjs collects those hashes, but pages can be written
// after it runs, so this runs last, just before dist/ is packed.
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

const dist = process.env.DIST || "dist";
const headers = await readFile(join(dist, "_headers"), "utf8");
const scriptSrc = headers.match(/^\s*Content-Security-Policy(?:-Report-Only)?:.*?\bscript-src ([^;\n]*)/m)?.[1];
if (!scriptSrc) {
  console.error(`✗ csp-hashes: no script-src found in ${dist}/_headers`);
  process.exit(1);
}
const allowed = new Set(scriptSrc.trim().split(/\s+/));

// Same selection as emit-artifacts.mjs: inline scripts, not src= and not JSON-LD.
const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)(?![^>]*application\/ld)[^>]*>([\s\S]*?)<\/script>/g;
const pages = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith(".html")).sort();
const missing = [];
for (const page of pages) {
  const html = await readFile(join(dist, page), "utf8");
  for (const [, body] of html.matchAll(INLINE_SCRIPT)) {
    const hash = `'sha256-${createHash("sha256").update(body).digest("base64")}'`;
    if (!allowed.has(hash)) missing.push(`${page}: ${hash}`);
  }
}
if (missing.length) {
  console.error(`✗ csp-hashes: inline script(s) not listed in script-src:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}
console.log(`✓ csp-hashes: every inline script in ${pages.length} page(s) is listed in script-src`);
