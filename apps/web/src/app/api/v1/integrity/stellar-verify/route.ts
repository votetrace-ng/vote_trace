import { NextRequest, NextResponse } from "next/server";
import {
  verifyStellarMerkleAnchor,
  type StellarNetworkName,
} from "@/lib/stellar-anchor";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const txHash = searchParams.get("tx")?.trim() || "";
  const expectedRoot = searchParams.get("root")?.trim() || null;
  const rawNetwork = (searchParams.get("network") || "testnet").toLowerCase();
  const network: StellarNetworkName =
    rawNetwork === "mainnet" || rawNetwork === "public" ? "mainnet" : "testnet";

  if (!txHash) {
    return NextResponse.json(
      {
        error: "Missing required query parameter: tx (64-char Stellar transaction hash).",
        example:
          "/api/v1/integrity/stellar-verify?tx=<64-hex-hash>&root=<optional-64-hex-merkle-root>&network=testnet",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const verification = await verifyStellarMerkleAnchor({
    txHash,
    expectedMerkleRootHex: expectedRoot,
    network,
  });

  return NextResponse.json(verification, {
    status: verification.verified ? 200 : 422,
    headers: { "Cache-Control": "no-store" },
  });
}
