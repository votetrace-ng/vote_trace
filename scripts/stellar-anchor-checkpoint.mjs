#!/usr/bin/env node
/**
 * VoteTrace Nigeria | Stellar Ledger Merkle Root Anchor & Verifier CLI
 *
 * Anchors 32-byte SHA-256 Merkle Roots of Form EC8A audit checkpoints onto
 * Stellar Testnet or Mainnet using Memo.hash + manageData (zero crypto UX
 * required for Nigerian citizens).
 *
 * Usage:
 *   node scripts/stellar-anchor-checkpoint.mjs --testnet-demo
 *   node scripts/stellar-anchor-checkpoint.mjs --verify --tx <64-hex> [--root <64-hex>] [--network testnet|mainnet]
 */
import crypto from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(
  new URL("../apps/web/package.json", import.meta.url)
);
const {
  BASE_FEE,
  Horizon,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} = require("@stellar/stellar-sdk");

function sha256Hex(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function computeSimpleMerkleRoot(leavesHex) {
  if (!leavesHex.length) throw new Error("At least one leaf hash is required");
  let level = leavesHex.map((h) => h.toLowerCase());
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = level[i + 1] ?? left;
      next.push(sha256Hex(Buffer.from(left + right, "hex")));
    }
    level = next;
  }
  return level[0];
}

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return null;
  return process.argv[idx + 1] ?? null;
}

async function verifyTx(txHash, expectedRoot, network = "testnet") {
  const isMainnet = network === "mainnet" || network === "public";
  const horizonUrl = isMainnet
    ? "https://horizon.stellar.org"
    : "https://horizon-testnet.stellar.org";
  const explorerBase = isMainnet
    ? "https://stellar.expert/explorer/public/tx"
    : "https://stellar.expert/explorer/testnet/tx";

  const res = await fetch(`${horizonUrl}/transactions/${txHash}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Horizon returned HTTP ${res.status} for tx ${txHash}`);
  }
  const tx = await res.json();
  if (!tx.successful) {
    throw new Error(`Transaction ${txHash} was not successful on Stellar.`);
  }
  if (tx.memo_type !== "hash" || !tx.memo) {
    throw new Error(`Transaction ${txHash} does not contain a MemoHash.`);
  }
  const onChainRoot = Buffer.from(tx.memo, "base64").toString("hex").toLowerCase();
  const matches = expectedRoot
    ? onChainRoot === expectedRoot.trim().toLowerCase()
    : true;

  return {
    verified: matches,
    network: isMainnet ? "mainnet" : "testnet",
    txHash,
    ledger: tx.ledger,
    createdAt: tx.created_at,
    sourceAccount: tx.source_account,
    onChainMerkleRootHex: onChainRoot,
    expectedMerkleRootHex: expectedRoot ? expectedRoot.trim().toLowerCase() : null,
    explorerUrl: `${explorerBase}/${txHash}`,
  };
}

async function runTestnetDemo() {
  const horizonUrl = "https://horizon-testnet.stellar.org";
  const server = new Horizon.Server(horizonUrl);

  const keypair = process.env.STELLAR_ANCHOR_SECRET
    ? Keypair.fromSecret(process.env.STELLAR_ANCHOR_SECRET.trim())
    : Keypair.random();

  const publicKey = keypair.publicKey();
  console.log("Stellar Testnet Anchor Account:", publicKey);

  // Fund via Stellar Friendbot if account does not exist yet
  let account;
  try {
    account = await server.loadAccount(publicKey);
  } catch {
    console.log("Funding Testnet anchor account via Stellar Friendbot...");
    const fb = await fetch(
      `https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`
    );
    if (!fb.ok) {
      throw new Error(`Friendbot funding failed: HTTP ${fb.status}`);
    }
    account = await server.loadAccount(publicKey);
  }

  // Deterministic sample checkpoint representing sealed SHA-256 Form EC8A leaves
  const timestampIso = new Date().toISOString();
  const checkpointCode = `CHK-2026-STELLAR-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
  const sampleLeaves = [
    sha256Hex(`votetrace:ec8a:leaf:01:${timestampIso}`),
    sha256Hex(`votetrace:ec8a:leaf:02:${timestampIso}`),
    sha256Hex(`votetrace:ec8a:leaf:03:${timestampIso}`),
    sha256Hex(`votetrace:ec8a:leaf:04:${timestampIso}`),
  ];
  const merkleRootHex = computeSimpleMerkleRoot(sampleLeaves);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.manageData({
        name: `vt:${checkpointCode}`.slice(0, 64),
        value: merkleRootHex,
      })
    )
    .addMemo(Memo.hash(merkleRootHex))
    .setTimeout(30)
    .build();

  tx.sign(keypair);
  const result = await server.submitTransaction(tx);

  console.log("\nAnchored on Stellar Testnet!");
  const verification = await verifyTx(result.hash, merkleRootHex, "testnet");
  console.log(
    JSON.stringify(
      {
        checkpointCode,
        leafCount: sampleLeaves.length,
        merkleRootHex,
        ...verification,
      },
      null,
      2
    )
  );
}

const isDemo = process.argv.includes("--testnet-demo");
const isVerify = process.argv.includes("--verify");

if (isDemo) {
  await runTestnetDemo();
} else if (isVerify) {
  const txHash = parseArg("--tx");
  const root = parseArg("--root");
  const network = parseArg("--network") || "testnet";
  if (!txHash) {
    console.error("Missing --tx <64-hex-hash>");
    process.exit(1);
  }
  const out = await verifyTx(txHash, root, network);
  console.log(JSON.stringify(out, null, 2));
  if (!out.verified) process.exit(2);
} else {
  console.log(
    "Usage:\n  node scripts/stellar-anchor-checkpoint.mjs --testnet-demo\n  node scripts/stellar-anchor-checkpoint.mjs --verify --tx <hash> [--root <64-hex>] [--network testnet|mainnet]"
  );
}
