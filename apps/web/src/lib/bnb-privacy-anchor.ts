export type BnbNetworkName = "bsc-testnet" | "opbnb-testnet" | "bsc-mainnet";

const HEX_64_REGEX = /^[0-9a-f]{64}$/i;

export interface BnbNetworkConfig {
  network: BnbNetworkName;
  chainId: number;
  rpcUrl: string;
  explorerTxBaseUrl: string;
}

export interface NymMixnetRoutingTelemetry {
  transport: "nym-mixnet-proxy" | "direct-https-fallback";
  nymProxyConfigured: boolean;
  metadataProtection: {
    exifGpsStrippedClientSide: true;
    observerWalletRequired: false;
    rpcIpObfuscatedViaNym: boolean;
  };
}

export interface BnbAnchorVerification {
  verified: boolean;
  network: BnbNetworkName;
  chainId: number;
  txHash: string;
  blockNumber: number | null;
  from: string | null;
  to: string | null;
  expectedMerkleRootHex: string | null;
  merkleRootFoundInCalldataOrLogs: boolean;
  explorerUrl: string;
  nymRouting: NymMixnetRoutingTelemetry;
  reason: string;
}

export function normalizeBnbHex64(value: string): string | null {
  const cleaned = value.trim().toLowerCase().replace(/^0x/, "");
  return HEX_64_REGEX.test(cleaned) ? cleaned : null;
}

export function getBnbNetworkConfig(
  networkOverride?: BnbNetworkName
): BnbNetworkConfig {
  const raw = (
    networkOverride ||
    process.env.BNB_NETWORK ||
    "bsc-testnet"
  ).toLowerCase();

  if (raw === "bsc-mainnet" || raw === "mainnet") {
    return {
      network: "bsc-mainnet",
      chainId: 56,
      rpcUrl:
        process.env.BNB_RPC_URL?.trim() || "https://bsc-dataseed.bnbchain.org",
      explorerTxBaseUrl: "https://bscscan.com/tx",
    };
  }

  if (raw === "opbnb-testnet" || raw === "opbnb") {
    return {
      network: "opbnb-testnet",
      chainId: 5611,
      rpcUrl:
        process.env.BNB_RPC_URL?.trim() ||
        "https://opbnb-testnet-rpc.bnbchain.org",
      explorerTxBaseUrl: "https://opbnb-testnet.bscscan.com/tx",
    };
  }

  return {
    network: "bsc-testnet",
    chainId: 97,
    rpcUrl:
      process.env.BNB_RPC_URL?.trim() ||
      "https://data-seed-prebsc-1-s1.bnbchain.org:8545",
    explorerTxBaseUrl: "https://testnet.bscscan.com/tx",
  };
}

/**
 * Resolves the active RPC endpoint: when NYM_MIXNET_RPC_PROXY_URL is configured
 * (e.g., a Nym Mixnet HTTP/SOCKS5 gateway bridge using @nymproject/sdk), RPC
 * requests route through Nym Sphinx packets to eliminate IP/timing correlation.
 */
export function resolvePrivacyRpcTarget(cfg: BnbNetworkConfig): {
  endpoint: string;
  nymRouting: NymMixnetRoutingTelemetry;
} {
  const nymProxy = process.env.NYM_MIXNET_RPC_PROXY_URL?.trim();
  if (nymProxy) {
    return {
      endpoint: nymProxy,
      nymRouting: {
        transport: "nym-mixnet-proxy",
        nymProxyConfigured: true,
        metadataProtection: {
          exifGpsStrippedClientSide: true,
          observerWalletRequired: false,
          rpcIpObfuscatedViaNym: true,
        },
      },
    };
  }

  return {
    endpoint: cfg.rpcUrl,
    nymRouting: {
      transport: "direct-https-fallback",
      nymProxyConfigured: false,
      metadataProtection: {
        exifGpsStrippedClientSide: true,
        observerWalletRequired: false,
        rpcIpObfuscatedViaNym: false,
      },
    },
  };
}

async function rpcCall<T>(
  endpoint: string,
  method: string,
  params: unknown[]
): Promise<T> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`BNB RPC returned HTTP ${res.status}`);
  }
  const payload = (await res.json()) as {
    result?: T;
    error?: { message?: string };
  };
  if (payload.error) {
    throw new Error(payload.error.message || "BNB RPC error");
  }
  return payload.result as T;
}

