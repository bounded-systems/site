#!/usr/bin/env node
// Thin shim → the canonical implementation in the vendored conformance-kit.
// Sets no PROVENANCE_DOC_URL: the caveat in provenance.json carries no link
// (the post it pointed to, /blog/provenance-is-not-legitimacy, is unpublished).
// The integrity tooling lives in ONE place: vendor/conformance-kit/.
import { readFile, writeFile } from "node:fs/promises";

await import("../vendor/conformance-kit/integrity/gen-provenance.mjs");

// /rekor is written after emit-artifacts.mjs has collected the inline-script hashes
// for the Content-Security-Policy, so its script would never be listed there. The
// page's meta refresh already redirects; drop the script. /rekor is outside the
// signed site manifest, so changing it here invalidates no signature.
const page = `${process.env.DIST || "dist"}/rekor/index.html`;
try {
  const html = await readFile(page, "utf8");
  await writeFile(page, html.replace(/<script>location\.replace\([^<]*\)<\/script>\n/, ""));
} catch (e) {
  if (e.code !== "ENOENT") throw e; // no manifest index → the vendor wrote no page
}
