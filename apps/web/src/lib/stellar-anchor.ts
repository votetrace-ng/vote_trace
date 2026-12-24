import {
  BASE_FEE,
  Horizon,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";

export type StellarNetworkName = "testnet" | "mainnet";

const HEX_64_REGEX = /^[0-9a-f]{64}$/i;

export interface StellarAnchorConfig {
  network: StellarNetworkName;
  horizonUrl: string;
  networkPassphrase: string;
  explorerBaseUrl: string;
  secretKey: string | null;
}

export interface StellarAnchorResult {
  status: "SYNCED" | "NOT_CONFIGURED" | "FAILED";
  network: StellarNetworkName;
  checkpointCode: string;
  merkleRootHex: string;
  txHash: string | null;
  ledger: number | null;
  createdAt: string | null;
  sourceAccount: string | null;
  explorerUrl: string | null;
  error: string | null;
}

export interface StellarAnchorVerification {
  verified: boolean;
  network: StellarNetworkName;
  txHash: string;
  ledger: number | null;
  createdAt: string | null;
  sourceAccount: string | null;
  memoType: string | null;
  onChainMerkleRootHex: string | null;
  expectedMerkleRootHex: string | null;
  explorerUrl: string;
  reason: string;
}

export function normalizeHex64(value: string): string | null {
  const cleaned = value.trim().toLowerCase().replace(/^0x/, "");
  return HEX_64_REGEX.test(cleaned) ? cleaned : null;
}

export function decodeStellarMemoHashToHex(memoBase64: string): string | null {
  try {
    const buf = Buffer.from(memoBase64.trim(), "base64");
    if (buf.length !== 32) return null;
    return buf.toString("hex").toLowerCase();
  } catch {
    return null;
  }
}

export function getStellarAnchorConfig(
  networkOverride?: StellarNetworkName
): StellarAnchorConfig {
  const rawNet = (
    networkOverride ||
    process.env.STELLAR_NETWORK ||
    "testnet"
  ).toLowerCase();
  const network: StellarNetworkName =
    rawNet === "mainnet" || rawNet === "public" ? "mainnet" : "testnet";

  const isMainnet = network === "mainnet";
  return {
    network,
    horizonUrl:
      process.env.STELLAR_HORIZON_URL?.trim() ||
      (isMainnet
        ? "https://horizon.stellar.org"
        : "https://horizon-testnet.stellar.org"),
    networkPassphrase: isMainnet ? Networks.PUBLIC : Networks.TESTNET,
    explorerBaseUrl: isMainnet
      ? "https://stellar.expert/explorer/public/tx"
      : "https://stellar.expert/explorer/testnet/tx",
    secretKey: process.env.STELLAR_ANCHOR_SECRET?.trim() || null,
  };
}

export function isStellarAnchorConfigured(): boolean {
  return Boolean(process.env.STELLAR_ANCHOR_SECRET?.trim());
}

/**
 * Anchors a 32-byte VoteTrace Merkle Root hash onto the Stellar ledger
 * using Memo.hash (immutable tx-level commitment) + manageData (account state index).
 * Everyday Nigerian voters never need a wallet or crypto to benefit from this proof.
 */
export async function anchorMerkleRootOnStellar(input: {
  checkpointCode: string;
  merkleRootHex: string;
  network?: StellarNetworkName;
  secretKeyOverride?: string;
}): Promise<StellarAnchorResult> {
  const cfg = getStellarAnchorConfig(input.network);
  const secretKey = input.secretKeyOverride?.trim() || cfg.secretKey;
  const normalizedRoot = normalizeHex64(input.merkleRootHex);

  if (!normalizedRoot) {
    return {
      status: "FAILED",
      network: cfg.network,
      checkpointCode: input.checkpointCode,
      merkleRootHex: input.merkleRootHex,
      txHash: null,
      ledger: null,
      createdAt: null,
      sourceAccount: null,
      explorerUrl: null,
      error: "Invalid merkleRootHex: expected 64 lowercase hexadecimal characters.",
    };
  }

  if (!secretKey) {
    return {
      status: "NOT_CONFIGURED",
      network: cfg.network,
      checkpointCode: input.checkpointCode,
      merkleRootHex: normalizedRoot,
      txHash: null,
      ledger: null,
      createdAt: null,
      sourceAccount: null,
      explorerUrl: null,
      error: "STELLAR_ANCHOR_SECRET is not configured.",
    };
  }

  try {
    const keypair = Keypair.fromSecret(secretKey);
    const server = new Horizon.Server(cfg.horizonUrl);
    const account = await server.loadAccount(keypair.publicKey());

    const dataKey = `vt:${input.checkpointCode}`.slice(0, 64);

    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: cfg.networkPassphrase,
    })
      .addOperation(
        Operation.manageData({
          name: dataKey,
          value: normalizedRoot,
        })
      )
      .addMemo(Memo.hash(normalizedRoot))
      .setTimeout(30)
      .build();

    tx.sign(keypair);
    const submission = await server.submitTransaction(tx);

    return {
      status: "SYNCED",
      network: cfg.network,
      checkpointCode: input.checkpointCode,
      merkleRootHex: normalizedRoot,
      txHash: submission.hash,
      ledger: submission.ledger,
      createdAt: new Date().toISOString(),
      sourceAccount: keypair.publicKey(),
      explorerUrl: `${cfg.explorerBaseUrl}/${submission.hash}`,
      error: null,
    };
  } catch (err) {
    return {
      status: "FAILED",
      network: cfg.network,
      checkpointCode: input.checkpointCode,
      merkleRootHex: normalizedRoot,
      txHash: null,
      ledger: null,
      createdAt: null,
      sourceAccount: null,
      explorerUrl: null,
      error: err instanceof Error ? err.message : "Stellar anchor submission failed.",
    };
  }
}

