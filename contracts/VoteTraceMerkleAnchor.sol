// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/**
 * @title VoteTraceMerkleAnchor
 * @notice Minimal, privacy-preserving Merkle Root anchor for VoteTrace Nigeria
 *         on BNB Smart Chain (BSC Testnet / Mainnet) and opBNB.
 *         Stores ONLY 32-byte cryptographic hashes (zero PII, zero voter identities).
 */
contract VoteTraceMerkleAnchor {
    struct AnchorRecord {
        bytes32 merkleRoot;
        bytes32 privacyProofHash;
        uint32 leafCount;
        uint64 anchoredAt;
        address submitter;
    }

    address public immutable owner;
    mapping(bytes32 => AnchorRecord) public anchors;

    event CheckpointAnchored(
        bytes32 indexed checkpointId,
        bytes32 indexed merkleRoot,
        bytes32 privacyProofHash,
        uint32 leafCount,
        uint64 anchoredAt,
        address indexed submitter
    );

    error Unauthorized();
    error AlreadyAnchored();
    error InvalidRoot();

    constructor() {
        owner = msg.sender;
    }

    function anchorCheckpoint(
        bytes32 checkpointId,
        bytes32 merkleRoot,
        bytes32 privacyProofHash,
        uint32 leafCount
    ) external {
        if (msg.sender != owner) revert Unauthorized();
        if (merkleRoot == bytes32(0)) revert InvalidRoot();
        if (anchors[checkpointId].anchoredAt != 0) revert AlreadyAnchored();

        uint64 ts = uint64(block.timestamp);
        anchors[checkpointId] = AnchorRecord({
            merkleRoot: merkleRoot,
            privacyProofHash: privacyProofHash,
            leafCount: leafCount,
            anchoredAt: ts,
            submitter: msg.sender
        });

        emit CheckpointAnchored(
            checkpointId,
            merkleRoot,
            privacyProofHash,
            leafCount,
            ts,
            msg.sender
        );
    }

    function verifyCheckpoint(
        bytes32 checkpointId,
        bytes32 expectedMerkleRoot
    ) external view returns (bool matches, uint64 anchoredAt, uint32 leafCount) {
        AnchorRecord memory rec = anchors[checkpointId];
        return (
            rec.anchoredAt != 0 && rec.merkleRoot == expectedMerkleRoot,
            rec.anchoredAt,
            rec.leafCount
        );
    }
}
