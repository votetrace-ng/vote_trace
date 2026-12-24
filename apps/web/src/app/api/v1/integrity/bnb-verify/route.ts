import { NextRequest, NextResponse } from "next/server";
import {
  verifyBnbPrivacyAnchor,
  type BnbNetworkName,
} from "@/lib/bnb-privacy-anchor";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const txHash = searchParams.get("tx")?.trim() || "";
  const expectedRoot = searchParams.get("root")?.trim() || null;
  const rawNet = (searchParams.get("network") || "bsc-testnet").toLowerCase();
  const network: BnbNetworkName =
    rawNet === "bsc-mainnet" || rawNet === "mainnet"
      ? "bsc-mainnet"
      : rawNet === "opbnb-testnet" || rawNet === "opbnb"
        ? "opbnb-testnet"
        : "bsc-testnet";

  if (!txHash) {
    return NextResponse.json(
      {
        error:
          "Missing required query parameter: tx (64-char BNB Chain transaction hash).",
        example:
          "/api/v1/integrity/bnb-verify?tx=0x<64-hex>&root=<optional-64-hex-merkle-root>&network=bsc-testnet",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const verification = await verifyBnbPrivacyAnchor({
    txHash,
    expectedMerkleRootHex: expectedRoot,
    network,
  });

  return NextResponse.json(verification, {
    status: verification.verified ? 200 : 422,
    headers: { "Cache-Control": "no-store" },
  });
}