/**
 * Zero-trust public verifier: fetches a Stellar transaction directly from Horizon,
 * decodes its 32-byte MemoHash, and compares it against an expected VoteTrace Merkle Root.
 */
export async function verifyStellarMerkleAnchor(input: {
  txHash: string;
  expectedMerkleRootHex?: string | null;
  network?: StellarNetworkName;
}): Promise<StellarAnchorVerification> {
  const cfg = getStellarAnchorConfig(input.network);
  const cleanTx = normalizeHex64(input.txHash);
  const cleanExpected = input.expectedMerkleRootHex
    ? normalizeHex64(input.expectedMerkleRootHex)
    : null;

  if (!cleanTx) {
    return {
      verified: false,
      network: cfg.network,
      txHash: input.txHash,
      ledger: null,
      createdAt: null,
      sourceAccount: null,
      memoType: null,
      onChainMerkleRootHex: null,
      expectedMerkleRootHex: cleanExpected,
      explorerUrl: `${cfg.explorerBaseUrl}/${encodeURIComponent(input.txHash)}`,
      reason: "Invalid Stellar transaction hash (expected 64 hex characters).",
    };
  }

  const explorerUrl = `${cfg.explorerBaseUrl}/${cleanTx}`;
  const res = await fetch(`${cfg.horizonUrl}/transactions/${cleanTx}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    return {
      verified: false,
      network: cfg.network,
      txHash: cleanTx,
      ledger: null,
      createdAt: null,
      sourceAccount: null,
      memoType: null,
      onChainMerkleRootHex: null,
      expectedMerkleRootHex: cleanExpected,
      explorerUrl,
      reason: `Stellar Horizon returned HTTP ${res.status} for this transaction.`,
    };
  }

  const data = (await res.json()) as {
    successful?: boolean;
    ledger?: number;
    created_at?: string;
    source_account?: string;
    memo_type?: string;
    memo?: string;
  };

  if (!data.successful) {
    return {
      verified: false,
      network: cfg.network,
      txHash: cleanTx,
      ledger: data.ledger ?? null,
      createdAt: data.created_at ?? null,
      sourceAccount: data.source_account ?? null,
      memoType: data.memo_type ?? null,
      onChainMerkleRootHex: null,
      expectedMerkleRootHex: cleanExpected,
      explorerUrl,
      reason: "Stellar transaction was not marked successful on-chain.",
    };
  }

  const onChainRoot =
    data.memo_type === "hash" && typeof data.memo === "string"
      ? decodeStellarMemoHashToHex(data.memo)
      : null;

  if (!onChainRoot) {
    return {
      verified: false,
      network: cfg.network,
      txHash: cleanTx,
      ledger: data.ledger ?? null,
      createdAt: data.created_at ?? null,
      sourceAccount: data.source_account ?? null,
      memoType: data.memo_type ?? null,
      onChainMerkleRootHex: null,
      expectedMerkleRootHex: cleanExpected,
      explorerUrl,
      reason: "Transaction does not contain a valid 32-byte MemoHash commitment.",
    };
  }

  if (cleanExpected && onChainRoot !== cleanExpected) {
    return {
      verified: false,
      network: cfg.network,
      txHash: cleanTx,
      ledger: data.ledger ?? null,
      createdAt: data.created_at ?? null,
      sourceAccount: data.source_account ?? null,
      memoType: data.memo_type ?? null,
      onChainMerkleRootHex: onChainRoot,
      expectedMerkleRootHex: cleanExpected,
      explorerUrl,
      reason: "On-chain Stellar MemoHash does not match the expected Merkle root.",
    };
  }

  return {
    verified: true,
    network: cfg.network,
    txHash: cleanTx,
    ledger: data.ledger ?? null,
    createdAt: data.created_at ?? null,
    sourceAccount: data.source_account ?? null,
    memoType: data.memo_type ?? null,
    onChainMerkleRootHex: onChainRoot,
    expectedMerkleRootHex: cleanExpected,
    explorerUrl,
    reason: cleanExpected
      ? "Exact cryptographic match between VoteTrace Merkle root and Stellar ledger MemoHash."
      : "Valid 32-byte MemoHash checkpoint found and confirmed on Stellar ledger.",
  };
}
