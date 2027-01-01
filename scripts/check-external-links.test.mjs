// check-external-links skips the claims graph's JSON-LD identifiers and nothing else.
// Runs the real script over a small fixture site with `fetch` stubbed, so no network
// is used: every address answers 404 except those containing "alive".
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const script = join(root, "scripts", "check-external-links.mjs");
const stub = "data:text/javascript," + encodeURIComponent(
  'globalThis.fetch = async (u) => ({ status: String(u).includes("alive") ? 200 : 404 });',
);

async function check(files) {
  const dist = await mkdtemp(join(tmpdir(), "external-links-"));
  try {
    for (const [name, text] of Object.entries(files)) {
      await mkdir(dirname(join(dist, name)), { recursive: true });
      await writeFile(join(dist, name), text);
    }
    // The script resolves its argument against the repo root.
    const r = spawnSync(process.execPath, ["--import", stub, script, relative(root, dist)], { encoding: "utf8" });
    return { code: r.status, out: r.stdout + r.stderr };
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
}

const graph = (evidence) => JSON.stringify({
  "@context": { bt: "https://bounded.tools/ns/claims#" },
  "@id": "https://bounded.tools/claims#",
  "@graph": [{ "@id": "https://bounded.tools/claims#c1", evidence }],
});

test("claims identifiers in JSON-LD are not probed", async () => {
  const r = await check({ "claims.jsonld": graph("https://example.com/alive") });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /probing 1 distinct/);
  assert.doesNotMatch(r.out, /bounded\.tools\/(ns\/)?claims#/);
});

test("a dead link on a page still fails", async () => {
  const r = await check({
    "index.html": '<a href="https://example.com/gone">x</a>',
    "claims.jsonld": graph("https://example.com/alive"),
  });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /404\s+https:\/\/example\.com\/gone/);
});

test("any other dead address in JSON-LD still fails", async () => {
  for (const dead of ["https://example.com/gone", "https://bounded.tools/gone.json", "https://bounded.tools/claims"]) {
    const r = await check({ "claims.jsonld": graph(dead) });
    assert.equal(r.code, 1, r.out);
    assert.ok(r.out.includes(`404  ${dead}\n`), r.out);
  }
});

test("a claims address a reader can click is still probed", async () => {
  const r = await check({
    "index.html": '<a href="https://bounded.tools/claims#c1">x</a>',
    "claims.jsonld": graph("https://example.com/alive"),
  });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /404\s+https:\/\/bounded\.tools\/claims#c1/);
});