/**
 * Verifies a VoteTrace Merkle Root anchor transaction on BNB Smart Chain
 * (routing RPC traffic via Nym Mixnet when NYM_MIXNET_RPC_PROXY_URL is set).
 */
export async function verifyBnbPrivacyAnchor(input: {
  txHash: string;
  expectedMerkleRootHex?: string | null;
  network?: BnbNetworkName;
}): Promise<BnbAnchorVerification> {
  const cfg = getBnbNetworkConfig(input.network);
  const { endpoint, nymRouting } = resolvePrivacyRpcTarget(cfg);
  const cleanTx = normalizeBnbHex64(input.txHash);
  const cleanRoot = input.expectedMerkleRootHex
    ? normalizeBnbHex64(input.expectedMerkleRootHex)
    : null;

  if (!cleanTx) {
    return {
      verified: false,
      network: cfg.network,
      chainId: cfg.chainId,
      txHash: input.txHash,
      blockNumber: null,
      from: null,
      to: null,
      expectedMerkleRootHex: cleanRoot,
      merkleRootFoundInCalldataOrLogs: false,
      explorerUrl: `${cfg.explorerTxBaseUrl}/${encodeURIComponent(input.txHash)}`,
      nymRouting,
      reason: "Invalid BNB transaction hash (expected 64 hex characters).",
    };
  }

  const prefixedTx = `0x${cleanTx}`;
  const explorerUrl = `${cfg.explorerTxBaseUrl}/${prefixedTx}`;

  try {
    const [tx, receipt] = await Promise.all([
      rpcCall<{
        input?: string;
        from?: string;
        to?: string;
        blockNumber?: string;
      } | null>(endpoint, "eth_getTransactionByHash", [prefixedTx]),
      rpcCall<{
        status?: string;
        blockNumber?: string;
        logs?: Array<{ topics?: string[]; data?: string }>;
      } | null>(endpoint, "eth_getTransactionReceipt", [prefixedTx]),
    ]);

    if (!tx || !receipt) {
      return {
        verified: false,
        network: cfg.network,
        chainId: cfg.chainId,
        txHash: prefixedTx,
        blockNumber: null,
        from: null,
        to: null,
        expectedMerkleRootHex: cleanRoot,
        merkleRootFoundInCalldataOrLogs: false,
        explorerUrl,
        nymRouting,
        reason: "Transaction not found or still pending on BNB Chain.",
      };
    }

    const succeeded = receipt.status === "0x1";
    const blockNumber = receipt.blockNumber
      ? Number.parseInt(receipt.blockNumber, 16)
      : null;

    if (!succeeded) {
      return {
        verified: false,
        network: cfg.network,
        chainId: cfg.chainId,
        txHash: prefixedTx,
        blockNumber,
        from: tx.from ?? null,
        to: tx.to ?? null,
        expectedMerkleRootHex: cleanRoot,
        merkleRootFoundInCalldataOrLogs: false,
        explorerUrl,
        nymRouting,
        reason: "BNB Chain transaction reverted on-chain.",
      };
    }

    const haystack = [
      (tx.input || "").toLowerCase(),
      ...(receipt.logs || []).flatMap((l) => [
        ...(l.topics || []).map((t) => t.toLowerCase()),
        (l.data || "").toLowerCase(),
      ]),
    ].join(" ");

    const foundRoot = cleanRoot ? haystack.includes(cleanRoot) : true;

    return {
      verified: succeeded && foundRoot,
      network: cfg.network,
      chainId: cfg.chainId,
      txHash: prefixedTx,
      blockNumber,
      from: tx.from ?? null,
      to: tx.to ?? null,
      expectedMerkleRootHex: cleanRoot,
      merkleRootFoundInCalldataOrLogs: foundRoot,
      explorerUrl,
      nymRouting,
      reason:
        succeeded && foundRoot
          ? cleanRoot
            ? "Confirmed BNB Chain transaction containing the exact 32-byte VoteTrace Merkle root."
            : "Confirmed successful BNB Chain transaction."
          : "Transaction succeeded, but expected Merkle root was not found in calldata or logs.",
    };
  } catch (err) {
    return {
      verified: false,
      network: cfg.network,
      chainId: cfg.chainId,
      txHash: prefixedTx,
      blockNumber: null,
      from: null,
      to: null,
      expectedMerkleRootHex: cleanRoot,
      merkleRootFoundInCalldataOrLogs: false,
      explorerUrl,
      nymRouting,
      reason:
        err instanceof Error ? err.message : "BNB Chain RPC verification failed.",
    };
  }
}
