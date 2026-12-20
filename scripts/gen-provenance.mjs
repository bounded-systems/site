#!/usr/bin/env node
// Thin shim → the canonical implementation in the vendored conformance-kit.
// Sets no PROVENANCE_DOC_URL: the caveat in provenance.json carries no link
// (the post it pointed to, /blog/provenance-is-not-legitimacy, is unpublished).
// The integrity tooling lives in ONE place: vendor/conformance-kit/.
await import("../vendor/conformance-kit/integrity/gen-provenance.mjs");
