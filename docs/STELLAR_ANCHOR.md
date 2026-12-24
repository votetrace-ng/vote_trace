# VoteTrace Nigeria: Stellar Ledger Merkle Root Anchoring

VoteTrace Nigeria (`https://votetrace.ng`) is an independent, non-partisan, Apache-2.0 open-source civic transparency platform covering all `176,846` polling units in Nigeria across 5 languages (English, Hausa, Yoruba, Igbo, and Pidgin).

## Why Stellar + Zero-Crypto UX?

Everyday Nigerian voters on weak 2G/3G mobile connections should **never** need a crypto wallet, seed phrase, or gas fees to document an official Form EC8A polling-unit result sheet.

Instead, VoteTrace Nigeria uses a **Zero-Crypto-UX Public Anchoring** design:
1. Citizens capture and seal Form EC8A evidence locally in their browser (client-side SHA-256 hashing + automatic EXIF/GPS privacy stripping + 2G offline queueing).
2. VoteTrace periodically aggregates verified checkpoint hashes into a **32-byte SHA-256 Merkle Root**.
3. The backend anchors that 32-byte Merkle Root directly onto the **Stellar Ledger** using:
   - `Memo.hash(merkleRootHex)` for an immutable transaction-level commitment with 5-second finality and sub-cent fees.
   - `Operation.manageData({ name: "vt:<checkpointCode>", value: merkleRootHex })` for direct on-chain account-state indexing.
4. Any citizen, journalist, observer, or tribunal anywhere in the world can independently verify the Merkle Root against Stellar Horizon without trusting VoteTrace servers.

## Key Files

- Core Stellar anchor & zero-trust verifier: `apps/web/src/lib/stellar-anchor.ts`
- Public verification API endpoint: `GET /api/v1/integrity/stellar-verify?tx=<64-hex>&root=<optional-64-hex>&network=testnet`
- Standalone anchor & verify CLI: `scripts/stellar-anchor-checkpoint.mjs`
- Automated tests: `apps/web/tests/stellar-anchor.test.mjs`

## Quick Start (One Command)

Anchor a live SHA-256 Merkle Root checkpoint on **Stellar Testnet** (auto-funded via Stellar Friendbot) and verify it back via Horizon:

```bash
pnpm install
node scripts/stellar-anchor-checkpoint.mjs --testnet-demo
```

Verify any existing Stellar-anchored VoteTrace checkpoint independently:

```bash
node scripts/stellar-anchor-checkpoint.mjs --verify --tx <64-hex-tx-hash> --root <64-hex-merkle-root> --network testnet
```

Or verify live over HTTP:

```text
GET https://votetrace.ng/api/v1/integrity/stellar-verify?tx=<64-hex-tx-hash>&root=<64-hex-merkle-root>&network=testnet
```

## Live Stellar Testnet Verification Proofs

Verified live on **Stellar Testnet** (`2026-12-24`):

- **Checkpoint Code:** `CHK-2026-STELLAR-A771B2`
- **Merkle Root (SHA-256):** `953f2619b34d9dd18ef8c293cf6a8d76ba094eb6e8493c078995d5b5bab79887`
- **Stellar Testnet Transaction Hash:** `e2d5976b7654864a50bf48eda91926a599e3a5663b20263d27425b3418846fcd`
- **Ledger:** `6419955` (`2026-12-24T14:43:54Z`)
- **Anchor Account:** `GBS4PAVIPZBJWJTSAP333LQD4BEL437ZVBLTKXKKBTA4IYR5RS3ZWIEW`
- **Stellar Expert Explorer:** `https://stellar.expert/explorer/testnet/tx/e2d5976b7654864a50bf48eda91926a599e3a5663b20263d27425b3418846fcd`
- **Verify via CLI:**
  ```bash
  node scripts/stellar-anchor-checkpoint.mjs --verify --tx e2d5976b7654864a50bf48eda91926a599e3a5663b20263d27425b3418846fcd --root 953f2619b34d9dd18ef8c293cf6a8d76ba094eb6e8493c078995d5b5bab79887 --network testnet
  ```
- **Verify via Live API:**
  ```text
  https://votetrace.ng/api/v1/integrity/stellar-verify?tx=e2d5976b7654864a50bf48eda91926a599e3a5663b20263d27425b3418846fcd&root=953f2619b34d9dd18ef8c293cf6a8d76ba094eb6e8493c078995d5b5bab79887&network=testnet
  ```
