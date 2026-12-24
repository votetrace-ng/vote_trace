import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const webRoot = path.resolve(import.meta.dirname, "..");
const repoRoot = path.resolve(webRoot, "..", "..");

test("Stellar Anchor: library, public verify API route, CLI script, and docs exist with zero em-dashes", () => {
  const files = [
    path.join(webRoot, "src/lib/stellar-anchor.ts"),
    path.join(webRoot, "src/app/api/v1/integrity/stellar-verify/route.ts"),
    path.join(repoRoot, "scripts/stellar-anchor-checkpoint.mjs"),
    path.join(repoRoot, "docs/STELLAR_ANCHOR.md"),
  ];

  for (const filePath of files) {
    assert.ok(fs.existsSync(filePath), `Expected file to exist: ${filePath}`);
    const content = fs.readFileSync(filePath, "utf8");
    assert.equal(
      content.includes("\u2014"),
      false,
      `Found prohibited em-dash in ${filePath}`
    );
  }
});

test("Stellar Anchor: base64 MemoHash round-trips cleanly to exact 64-char SHA-256 hex", () => {
  const expectedHex =
    "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
  const memoBase64 = Buffer.from(expectedHex, "hex").toString("base64");
  const decodedHex = Buffer.from(memoBase64, "base64").toString("hex").toLowerCase();

  assert.equal(decodedHex.length, 64);
  assert.equal(decodedHex, expectedHex);
});
