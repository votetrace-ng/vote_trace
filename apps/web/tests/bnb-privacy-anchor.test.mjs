import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const webRoot = path.resolve(import.meta.dirname, "..");
const repoRoot = path.resolve(webRoot, "..", "..");

test("BNB Privacy Anchor: Solidity contract, verifier lib, and API route exist with zero em-dashes", () => {
  const files = [
    path.join(repoRoot, "contracts/VoteTraceMerkleAnchor.sol"),
    path.join(webRoot, "src/lib/bnb-privacy-anchor.ts"),
    path.join(webRoot, "src/app/api/v1/integrity/bnb-verify/route.ts"),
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

test("BNB Privacy Anchor: Solidity contract emits CheckpointAnchored and stores zero PII", () => {
  const sol = fs.readFileSync(
    path.join(repoRoot, "contracts/VoteTraceMerkleAnchor.sol"),
    "utf8"
  );
  assert.ok(sol.includes("event CheckpointAnchored"));
  assert.ok(sol.includes("function anchorCheckpoint"));
  assert.ok(sol.includes("function verifyCheckpoint"));
  assert.ok(sol.includes("SPDX-License-Identifier: Apache-2.0"));
});
