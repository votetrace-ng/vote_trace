import crypto from "node:crypto";
import {
  auditOfficialResultStandalone,
  computePollingUnitConsensus,
  DB_COLLATION_LEVELS,
  DB_COMPARISON_LEVELS,
  DB_DISCREPANCY_CATEGORIES,
  DB_DISCREPANCY_REVIEW_STATUSES,
  reconcileCollationRollup,
  reconcilePollingUnitRecord,
  type CollationLevel,
  type ComparisonLevel,
  type DiscrepancyCategory,
  type DiscrepancyReviewStatus,
  type PartyDeltaEntry,
  type ReconciliationPartyVote,
  type ReconciliationTally,
  type SummaryDeltaEntry,
} from "@votetrace/shared";
import { electoralRepo } from "@/lib/electoral-repo";
import {
  createSupabaseAdminClient,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHA256_REGEX = /^[0-9a-f]{64}$/i;

export function canIngestOfficialRole(role: string): boolean {
  return role === "ADMIN" || role === "AUDITOR";
}

export function canInvestigateDiscrepancyRole(role: string): boolean {
  return (
    role === "INDEPENDENT_REVIEWER" || role === "AUDITOR" || role === "ADMIN"
  );
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isNonNegativeIntOrNull(val: unknown): val is number | null {
  if (val === null || val === undefined) return true;
  return (
    typeof val === "number" &&
    Number.isFinite(val) &&
    Number.isInteger(val) &&
    val >= 0
  );
}

function generateDiscrepancyCode(
  electionYear: number,
  stateInecCode: string | null | undefined
): string {
  const statePart = (stateInecCode || "00").replace(/[^0-9A-Z]/gi, "").slice(0, 4) || "00";
  const hex = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `DSC-${electionYear}-${statePart}-${hex}`;
}

async function fetchAllPaged<T>(
  buildQuery: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const out: T[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await buildQuery(offset, offset + pageSize - 1);
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;
    out.push(...data);
    if (data.length < pageSize) break;
  }
  return out;
}

async function fetchInBatches<T>(
  ids: string[],
  buildBatchQuery: (
    chunk: string[],
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  chunkSize = 150
): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += chunkSize) {
    const chunk = ids.slice(i, i + chunkSize);
    const rows = await fetchAllPaged<T>((from, to) =>
      buildBatchQuery(chunk, from, to)
    );
    out.push(...rows);
  }
  return out;
}

export interface OfficialPollingUnitIngestInput {
  recordType: "POLLING_UNIT";
  electionId: string;
  pollingUnitId: string;
  sourceDocumentUrl: string;
  documentSha256: string;
  publishedAt?: string | null;
  accreditedVoters: number | null;
  totalValidVotes: number | null;
  rejectedVotes: number | null;
  totalVotesCast: number | null;
  partyVotes: ReconciliationPartyVote[];
}

export interface OfficialCollationIngestInput {
  recordType: "COLLATION";
  electionId: string;
  collationLevel: CollationLevel;
  officialFormCode?: string | null;
  stateId?: number | null;
  localGovernmentId?: number | null;
  wardId?: number | null;
  constituencyId?: number | null;
  sourceDocumentUrl: string;
  documentSha256: string;
  publishedAt?: string | null;
  accreditedVoters: number | null;
  totalValidVotes: number | null;
  rejectedVotes: number | null;
  totalVotesCast: number | null;
  partyVotes: ReconciliationPartyVote[];
}

export type OfficialResultIngestInput =
  | OfficialPollingUnitIngestInput
  | OfficialCollationIngestInput;

export interface InvestigationHistoryEntry {
  timestamp: string;
  entryType: "STATUS_UPDATE" | "RECONCILIATION_RECHECK";
  actorRoleLabel: string;
  actorIdHash: string | null;
  previousStatus: DiscrepancyReviewStatus;
  nextStatus: DiscrepancyReviewStatus;
  note: string;
}

export interface HydratedDiscrepancyItem {
  id: string;
  discrepancyCode: string;
  electionId: string;
  electionTitle: string;
  electionYear: number;
  comparisonLevel: ComparisonLevel;
  discrepancyCategory: DiscrepancyCategory;
  categories: DiscrepancyCategory[];
  humanReviewStatus: DiscrepancyReviewStatus;
  pollingUnitId: string | null;
  pollingUnitCode: string | null;
  pollingUnitName: string | null;
  wardId: number | null;
  wardName: string | null;
  localGovernmentId: number | null;
  lgaName: string | null;
  stateId: number | null;
  stateName: string | null;
  officialInecResultId: string | null;
  collationRecordId: string | null;
  sourceDocumentUrl: string | null;
  documentSha256: string | null;
  documentVersion: number | null;
  maxAbsolutePartyDelta: number;
  citizenReportedFigures: Record<string, unknown>;
  officialPublishedFigures: Record<string, unknown>;
  partyDifferences: PartyDeltaEntry[];
  summaryDifferences: SummaryDeltaEntry[];
  supportingDocumentIds: string[];
  factualSummary: string;
  investigationHistory: InvestigationHistoryEntry[];
  detectedAt: string;
}

export interface DiscrepancyListFilters {
  electionId?: string;
  stateId?: number;
  level?: ComparisonLevel;
  status?: DiscrepancyReviewStatus;
  category?: DiscrepancyCategory;
  limit?: number;
}

interface QualifiedCitizenTally {
  basis: "CORROBORATED_CONSENSUS" | "VERIFIED_DOUBLE_ENTRY";
  hasCompetingClusters: boolean;
  tally: ReconciliationTally;
  supportingSubmissionIds: string[];
  supportingDocumentIds: string[];
}

function validateProvenanceAndVotes(
  input: {
    electionId: string;
    sourceDocumentUrl: string;
    documentSha256: string;
    accreditedVoters: number | null;
    totalValidVotes: number | null;
    rejectedVotes: number | null;
    totalVotesCast: number | null;
    partyVotes: ReconciliationPartyVote[];
  },
  validPartyIds: Set<number>
): void {
  if (!UUID_REGEX.test(input.electionId)) {
    throw new Error("Invalid electionId UUID.");
  }
  if (!input.sourceDocumentUrl || !isValidHttpUrl(input.sourceDocumentUrl)) {
    throw new Error("A valid http(s) sourceDocumentUrl is required.");
  }
  if (!input.documentSha256 || !SHA256_REGEX.test(input.documentSha256.trim())) {
    throw new Error("A valid 64-character hexadecimal documentSha256 is required.");
  }
  for (const [label, value] of [
    ["accreditedVoters", input.accreditedVoters],
    ["totalValidVotes", input.totalValidVotes],
    ["rejectedVotes", input.rejectedVotes],
    ["totalVotesCast", input.totalVotesCast],
  ] as const) {
    if (!isNonNegativeIntOrNull(value)) {
      throw new Error(`${label} must be a non-negative integer or null.`);
    }
  }
  if (!Array.isArray(input.partyVotes)) {
    throw new Error("partyVotes must be an array.");
  }
  const seenParties = new Set<number>();
  for (const pv of input.partyVotes) {
    if (
      typeof pv.partyId !== "number" ||
      !Number.isInteger(pv.partyId) ||
      !validPartyIds.has(pv.partyId)
    ) {
      throw new Error(`Invalid or unregistered political partyId: ${pv.partyId}.`);
    }
    if (seenParties.has(pv.partyId)) {
      throw new Error(`Duplicate partyId in partyVotes: ${pv.partyId}.`);
    }
    seenParties.add(pv.partyId);
    if (
      typeof pv.votes !== "number" ||
      !Number.isInteger(pv.votes) ||
      pv.votes < 0
    ) {
      throw new Error(`Votes for partyId ${pv.partyId} must be a non-negative integer.`);
    }
  }
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? val[0] ?? null : val;
}

function parsePartyDifferencesPayload(raw: unknown): {
  partyDifferences: PartyDeltaEntry[];
  summaryDifferences: SummaryDeltaEntry[];
  categories: DiscrepancyCategory[];
  maxAbsolutePartyDelta: number;
} {
  if (Array.isArray(raw)) {
    const items = raw as PartyDeltaEntry[];
    const maxDelta = items.reduce((m, x) => Math.max(m, Math.abs(x.delta ?? 0)), 0);
    return {
      partyDifferences: items,
      summaryDifferences: [],
      categories: [],
      maxAbsolutePartyDelta: maxDelta,
    };
  }
  if (raw && typeof raw === "object") {
    const obj = raw as {
      partyDifferences?: PartyDeltaEntry[];
      summaryDifferences?: SummaryDeltaEntry[];
      categories?: DiscrepancyCategory[];
      maxAbsolutePartyDelta?: number;
    };
    const pDiffs = Array.isArray(obj.partyDifferences) ? obj.partyDifferences : [];
    const sDiffs = Array.isArray(obj.summaryDifferences) ? obj.summaryDifferences : [];
    const cats = Array.isArray(obj.categories) ? obj.categories : [];
    const maxDelta =
      typeof obj.maxAbsolutePartyDelta === "number"
        ? obj.maxAbsolutePartyDelta
        : pDiffs.reduce((m, x) => Math.max(m, Math.abs(x.delta ?? 0)), 0);
    return {
      partyDifferences: pDiffs,
      summaryDifferences: sDiffs,
      categories: cats,
      maxAbsolutePartyDelta: maxDelta,
    };
  }
  return {
    partyDifferences: [],
    summaryDifferences: [],
    categories: [],
    maxAbsolutePartyDelta: 0,
  };
}

export const reconciliationRepo = {
  /**
   * Resolves a qualified citizen tally for (electionId, pollingUnitId).
   * Strictly requires either:
   *  - Corroborated consensus (2+ independent citizen sources), OR
   *  - At least one VERIFIED submission backed by an accepted HUMAN_DOUBLE_ENTRY reading.
   * Never lets a single uncorroborated MANUAL_ONLY entry trigger a public discrepancy.
   */
  async resolveQualifiedCitizenTally(
    electionId: string,
    pollingUnitId: string
  ): Promise<QualifiedCitizenTally | null> {
    if (!isSupabaseServiceRoleConfigured()) return null;
    const admin = createSupabaseAdminClient();

    const { data: subs } = await admin
      .from("result_submissions")
      .select(
        "id, user_id, method, status, manual_accredited_voters, manual_valid_votes, manual_rejected_votes, manual_total_votes_cast"
      )
      .eq("election_id", electionId)
      .eq("polling_unit_id", pollingUnitId)
      .neq("status", "DRAFT");

    if (!subs || subs.length === 0) return null;

    const subIds = subs.map((s) => s.id);
    const [{ data: docs }, { data: votes }, { data: extractedRows }] =
      await Promise.all([
        admin
          .from("result_documents")
          .select("id, submission_id, perceptual_hash")
          .in("submission_id", subIds),
        admin
          .from("party_vote_records")
          .select("submission_id, source, political_party_id, votes_numeric")
          .in("submission_id", subIds)
          .in("source", ["VERIFIED_TRANSCRIPTION", "MANUAL_ENTRY"]),
        admin
          .from("extracted_results")
          .select(
            "submission_id, reading_method, accredited_voters, total_valid_votes, rejected_votes, total_votes_cast, created_at"
          )
          .in("submission_id", subIds)
          .order("created_at", { ascending: false }),
      ]);

    const latestExtBySub = new Map<
      string,
      {
        accredited_voters: number | null;
        total_valid_votes: number | null;
        rejected_votes: number | null;
        total_votes_cast: number | null;
      }
    >();
    for (const ext of extractedRows ?? []) {
      if (!latestExtBySub.has(ext.submission_id)) {
        latestExtBySub.set(ext.submission_id, ext);
      }
    }

    const tallyBySubId = new Map<string, ReconciliationTally>();
    const consensusInputs = subs.map((s) => {
      const subDocs = (docs ?? [])
        .filter((d) => d.submission_id === s.id && d.perceptual_hash)
        .map((d) => d.perceptual_hash as string);
      const verifiedVotes = (votes ?? []).filter(
        (v) => v.submission_id === s.id && v.source === "VERIFIED_TRANSCRIPTION"
      );
      const manualVotes = (votes ?? []).filter(
        (v) => v.submission_id === s.id && v.source === "MANUAL_ENTRY"
      );
      const bestVotes = verifiedVotes.length > 0 ? verifiedVotes : manualVotes;
      const ext = latestExtBySub.get(s.id);

      const tally: ReconciliationTally | null =
        bestVotes.length > 0
          ? {
              accreditedVoters:
                ext?.accredited_voters ?? s.manual_accredited_voters ?? null,
              totalValidVotes:
                ext?.total_valid_votes ?? s.manual_valid_votes ?? null,
              rejectedVotes:
                ext?.rejected_votes ?? s.manual_rejected_votes ?? null,
              totalVotesCast:
                ext?.total_votes_cast ?? s.manual_total_votes_cast ?? null,
              partyVotes: bestVotes.map((v) => ({
                partyId: v.political_party_id,
                votes: v.votes_numeric,
              })),
            }
          : null;

      if (tally) tallyBySubId.set(s.id, tally);

      return {
        submissionId: s.id,
        userId: s.user_id,
        method: s.method as "MANUAL_ONLY" | "PHOTO_ONLY" | "COMBINED",
        perceptualHashes: subDocs,
        tally: tally
          ? {
              puCode: null,
              accreditedVoters: tally.accreditedVoters,
              totalValidVotes: tally.totalValidVotes,
              rejectedVotes: tally.rejectedVotes,
              totalVotesCast: tally.totalVotesCast,
              partyVotes: tally.partyVotes,
            }
          : null,
      };
    });

    const consensus = computePollingUnitConsensus(consensusInputs);
    const leadingCluster = consensus.clusters.find(
      (c) => c.clusterId === consensus.leadingClusterId
    );

    // Path A: Corroborated (or competing corroborated clusters where leading has 2+ sources)
    if (
      leadingCluster &&
      leadingCluster.independentSourceCount >= 2 &&
      (consensus.decision === "CORROBORATED" ||
        consensus.decision === "CONFLICTING")
    ) {
      const repSubId = leadingCluster.submissionIds[0];
      const repTally = tallyBySubId.get(repSubId);
      if (repTally) {
        const docIds = (docs ?? [])
          .filter((d) => leadingCluster.submissionIds.includes(d.submission_id))
          .map((d) => d.id);
        return {
          basis: "CORROBORATED_CONSENSUS",
          hasCompetingClusters: consensus.decision === "CONFLICTING",
          tally: repTally,
          supportingSubmissionIds: leadingCluster.submissionIds,
          supportingDocumentIds: docIds,
        };
      }
    }

    // Path B: At least one VERIFIED submission backed by blind double-entry extracted_results
    const verifiedDoubleEntrySub = subs.find(
      (s) =>
        s.status === "VERIFIED" &&
        latestExtBySub.has(s.id) &&
        tallyBySubId.has(s.id)
    );
    if (verifiedDoubleEntrySub) {
      const tally = tallyBySubId.get(verifiedDoubleEntrySub.id)!;
      const docIds = (docs ?? [])
        .filter((d) => d.submission_id === verifiedDoubleEntrySub.id)
        .map((d) => d.id);
      return {
        basis: "VERIFIED_DOUBLE_ENTRY",
        hasCompetingClusters: consensus.clusters.length > 1,
        tally,
        supportingSubmissionIds: [verifiedDoubleEntrySub.id],
        supportingDocumentIds: docIds,
      };
    }

    return null;
  },

  async reconcilePollingUnitAgainstOfficial(
    electionId: string,
    pollingUnitId: string,
    officialResultId: string
  ): Promise<{
    checked: boolean;
    hasDiscrepancy: boolean;
    discrepancyId: string | null;
    discrepancyCode: string | null;
    action: "SKIPPED_NO_QUALIFIED_CITIZEN" | "NO_DISCREPANCY" | "CREATED" | "RECHECK_APPENDED" | "UNCHANGED";
  }> {
    if (!isSupabaseServiceRoleConfigured()) {
      return {
        checked: false,
        hasDiscrepancy: false,
        discrepancyId: null,
        discrepancyCode: null,
        action: "SKIPPED_NO_QUALIFIED_CITIZEN",
      };
    }

    const admin = createSupabaseAdminClient();
    const [qualified, { data: officialRow }, { data: officialVotes }, { data: elecRow }, hydratedPu, allParties] =
      await Promise.all([
        this.resolveQualifiedCitizenTally(electionId, pollingUnitId),
        admin
          .from("official_inec_results")
          .select("*")
          .eq("id", officialResultId)
          .maybeSingle(),
        admin
          .from("party_vote_records")
          .select("political_party_id, votes_numeric")
          .eq("official_result_id", officialResultId)
          .eq("source", "OFFICIAL_INEC"),
        admin
          .from("elections")
          .select("id, election_year")
          .eq("id", electionId)
          .maybeSingle(),
        electoralRepo.getPollingUnitByIdOrCodeLive(pollingUnitId),
        electoralRepo.getPoliticalPartiesLive(),
      ]);

    if (!officialRow) {
      return {
        checked: false,
        hasDiscrepancy: false,
        discrepancyId: null,
        discrepancyCode: null,
        action: "SKIPPED_NO_QUALIFIED_CITIZEN",
      };
    }

    const officialTally: ReconciliationTally = {
      accreditedVoters: officialRow.accredited_voters ?? null,
      totalValidVotes: officialRow.total_valid_votes ?? null,
      rejectedVotes: officialRow.rejected_votes ?? null,
      totalVotesCast: officialRow.total_votes_cast ?? null,
      partyVotes: (officialVotes ?? []).map((v) => ({
        partyId: v.political_party_id,
        votes: v.votes_numeric,
      })),
    };

    // Standalone Watchtower mathematical & over-voting check (runs even if 0 citizen uploads exist yet)
    const standalone = auditOfficialResultStandalone({
      officialTally,
      registeredVoters: hydratedPu?.registeredVoters ?? null,
    });
    if (standalone.hasAnomaly) {
      for (const flag of standalone.flags) {
        await admin
          .from("integrity_anomalies")
          .upsert(
            {
              dedupe_key: `official:${officialResultId}:${flag.ruleCode}`,
              rule_code: flag.ruleCode,
              severity: flag.severity,
              source_module: "MODULE_D_OVER_VOTING",
              state_id: hydratedPu?.stateId ?? null,
              local_government_id: hydratedPu?.localGovernmentId ?? null,
              ward_id: hydratedPu?.wardId ?? null,
              polling_unit_id: pollingUnitId,
              election_id: electionId,
              title: `${flag.ruleCode.replaceAll("_", " ")} (${hydratedPu?.puCode ?? pollingUnitId})`,
              factual_summary: flag.factualSummary,
              evidence_payload: {
                officialResultId,
                puCode: hydratedPu?.puCode ?? null,
                registeredVoters: hydratedPu?.registeredVoters ?? null,
                accreditedVoters: officialTally.accreditedVoters,
                totalValidVotes: officialTally.totalValidVotes,
                rejectedVotes: officialTally.rejectedVotes,
                totalVotesCast: officialTally.totalVotesCast,
                partyVotesSum: standalone.partyVotesSum,
                effectiveVotes: standalone.effectiveVotes,
              },
              is_public: true,
            },
            { onConflict: "dedupe_key" }
          )
          .then(() => null, () => null);
      }
    }

    if (!qualified) {
      return {
        checked: false,
        hasDiscrepancy: false,
        discrepancyId: null,
        discrepancyCode: null,
        action: "SKIPPED_NO_QUALIFIED_CITIZEN",
      };
    }

    const partyAcronymById: Record<number, string> = {};
    for (const p of allParties) partyAcronymById[p.id] = p.acronym;

    const result = reconcilePollingUnitRecord({
      citizenTally: qualified.tally,
      officialTally,
      partyAcronymById,
      citizenSourceBasis: qualified.basis,
      hasCompetingCitizenClusters: qualified.hasCompetingClusters,
      registeredVoters: hydratedPu?.registeredVoters ?? null,
    });

    // Check if an immutable discrepancy report already exists for this exact official_inec_result_id
    const { data: existing } = await admin
      .from("discrepancy_reports")
      .select("id, discrepancy_code, human_review_status, investigation_history, ai_explanation")
      .eq("election_id", electionId)
      .eq("comparison_level", "POLLING_UNIT")
      .eq("polling_unit_id", pollingUnitId)
      .eq("official_inec_result_id", officialResultId)
      .maybeSingle();

    if (existing) {
      const history = Array.isArray(existing.investigation_history)
        ? (existing.investigation_history as InvestigationHistoryEntry[])
        : [];
      const recheckNote = result.hasDiscrepancy
        ? `Automatic reconciliation re-check after citizen evidence update: ${result.factualSummary}`
        : `Automatic reconciliation re-check after citizen evidence update: figures now align with official INEC version ${officialRow.document_version}.`;

      const lastEntry = history[history.length - 1];
      if (lastEntry?.note === recheckNote || existing.ai_explanation === result.factualSummary) {
        return {
          checked: true,
          hasDiscrepancy: result.hasDiscrepancy,
          discrepancyId: existing.id,
          discrepancyCode: existing.discrepancy_code,
          action: "UNCHANGED",
        };
      }

      const nextHistory: InvestigationHistoryEntry[] = [
        ...history,
        {
          timestamp: new Date().toISOString(),
          entryType: "RECONCILIATION_RECHECK",
          actorRoleLabel: "SYSTEM_RECONCILIATION",
          actorIdHash: null,
          previousStatus: existing.human_review_status as DiscrepancyReviewStatus,
          nextStatus: existing.human_review_status as DiscrepancyReviewStatus,
          note: recheckNote,
        },
      ];

      await admin
        .from("discrepancy_reports")
        .update({ investigation_history: nextHistory })
        .eq("id", existing.id);

      return {
        checked: true,
        hasDiscrepancy: result.hasDiscrepancy,
        discrepancyId: existing.id,
        discrepancyCode: existing.discrepancy_code,
        action: "RECHECK_APPENDED",
      };
    }

    if (!result.hasDiscrepancy || !result.primaryCategory) {
      return {
        checked: true,
        hasDiscrepancy: false,
        discrepancyId: null,
        discrepancyCode: null,
        action: "NO_DISCREPANCY",
      };
    }

    const states = await electoralRepo.getStatesLive();
    const stateCode =
      states.find((s) => s.id === hydratedPu?.stateId)?.inecCode ?? "00";
    const discrepancyCode = generateDiscrepancyCode(
      elecRow?.election_year ?? 2027,
      stateCode
    );

    const { data: inserted, error: insErr } = await admin
      .from("discrepancy_reports")
      .insert({
        discrepancy_code: discrepancyCode,
        election_id: electionId,
        comparison_level: "POLLING_UNIT",
        polling_unit_id: pollingUnitId,
        ward_id: hydratedPu?.wardId ?? null,
        local_government_id: hydratedPu?.localGovernmentId ?? null,
        state_id: hydratedPu?.stateId ?? null,
        official_inec_result_id: officialResultId,
        collation_record_id: null,
        discrepancy_category: result.primaryCategory,
        citizen_reported_figures: {
          basis: qualified.basis,
          hasCompetingCitizenClusters: qualified.hasCompetingClusters,
          supportingSubmissionCount: qualified.supportingSubmissionIds.length,
          ...qualified.tally,
        },
        official_published_figures: {
          documentVersion: officialRow.document_version,
          sourceDocumentUrl: officialRow.source_document_url,
          documentSha256: officialRow.document_sha256,
          publishedAt: officialRow.published_at,
          ...officialTally,
        },
        party_differences: {
          categories: result.categories,
          maxAbsolutePartyDelta: result.maxAbsolutePartyDelta,
          partyDifferences: result.partyDifferences,
          summaryDifferences: result.summaryDifferences,
        },
        supporting_document_ids: qualified.supportingDocumentIds,
        ai_explanation: result.factualSummary,
        human_review_status: "OPEN_FOR_REVIEW",
        investigation_history: [],
      })
      .select("id, discrepancy_code")
      .single();

    if (insErr) throw new Error(insErr.message);

    await admin.from("audit_events").insert({
      actor_user_id: null,
      actor_type: "SYSTEM_RECONCILIATION",
      entity_table: "discrepancy_reports",
      entity_id: inserted.id,
      action: "DISCREPANCY_DETECTED",
      new_state: {
        discrepancyCode: inserted.discrepancy_code,
        comparisonLevel: "POLLING_UNIT",
        primaryCategory: result.primaryCategory,
        maxAbsolutePartyDelta: result.maxAbsolutePartyDelta,
      },
      event_hash: "0".repeat(64),
    });

    return {
      checked: true,
      hasDiscrepancy: true,
      discrepancyId: inserted.id,
      discrepancyCode: inserted.discrepancy_code,
      action: "CREATED",
    };
  },

  /**
   * Bidirectional hook invoked by verification-repo.ts when citizen consensus
   * reaches CORROBORATED or a submission reaches VERIFIED.
   */
  async reconcilePollingUnitIfOfficialExists(
    electionId: string,
    pollingUnitId: string
  ) {
    if (!isSupabaseServiceRoleConfigured()) return null;
    const admin = createSupabaseAdminClient();
    const { data: latestOfficial } = await admin
      .from("official_inec_results")
      .select("id")
      .eq("election_id", electionId)
      .eq("polling_unit_id", pollingUnitId)
      .order("document_version", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!latestOfficial) return null;
    return this.reconcilePollingUnitAgainstOfficial(
      electionId,
      pollingUnitId,
      latestOfficial.id
    );
  },

  async ingestOfficialPollingUnitResult(
    actorUserId: string,
    actorRole: string,
    input: OfficialPollingUnitIngestInput
  ) {
    if (!canIngestOfficialRole(actorRole)) {
      throw new Error("Forbidden: only ADMIN or AUDITOR may ingest official INEC records.");
    }
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Supabase service role not configured.");
    }
    if (!UUID_REGEX.test(input.pollingUnitId)) {
      throw new Error("Invalid pollingUnitId UUID.");
    }

    const allParties = await electoralRepo.getPoliticalPartiesLive();
    const validPartyIds = new Set(allParties.map((p) => p.id));
    validateProvenanceAndVotes(input, validPartyIds);

    const admin = createSupabaseAdminClient();

    const [{ data: existingLatest }, { data: puExists }] = await Promise.all([
      admin
        .from("official_inec_results")
        .select("document_version")
        .eq("election_id", input.electionId)
        .eq("polling_unit_id", input.pollingUnitId)
        .order("document_version", { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from("polling_units")
        .select("id")
        .eq("id", input.pollingUnitId)
        .maybeSingle(),
    ]);

    if (!puExists) throw new Error("Polling unit not found.");
    const nextVersion = (existingLatest?.document_version ?? 0) + 1;

    const { data: officialRow, error: insErr } = await admin
      .from("official_inec_results")
      .insert({
        election_id: input.electionId,
        polling_unit_id: input.pollingUnitId,
        source_document_url: input.sourceDocumentUrl.trim(),
        document_sha256: input.documentSha256.trim().toLowerCase(),
        document_version: nextVersion,
        accredited_voters: input.accreditedVoters,
        total_valid_votes: input.totalValidVotes,
        rejected_votes: input.rejectedVotes,
        total_votes_cast: input.totalVotesCast,
        published_at: input.publishedAt ?? new Date().toISOString(),
      })
      .select("*")
      .single();

    if (insErr) throw new Error(insErr.message);

    if (input.partyVotes.length > 0) {
      const voteRows = input.partyVotes.map((pv) => ({
        election_id: input.electionId,
        polling_unit_id: input.pollingUnitId,
        official_result_id: officialRow.id,
        political_party_id: pv.partyId,
        source: "OFFICIAL_INEC",
        votes_numeric: pv.votes,
      }));
      const { error: voteErr } = await admin
        .from("party_vote_records")
        .insert(voteRows);
      if (voteErr) throw new Error(voteErr.message);
    }

    await admin.from("audit_events").insert({
      actor_user_id: actorUserId,
      actor_type: actorRole,
      entity_table: "official_inec_results",
      entity_id: officialRow.id,
      action: "OFFICIAL_INEC_INGESTED",
      new_state: {
        electionId: input.electionId,
        pollingUnitId: input.pollingUnitId,
        documentVersion: nextVersion,
        documentSha256: officialRow.document_sha256,
      },
      event_hash: "0".repeat(64),
    });

    const reconciliation = await this.reconcilePollingUnitAgainstOfficial(
      input.electionId,
      input.pollingUnitId,
      officialRow.id
    );

    return {
      officialResultId: officialRow.id,
      documentVersion: nextVersion,
      reconciliation,
    };
  },

  async ingestCollationRecord(
    actorUserId: string,
    actorRole: string,
    input: OfficialCollationIngestInput
  ) {
    if (!canIngestOfficialRole(actorRole)) {
      throw new Error("Forbidden: only ADMIN or AUDITOR may ingest official collation records.");
    }
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Supabase service role not configured.");
    }
    if (!(DB_COLLATION_LEVELS as readonly string[]).includes(input.collationLevel)) {
      throw new Error(`Invalid collationLevel: ${input.collationLevel}.`);
    }

    const allParties = await electoralRepo.getPoliticalPartiesLive();
    const validPartyIds = new Set(allParties.map((p) => p.id));
    validateProvenanceAndVotes(input, validPartyIds);

    const admin = createSupabaseAdminClient();

    // Enforce geography scope rules matching chk_collation_scope_not_null
    const stateId = input.collationLevel === "NATIONAL" ? null : input.stateId ?? null;
    const lgaId =
      input.collationLevel === "WARD" || input.collationLevel === "LGA"
        ? input.localGovernmentId ?? null
        : null;
    const wardId = input.collationLevel === "WARD" ? input.wardId ?? null : null;

    if (input.collationLevel === "WARD" && (!wardId || !lgaId || !stateId)) {
      throw new Error("WARD collation requires wardId, localGovernmentId, and stateId.");
    }
    if (input.collationLevel === "LGA" && (!lgaId || !stateId)) {
      throw new Error("LGA collation requires localGovernmentId and stateId.");
    }
    if (input.collationLevel === "STATE" && !stateId) {
      throw new Error("STATE collation requires stateId.");
    }

    // Determine next document_version for this exact collation scope
    let verQuery = admin
      .from("collation_records")
      .select("document_version")
      .eq("election_id", input.electionId)
      .eq("collation_level", input.collationLevel)
      .order("document_version", { ascending: false })
      .limit(1);

    if (input.collationLevel === "WARD") verQuery = verQuery.eq("ward_id", wardId!);
    else if (input.collationLevel === "LGA") verQuery = verQuery.eq("local_government_id", lgaId!);
    else if (input.collationLevel === "STATE") verQuery = verQuery.eq("state_id", stateId!);

    const { data: prevVer } = await verQuery.maybeSingle();
    const nextVersion = (prevVer?.document_version ?? 0) + 1;

    const defaultFormCode =
      input.collationLevel === "WARD"
        ? "EC8B"
        : input.collationLevel === "LGA"
        ? "EC8C"
        : input.collationLevel === "STATE"
        ? "EC8D"
        : "EC8E";

    const { data: colRow, error: insErr } = await admin
      .from("collation_records")
      .insert({
        election_id: input.electionId,
        collation_level: input.collationLevel,
        official_form_code: input.officialFormCode ?? defaultFormCode,
        state_id: stateId,
        local_government_id: lgaId,
        ward_id: wardId,
        constituency_id: input.constituencyId ?? null,
        source_document_url: input.sourceDocumentUrl.trim(),
        document_sha256: input.documentSha256.trim().toLowerCase(),
        document_version: nextVersion,
        accredited_voters: input.accreditedVoters,
        total_valid_votes: input.totalValidVotes,
        rejected_votes: input.rejectedVotes,
        total_votes_cast: input.totalVotesCast,
        published_at: input.publishedAt ?? new Date().toISOString(),
      })
      .select("*")
      .single();

    if (insErr) throw new Error(insErr.message);

    if (input.partyVotes.length > 0) {
      const voteRows = input.partyVotes.map((pv) => ({
        election_id: input.electionId,
        collation_record_id: colRow.id,
        political_party_id: pv.partyId,
        source: "OFFICIAL_COLLATION",
        votes_numeric: pv.votes,
      }));
      const { error: voteErr } = await admin
        .from("party_vote_records")
        .insert(voteRows);
      if (voteErr) throw new Error(voteErr.message);
    }

    await admin.from("audit_events").insert({
      actor_user_id: actorUserId,
      actor_type: actorRole,
      entity_table: "collation_records",
      entity_id: colRow.id,
      action: "OFFICIAL_COLLATION_INGESTED",
      new_state: {
        electionId: input.electionId,
        collationLevel: input.collationLevel,
        documentVersion: nextVersion,
        stateId,
        localGovernmentId: lgaId,
        wardId,
      },
      event_hash: "0".repeat(64),
    });

    // Completeness-aware roll-up reconciliation with latest-version deduplication & pagination
    const partyAcronymById: Record<number, string> = {};
    for (const p of allParties) partyAcronymById[p.id] = p.acronym;

    let expectedChildCount = 0;
    let childTallies: ReconciliationTally[] = [];
    let missingCorroboratedPuCodes: string[] = [];

    if (input.collationLevel === "WARD") {
      const wardPus = await fetchAllPaged<{ id: string; pu_code: string }>(
        (from, to) =>
          admin
            .from("polling_units")
            .select("id, pu_code")
            .eq("ward_id", wardId!)
            .range(from, to)
      );
      expectedChildCount = wardPus.length;
      const wardPuIds = wardPus.map((p) => p.id);
      const puCodeById = new Map(wardPus.map((p) => [p.id, p.pu_code]));

      const rawOfficialPus = await fetchInBatches<{
        id: string;
        polling_unit_id: string;
        document_version: number;
        accredited_voters: number | null;
        total_valid_votes: number | null;
        rejected_votes: number | null;
        total_votes_cast: number | null;
      }>(wardPuIds, (chunk, from, to) =>
        admin
          .from("official_inec_results")
          .select(
            "id, polling_unit_id, document_version, accredited_voters, total_valid_votes, rejected_votes, total_votes_cast"
          )
          .eq("election_id", input.electionId)
          .in("polling_unit_id", chunk)
          .range(from, to)
      );

      // Deduplicate by max document_version per polling_unit_id
      const latestByPu = new Map<string, (typeof rawOfficialPus)[number]>();
      for (const row of rawOfficialPus) {
        const prev = latestByPu.get(row.polling_unit_id);
        if (!prev || row.document_version > prev.document_version) {
          latestByPu.set(row.polling_unit_id, row);
        }
      }

      const latestOfficialRows = [...latestByPu.values()];
      const officialIds = latestOfficialRows.map((r) => r.id);
      const childVotes = await fetchInBatches<{
        official_result_id: string;
        political_party_id: number;
        votes_numeric: number;
      }>(officialIds, (chunk, from, to) =>
        admin
          .from("party_vote_records")
          .select("official_result_id, political_party_id, votes_numeric")
          .in("official_result_id", chunk)
          .eq("source", "OFFICIAL_INEC")
          .range(from, to)
      );

      const votesByOfficialId = new Map<string, ReconciliationPartyVote[]>();
      for (const v of childVotes) {
        const list = votesByOfficialId.get(v.official_result_id) ?? [];
        list.push({ partyId: v.political_party_id, votes: v.votes_numeric });
        votesByOfficialId.set(v.official_result_id, list);
      }

      childTallies = latestOfficialRows.map((r) => ({
        accreditedVoters: r.accredited_voters,
        totalValidVotes: r.total_valid_votes,
        rejectedVotes: r.rejected_votes,
        totalVotesCast: r.total_votes_cast,
        partyVotes: votesByOfficialId.get(r.id) ?? [],
      }));

      // Check for PUs in this Ward with corroborated citizen evidence that are missing official INEC records
      const corroboratedInWard = await fetchInBatches<{ polling_unit_id: string }>(
        wardPuIds,
        (chunk, from, to) =>
          admin
            .from("v_polling_unit_verification")
            .select("polling_unit_id")
            .eq("election_id", input.electionId)
            .eq("state", "CORROBORATED_EVIDENCE")
            .in("polling_unit_id", chunk)
            .range(from, to)
      );
      missingCorroboratedPuCodes = corroboratedInWard
        .filter((r) => !latestByPu.has(r.polling_unit_id))
        .map((r) => puCodeById.get(r.polling_unit_id) ?? r.polling_unit_id);
    } else {
      const childLevel: CollationLevel =
        input.collationLevel === "LGA"
          ? "WARD"
          : input.collationLevel === "STATE"
          ? "LGA"
          : "STATE";

      if (input.collationLevel === "LGA") {
        const wards = await electoralRepo.getWardsLive(lgaId!);
        expectedChildCount = wards.length;
      } else if (input.collationLevel === "STATE") {
        const lgas = await electoralRepo.getLocalGovernmentsLive(stateId!);
        expectedChildCount = lgas.length;
      } else {
        const states = await electoralRepo.getStatesLive();
        expectedChildCount = states.length;
      }

      const rawChildren = await fetchAllPaged<{
        id: string;
        ward_id: number | null;
        local_government_id: number | null;
        state_id: number | null;
        document_version: number;
        accredited_voters: number | null;
        total_valid_votes: number | null;
        rejected_votes: number | null;
        total_votes_cast: number | null;
      }>((from, to) => {
        let q = admin
          .from("collation_records")
          .select(
            "id, ward_id, local_government_id, state_id, document_version, accredited_voters, total_valid_votes, rejected_votes, total_votes_cast"
          )
          .eq("election_id", input.electionId)
          .eq("collation_level", childLevel);
        if (input.collationLevel === "LGA") q = q.eq("local_government_id", lgaId!);
        else if (input.collationLevel === "STATE") q = q.eq("state_id", stateId!);
        return q.range(from, to);
      });

      const latestByChild = new Map<string, (typeof rawChildren)[number]>();
      for (const row of rawChildren) {
        const childKey =
          childLevel === "WARD"
            ? String(row.ward_id)
            : childLevel === "LGA"
            ? String(row.local_government_id)
            : String(row.state_id);
        const prev = latestByChild.get(childKey);
        if (!prev || row.document_version > prev.document_version) {
          latestByChild.set(childKey, row);
        }
      }

      const latestChildRows = [...latestByChild.values()];
      const childIds = latestChildRows.map((r) => r.id);
      const childVotes = await fetchInBatches<{
        collation_record_id: string;
        political_party_id: number;
        votes_numeric: number;
      }>(childIds, (chunk, from, to) =>
        admin
          .from("party_vote_records")
          .select("collation_record_id, political_party_id, votes_numeric")
          .in("collation_record_id", chunk)
          .eq("source", "OFFICIAL_COLLATION")
          .range(from, to)
      );

      const votesByColId = new Map<string, ReconciliationPartyVote[]>();
      for (const v of childVotes) {
        const list = votesByColId.get(v.collation_record_id) ?? [];
        list.push({ partyId: v.political_party_id, votes: v.votes_numeric });
        votesByColId.set(v.collation_record_id, list);
      }

      childTallies = latestChildRows.map((r) => ({
        accreditedVoters: r.accredited_voters,
        totalValidVotes: r.total_valid_votes,
        rejectedVotes: r.rejected_votes,
        totalVotesCast: r.total_votes_cast,
        partyVotes: votesByColId.get(r.id) ?? [],
      }));
    }

    const parentTally: ReconciliationTally = {
      accreditedVoters: input.accreditedVoters,
      totalValidVotes: input.totalValidVotes,
      rejectedVotes: input.rejectedVotes,
      totalVotesCast: input.totalVotesCast,
      partyVotes: input.partyVotes,
    };

    const rollup = reconcileCollationRollup({
      level: input.collationLevel,
      ingestedChildCount: childTallies.length,
      expectedChildCount,
      childOfficialTallies: childTallies,
      parentCollationTally: parentTally,
      partyAcronymById,
      missingCorroboratedPuCodes,
    });

    let discrepancyId: string | null = null;
    let discrepancyCode: string | null = null;

    if (rollup.hasDiscrepancy && rollup.primaryCategory) {
      const [{ data: elecRow }, states] = await Promise.all([
        admin
          .from("elections")
          .select("election_year")
          .eq("id", input.electionId)
          .maybeSingle(),
        electoralRepo.getStatesLive(),
      ]);
      const stateCode = stateId
        ? states.find((s) => s.id === stateId)?.inecCode ?? "00"
        : "NG";
      discrepancyCode = generateDiscrepancyCode(
        elecRow?.election_year ?? 2027,
        stateCode
      );

      const { data: discRow, error: discErr } = await admin
        .from("discrepancy_reports")
        .insert({
          discrepancy_code: discrepancyCode,
          election_id: input.electionId,
          comparison_level: input.collationLevel,
          polling_unit_id: null,
          ward_id: wardId,
          local_government_id: lgaId,
          state_id: stateId,
          official_inec_result_id: null,
          collation_record_id: colRow.id,
          discrepancy_category: rollup.primaryCategory,
          citizen_reported_figures: {
            basis: "CONSTITUENT_CHILD_OFFICIAL_SUM",
            coverageStatus: rollup.coverageStatus,
            ingestedChildCount: rollup.ingestedChildCount,
            expectedChildCount: rollup.expectedChildCount,
            missingCorroboratedPuCodes: rollup.missingCorroboratedPuCodes,
            ...rollup.childAggregateTally,
          },
          official_published_figures: {
            officialFormCode: colRow.official_form_code,
            documentVersion: nextVersion,
            sourceDocumentUrl: colRow.source_document_url,
            documentSha256: colRow.document_sha256,
            publishedAt: colRow.published_at,
            ...parentTally,
          },
          party_differences: {
            categories: rollup.categories,
            maxAbsolutePartyDelta: rollup.maxAbsolutePartyDelta,
            partyDifferences: rollup.partyDifferences,
            summaryDifferences: rollup.summaryDifferences,
          },
          supporting_document_ids: [],
          ai_explanation: rollup.factualSummary,
          human_review_status: "OPEN_FOR_REVIEW",
          investigation_history: [],
        })
        .select("id, discrepancy_code")
        .single();

      if (discErr) throw new Error(discErr.message);
      discrepancyId = discRow.id;
      discrepancyCode = discRow.discrepancy_code;

      await admin.from("audit_events").insert({
        actor_user_id: actorUserId,
        actor_type: "SYSTEM_RECONCILIATION",
        entity_table: "discrepancy_reports",
        entity_id: discRow.id,
        action: "COLLATION_DISCREPANCY_DETECTED",
        new_state: {
          discrepancyCode: discRow.discrepancy_code,
          comparisonLevel: input.collationLevel,
          primaryCategory: rollup.primaryCategory,
          coverageStatus: rollup.coverageStatus,
        },
        event_hash: "0".repeat(64),
      });
    }

    return {
      collationRecordId: colRow.id,
      documentVersion: nextVersion,
      rollup: {
        coverageStatus: rollup.coverageStatus,
        ingestedChildCount: rollup.ingestedChildCount,
        expectedChildCount: rollup.expectedChildCount,
        hasDiscrepancy: rollup.hasDiscrepancy,
        primaryCategory: rollup.primaryCategory,
        discrepancyId,
        discrepancyCode,
        factualSummary: rollup.factualSummary,
      },
    };
  },

  async listDiscrepancies(
    filters: DiscrepancyListFilters = {}
  ): Promise<HydratedDiscrepancyItem[]> {
    if (!isSupabaseServiceRoleConfigured()) return [];
    const admin = createSupabaseAdminClient();

    const limit = Math.min(Math.max(filters.limit ?? 100, 1), 250);
    let query = admin
      .from("discrepancy_reports")
      .select(
        "*, elections(title, election_year), states(name), local_governments(name), wards(name), polling_units(pu_code, name), official_inec_results(source_document_url, document_sha256, document_version), collation_records(source_document_url, document_sha256, document_version)"
      )
      .order("detected_at", { ascending: false })
      .limit(limit);

    if (filters.electionId && UUID_REGEX.test(filters.electionId)) {
      query = query.eq("election_id", filters.electionId);
    }
    if (filters.stateId && Number.isInteger(filters.stateId)) {
      query = query.eq("state_id", filters.stateId);
    }
    if (
      filters.level &&
      (DB_COMPARISON_LEVELS as readonly string[]).includes(filters.level)
    ) {
      query = query.eq("comparison_level", filters.level);
    }
    if (
      filters.status &&
      (DB_DISCREPANCY_REVIEW_STATUSES as readonly string[]).includes(
        filters.status
      )
    ) {
      query = query.eq("human_review_status", filters.status);
    }
    if (
      filters.category &&
      (DB_DISCREPANCY_CATEGORIES as readonly string[]).includes(filters.category)
    ) {
      query = query.eq("discrepancy_category", filters.category);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    return data.map((row) => hydrateDiscrepancyRow(row));
  },

  async getDiscrepancyByIdOrCode(
    idOrCode: string
  ): Promise<HydratedDiscrepancyItem | null> {
    if (!isSupabaseServiceRoleConfigured()) return null;
    const admin = createSupabaseAdminClient();

    const base = admin
      .from("discrepancy_reports")
      .select(
        "*, elections(title, election_year), states(name), local_governments(name), wards(name), polling_units(pu_code, name), official_inec_results(source_document_url, document_sha256, document_version), collation_records(source_document_url, document_sha256, document_version)"
      );

    const { data } = UUID_REGEX.test(idOrCode)
      ? await base.eq("id", idOrCode).maybeSingle()
      : await base.eq("discrepancy_code", idOrCode.trim().toUpperCase()).maybeSingle();

    if (!data) return null;
    return hydrateDiscrepancyRow(data);
  },

  async updateDiscrepancyStatus(
    idOrCode: string,
    actorUserId: string,
    actorRole: string,
    input: {
      status: DiscrepancyReviewStatus;
      note: string;
    }
  ): Promise<HydratedDiscrepancyItem> {
    if (!canInvestigateDiscrepancyRole(actorRole)) {
      throw new Error(
        "Forbidden: only INDEPENDENT_REVIEWER, AUDITOR, or ADMIN can update discrepancy review status."
      );
    }
    if (
      !(DB_DISCREPANCY_REVIEW_STATUSES as readonly string[]).includes(
        input.status
      )
    ) {
      throw new Error(`Invalid review status '${input.status}'.`);
    }
    const cleanNote = (input.note ?? "").trim();
    if (cleanNote.length < 20) {
      throw new Error(
        "A neutral factual rationale of at least 20 characters is required."
      );
    }
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Supabase service role not configured.");
    }

    const existing = await this.getDiscrepancyByIdOrCode(idOrCode);
    if (!existing) throw new Error("Discrepancy report not found.");

    const actorIdHash = crypto
      .createHash("sha256")
      .update(actorUserId)
      .digest("hex")
      .slice(0, 12);

    const nextEntry: InvestigationHistoryEntry = {
      timestamp: new Date().toISOString(),
      entryType: "STATUS_UPDATE",
      actorRoleLabel: actorRole,
      actorIdHash,
      previousStatus: existing.humanReviewStatus,
      nextStatus: input.status,
      note: cleanNote,
    };

    const nextHistory = [...existing.investigationHistory, nextEntry];

    const admin = createSupabaseAdminClient();
    const { error: updErr } = await admin
      .from("discrepancy_reports")
      .update({
        human_review_status: input.status,
        investigation_history: nextHistory,
      })
      .eq("id", existing.id);

    if (updErr) throw new Error(updErr.message);

    await admin.from("audit_events").insert({
      actor_user_id: actorUserId,
      actor_type: actorRole,
      entity_table: "discrepancy_reports",
      entity_id: existing.id,
      action: "DISCREPANCY_STATUS_UPDATED",
      previous_state: { humanReviewStatus: existing.humanReviewStatus },
      new_state: { humanReviewStatus: input.status, noteLength: cleanNote.length },
      event_hash: "0".repeat(64),
    });

    const refreshed = await this.getDiscrepancyByIdOrCode(existing.id);
    if (!refreshed) throw new Error("Failed to reload updated discrepancy.");
    return refreshed;
  },
};

function hydrateDiscrepancyRow(row: Record<string, unknown>): HydratedDiscrepancyItem {
  const elec = unwrapSingle(
    row.elections as { title?: string; election_year?: number } | null
  );
  const st = unwrapSingle(row.states as { name?: string } | null);
  const lg = unwrapSingle(row.local_governments as { name?: string } | null);
  const wd = unwrapSingle(row.wards as { name?: string } | null);
  const pu = unwrapSingle(
    row.polling_units as { pu_code?: string; name?: string } | null
  );
  const offPu = unwrapSingle(
    row.official_inec_results as {
      source_document_url?: string | null;
      document_sha256?: string | null;
      document_version?: number | null;
    } | null
  );
  const offCol = unwrapSingle(
    row.collation_records as {
      source_document_url?: string | null;
      document_sha256?: string | null;
      document_version?: number | null;
    } | null
  );

  const parsed = parsePartyDifferencesPayload(row.party_differences);
  const primaryCategory = row.discrepancy_category as DiscrepancyCategory;
  const categories =
    parsed.categories.length > 0 ? parsed.categories : [primaryCategory];

  return {
    id: String(row.id),
    discrepancyCode: String(row.discrepancy_code),
    electionId: String(row.election_id),
    electionTitle: elec?.title ?? "2027 Election",
    electionYear: elec?.election_year ?? 2027,
    comparisonLevel: row.comparison_level as ComparisonLevel,
    discrepancyCategory: primaryCategory,
    categories,
    humanReviewStatus: row.human_review_status as DiscrepancyReviewStatus,
    pollingUnitId: (row.polling_unit_id as string | null) ?? null,
    pollingUnitCode: pu?.pu_code ?? null,
    pollingUnitName: pu?.name ?? null,
    wardId: (row.ward_id as number | null) ?? null,
    wardName: wd?.name ?? null,
    localGovernmentId: (row.local_government_id as number | null) ?? null,
    lgaName: lg?.name ?? null,
    stateId: (row.state_id as number | null) ?? null,
    stateName: st?.name ?? null,
    officialInecResultId: (row.official_inec_result_id as string | null) ?? null,
    collationRecordId: (row.collation_record_id as string | null) ?? null,
    sourceDocumentUrl:
      offPu?.source_document_url ?? offCol?.source_document_url ?? null,
    documentSha256: offPu?.document_sha256 ?? offCol?.document_sha256 ?? null,
    documentVersion:
      offPu?.document_version ?? offCol?.document_version ?? null,
    maxAbsolutePartyDelta: parsed.maxAbsolutePartyDelta,
    citizenReportedFigures:
      (row.citizen_reported_figures as Record<string, unknown>) ?? {},
    officialPublishedFigures:
      (row.official_published_figures as Record<string, unknown>) ?? {},
    partyDifferences: parsed.partyDifferences,
    summaryDifferences: parsed.summaryDifferences,
    supportingDocumentIds: Array.isArray(row.supporting_document_ids)
      ? (row.supporting_document_ids as string[])
      : [],
    factualSummary: String(row.ai_explanation ?? ""),
    investigationHistory: Array.isArray(row.investigation_history)
      ? (row.investigation_history as InvestigationHistoryEntry[])
      : [],
    detectedAt: String(row.detected_at),
  };
}
