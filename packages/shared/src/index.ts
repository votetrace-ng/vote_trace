export type GeopoliticalZone =
  | "North Central"
  | "North East"
  | "North West"
  | "South East"
  | "South South"
  | "South West";

export type ElectionCategory =
  | "PRESIDENTIAL"
  | "GOVERNORSHIP"
  | "SENATORIAL"
  | "HOUSE_OF_REPS"
  | "STATE_HOUSE_OF_ASSEMBLY";

export type CandidacyStatus =
  | "PUBLISHED"
  | "WITHDRAWN"
  | "SUBSTITUTED"
  | "COURT_ORDERED"
  | "DISQUALIFIED";

export type PartyRegistrationStatus =
  | "REGISTERED"
  | "COURT_REINSTATED"
  | "DEREGISTERED_HISTORICAL";

export interface NigerianState {
  id: number;
  inecCode: string; // e.g. "24" for Lagos, "37" for FCT
  name: string;
  capital: string;
  geopoliticalZone: GeopoliticalZone;
  officialLgaCount: number;
  officialWardCount: number;
  officialPuCount: number;
  registeredVoters2023?: number;
}

export interface LocalGovernment {
  id: number;
  stateId: number;
  inecCode: string; // "SS-LL" e.g. "24-08"
  name: string;
  officialWardCount: number;
  officialPuCount: number;
}

export interface Constituency {
  id: number;
  stateId: number;
  category: Exclude<ElectionCategory, "PRESIDENTIAL" | "GOVERNORSHIP">;
  inecCode: string; // e.g. "SD/070/LA", "FC/210/LA"
  name: string;
}

export interface Ward {
  id: number;
  localGovernmentId: number;
  stateId: number;
  senatorialConstituencyId?: number;
  federalConstituencyId?: number;
  stateConstituencyId?: number;
  inecCode: string; // "SS-LL-WW" e.g. "24-08-05"
  name: string;
  officialPuCount: number;
}

export interface PollingUnit {
  id: string;
  stateId: number;
  localGovernmentId: number;
  wardId: number;
  puCode: string; // Canonical "24-08-05-012"
  legacyPuCode?: string; // Historical "24/08/05/012"
  name: string;
  addressDescription: string;
  registeredVoters: number;
  latitude?: number;
  longitude?: number;
  isActive: boolean;
  historicalBoundaryNotes?: string[];
}

export interface HydratedPollingUnit extends PollingUnit {
  stateName: string;
  lgaName: string;
  wardName: string;
}

export interface PoliticalParty {
  id: number;
  acronym: string;
  name: string;
  registrationStatus: PartyRegistrationStatus;
  logoUrl?: string;
  foundedYear?: number;
  officialWebsite?: string;
  headquarters?: string;
  nationalChairman?: string;
  historicalNotes?: string;
}

export interface FormSummaryFieldSpec {
  key:
    | "registered_voters"
    | "accredited_voters"
    | "ballot_papers_issued"
    | "unused_ballot_papers"
    | "spoiled_ballot_papers"
    | "rejected_votes"
    | "total_valid_votes"
    | "total_votes_cast";
  label: string;
  required: boolean;
  ec8aSerialLine: number;
}

export interface FormTemplateSchema {
  schemaVersion: "1.0";
  officialFormCode: "EC8A" | "EC8A(I)" | "EC8A(II)";
  category: ElectionCategory;
  paperColorBand: string;
  requiresWordsAndFiguresOnOcr: boolean;
  summaryFields: FormSummaryFieldSpec[];
  deterministicRules: Array<
    | "NON_NEGATIVE_INTEGERS"
    | "SUM_PARTY_VOTES_EQUALS_VALID"
    | "VALID_PLUS_REJECTED_EQUALS_TOTAL_CAST"
    | "TOTAL_CAST_LTE_ACCREDITED"
    | "ACCREDITED_LTE_REGISTERED"
  >;
}

export interface Election {
  id: string;
  electionYear: number;
  category: ElectionCategory;
  title: string;
  stateId: number | null;
  constituencyId: number | null;
  electionDate: string;
  officialFormCode: "EC8A" | "EC8A(I)" | "EC8A(II)";
  formTemplateSchema: FormTemplateSchema;
  status: "UPCOMING" | "ACTIVE" | "COMPLETED";
}

export interface Candidate {
  id: string;
  fullName: string;
  qualifications: string[];
  ageAtElection?: number;
  stateOfOrigin?: string;
}

export interface Candidacy {
  id: string;
  electionId: string;
  politicalPartyId: number;
  candidateId: string;
  deputyOrRunningMateId?: string;
  positionTitle: string;
  versionNumber: number;
  isCurrent: boolean;
  candidacyStatus: CandidacyStatus;
  sourceDocumentUrl: string;
  publicationDate: string;
  supersededById?: string;
  changeReason?: string;
}

export interface HydratedCandidacy extends Candidacy {
  candidate: Candidate;
  runningMate?: Candidate;
  party: PoliticalParty;
  electionTitle: string;
  electionCategory: ElectionCategory;
  stateName?: string;
  constituencyName?: string;
}

export interface NationalElectoralSummary {
  totalStatesAndFct: number;
  totalLocalGovernments: number;
  totalWards: number;
  totalPollingUnits: number;
  registeredPoliticalParties: number;
  senatorialDistricts: number;
  federalConstituencies: number;
  stateConstituencies: number;
}

/**
 * Normalizes official INEC polling-unit codes from slash/space/dot delimiters
 * (e.g. "24/08/05/012" or "24 08 05 012") to canonical hyphenated "24-08-05-012".
 */
export function normalizePuCode(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/[\/\.\s_]+/g, "-")
    .replace(/-+/g, "-");
}

export const EC8A_BASE_SUMMARY_FIELDS: FormSummaryFieldSpec[] = [
  {
    key: "registered_voters",
    label: "Number of Voters on the Register",
    required: false,
    ec8aSerialLine: 1,
  },
  {
    key: "accredited_voters",
    label: "Number of Accredited Voters (BVAS)",
    required: true,
    ec8aSerialLine: 2,
  },
  {
    key: "ballot_papers_issued",
    label: "Number of Ballot Papers Issued to Polling Unit",
    required: false,
    ec8aSerialLine: 3,
  },
  {
    key: "unused_ballot_papers",
    label: "Number of Unused Ballot Papers",
    required: false,
    ec8aSerialLine: 4,
  },
  {
    key: "spoiled_ballot_papers",
    label: "Number of Spoiled Ballot Papers",
    required: false,
    ec8aSerialLine: 5,
  },
  {
    key: "rejected_votes",
    label: "Number of Rejected Ballots",
    required: true,
    ec8aSerialLine: 6,
  },
  {
    key: "total_valid_votes",
    label: "Total Number of Valid Votes",
    required: true,
    ec8aSerialLine: 7,
  },
  {
    key: "total_votes_cast",
    label: "Total Number of Used Ballot Papers (Votes Cast)",
    required: true,
    ec8aSerialLine: 8,
  },
];

export function buildFormTemplate(
  category: ElectionCategory,
  officialFormCode: "EC8A" | "EC8A(I)" | "EC8A(II)",
  paperColorBand: string
): FormTemplateSchema {
  return {
    schemaVersion: "1.0",
    officialFormCode,
    category,
    paperColorBand,
    requiresWordsAndFiguresOnOcr: true,
    summaryFields: EC8A_BASE_SUMMARY_FIELDS,
    deterministicRules: [
      "NON_NEGATIVE_INTEGERS",
      "SUM_PARTY_VOTES_EQUALS_VALID",
      "VALID_PLUS_REJECTED_EQUALS_TOTAL_CAST",
      "TOTAL_CAST_LTE_ACCREDITED",
    ],
  };
}

// =========================================================
// PHASE 2: AUTHENTICATION, USER PROFILES & SAVED POLLING UNITS
// =========================================================

export type AuthProvider = "GOOGLE" | "EMAIL" | "PHONE";

export type UserRole =
  | "CITIZEN"
  | "VERIFIED_REPORTER"
  | "INDEPENDENT_REVIEWER"
  | "AUDITOR"
  | "ADMIN";

export type ReporterVerificationStatus =
  | "STANDARD"
  | "EMAIL_VERIFIED"
  | "PHONE_VERIFIED"
  | "ACCREDITED_OBSERVER";

export type LocationVerificationStatus =
  | "GPS_NEAR_POLLING_UNIT"
  | "GPS_CAPTURED_DISTANT"
  | "PERMISSION_UNAVAILABLE"
  | "NOT_APPLICABLE_DESKTOP";

export interface UserAccount {
  id: string;
  email: string | null;
  phone: string | null;
  authProvider: AuthProvider;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  reporterVerificationStatus: ReporterVerificationStatus;
  preferredLanguage: "en" | "ha" | "yo" | "ig" | "pcm";
  submissionCount: number;
  updatedAt: string;
}

export interface SavedPollingUnit {
  id: string;
  userId: string;
  pollingUnitId: string;
  label: string;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HydratedSavedPollingUnit extends SavedPollingUnit {
  pollingUnit: HydratedPollingUnit;
}

export interface AuthenticatedCitizen {
  user: UserAccount;
  profile: UserProfile;
  savedPollingUnits: HydratedSavedPollingUnit[];
  primaryPollingUnit: HydratedSavedPollingUnit | null;
}

export interface SubmissionHistoryItem {
  id: string;
  evidenceReferenceNo: string;
  electionTitle: string;
  pollingUnitCode: string;
  pollingUnitName: string;
  method: "MANUAL_ONLY" | "PHOTO_ONLY" | "COMBINED";
  status: string;
  serverReceivedAt: string;
}

export const LOCATION_CONSENT_VERSION = "2027.1-ndpa";

export const LOCATION_CONSENT_DISCLOSURE =
  "Optional supplementary evidence: if you grant location access, VoteTrace checks approximate distance to the selected polling unit. Raw coordinates are encrypted, never shown publicly, never treated as sole proof of presence, and automatically purged 90 days after the election. You can decline and still submit reports.";

/**
 * Great-circle Haversine distance in meters between two WGS84 coordinates.
 */
export function computeDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function classifyLocationProximity(
  distanceMeters: number | null | undefined
): LocationVerificationStatus {
  if (distanceMeters === null || distanceMeters === undefined || Number.isNaN(distanceMeters)) {
    return "PERMISSION_UNAVAILABLE";
  }
  return distanceMeters <= 500
    ? "GPS_NEAR_POLLING_UNIT"
    : "GPS_CAPTURED_DISTANT";
}

// =========================================================
// PHASE 3: ELECTION RESULT REPORTING ENGINE & VALIDATION
// =========================================================

export type SubmissionMethod = "MANUAL_ONLY" | "PHOTO_ONLY" | "COMBINED";

export {
  DB_SUBMISSION_STATUSES,
  DB_MANUAL_COMPARISON_STATUSES,
  DB_VERIFICATION_DECISIONS,
  DB_REVIEWER_ROLES,
  PHASH_DUPLICATE_THRESHOLD,
  hammingDistanceHex,
  canonicalPartyVoteSignature,
  talliesAgreeExactly,
  computeTallyDiff,
  evaluateVerificationRules,
  resolveTranscriptions,
  computePollingUnitConsensus,
  type DbSubmissionStatus,
  type ManualSheetComparisonStatus,
  type VerificationDecision,
  type ReviewerRole,
  type ReviewTaskType,
  type TranscriptionLegibility,
  type TallyVector,
  type BlindTranscriptionRecord,
  type RuleFlag,
  type AcceptedSheetReading,
  type TranscriptionResolutionResult,
  type ConsensusSubmissionInput,
  type ConsensusCluster,
  type ConsensusResult,
} from "./verification-rules";

export {
  DB_COLLATION_LEVELS,
  DB_COMPARISON_LEVELS,
  DB_DISCREPANCY_CATEGORIES,
  DB_DISCREPANCY_REVIEW_STATUSES,
  DISCREPANCY_CATEGORY_PRECEDENCE,
  formatSignedDelta,
  pickPrimaryCategory,
  reconcilePollingUnitRecord,
  reconcileCollationRollup,
  auditOfficialResultStandalone,
  type CollationLevel,
  type ComparisonLevel,
  type DiscrepancyCategory,
  type DiscrepancyReviewStatus,
  type ReconciliationPartyVote,
  type ReconciliationTally,
  type PartyDeltaEntry,
  type SummaryMetricField,
  type SummaryDeltaEntry,
  type PollingUnitReconciliationInput,
  type PollingUnitReconciliationResult,
  type CollationRollupReconciliationInput,
  type RollupCoverageStatus,
  type CollationRollupReconciliationResult,
  type WatchtowerAnomalyRuleCode,
  type StandaloneOfficialAnomalyFlag,
  type StandaloneOfficialAuditInput,
  type StandaloneOfficialAuditResult,
} from "./reconciliation-engine";

export {
  ASSISTANT_RESPONSE_STATUSES,
  ASSISTANT_TOOL_NAMES,
  MAX_ASSISTANT_QUERY_LENGTH,
  normalizePromptForGuardrails,
  classifyAssistantPrompt,
  buildCompletenessDisclaimer,
  buildRefusalResponse,
  type AssistantResponseStatus,
  type AssistantToolName,
  type AssistantCitation,
  type AssistantTableSpec,
  type AssistantChartBar,
  type AssistantChartSpec,
  type AssistantQueryResponse,
  type ExtractedQueryEntities,
  type PromptClassificationResult,
} from "./assistant-guardrails";

export {
  sha256HexFromBytes,
  sha256HexFromUtf8,
  hexToBytes,
  hashMerkleLeaf,
  hashMerkleNode,
  computeMerkleRoot,
  buildMerkleInclusionProof,
  verifyMerkleInclusionProof,
  buildRfc3161TimeStampReqDer,
  type MerkleProofStep,
  type MerkleInclusionProof,
} from "./merkle-integrity";

export {
  SUPPORTED_LOCALES,
  LOCALE_DISPLAY_NAMES,
  UI_TRANSLATIONS,
  isSupportedLocale,
  getTranslations,
  tf,
  type SupportedLocale,
  type CivicUiStrings,
} from "./i18n";

export {
  evaluateOperationalHealth,
  type OpsSeverity,
  type OpsActionType,
  type OpsTelemetrySnapshot,
  type OpsAlertItem,
  type OpsEvaluationResult,
} from "./ops-alerts";

export {
  PARTNER_ORG_TYPES,
  PARTNER_ORG_TYPE_LABELS,
  PARTNER_ORG_STATUSES,
  PARTNER_MEMBER_ROLES,
  PARTNER_API_SCOPES,
  REVIEWER_APP_STATUSES,
  REPORT_VISIBILITIES,
  REPORT_SCOPE_LEVELS,
  NON_PARTISAN_ATTESTATION_VERSION,
  NON_PARTISAN_ATTESTATION_TEXT,
  isValidPartnerApiKeyFormat,
  sanitizeScopes,
  evaluateReviewerEligibility,
  canonicalizeJson,
  computeReportSnapshotSha256,
  verifyReportSnapshot,
  escapeCsvCell,
  rowsToCsv,
  buildReportMandatoryDisclaimer,
  type PartnerOrgType,
  type PartnerOrgStatus,
  type PartnerMemberRole,
  type PartnerApiScope,
  type ReviewerAppStatus,
  type ReportVisibility,
  type ReportScopeLevel,
  type ReviewerEligibilityInput,
  type ReviewerEligibilityResult,
} from "./governance";

export {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_TICKET_STATUSES,
  SUPPORT_TICKET_PRIORITIES,
  ANNOUNCEMENT_SEVERITIES,
  GOVERNANCE_APPROVAL_ACTIONS,
  evaluateLastAdminGuard,
  evaluateDualAdminCosign,
  deriveDefaultTicketPriority,
  type SupportTicketCategory,
  type SupportTicketStatus,
  type SupportTicketPriority,
  type AnnouncementSeverity,
  type GovernanceApprovalAction,
  type LastAdminGuardInput,
} from "./admin-ops";

export type SubmissionStatus = import("./verification-rules").DbSubmissionStatus;

export interface PartyVoteInput {
  partyId: number;
  acronym: string;
  votes: number;
}

export interface ManualTallyInput {
  accreditedVoters: number | null;
  totalValidVotes: number | null;
  rejectedVotes: number | null;
  totalVotesCast: number | null;
  registeredVotersOnSheet?: number | null;
  partyVotes: PartyVoteInput[];
}

export interface TallyValidationIssue {
  code:
    | "NEGATIVE_OR_INVALID_NUMBER"
    | "REQUIRED_FIELD_MISSING"
    | "UNREGISTERED_PARTY_FOR_ELECTION"
    | "PARTY_SUM_MISMATCH"
    | "BALLOT_SUM_MISMATCH"
    | "OVER_VOTING_EXCEEDS_ACCREDITED";
  field: string;
  severity: "ERROR" | "WARNING";
  message: string;
}

export interface TallyValidationResult {
  isValid: boolean;
  partyVotesSum: number;
  errors: TallyValidationIssue[];
  warnings: TallyValidationIssue[];
}

export interface SubmissionDocumentRecord {
  id: string;
  submissionId: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  sha256Hash: string;
  storageKey: string;
  publicPreviewUrl: string | null;
  qualityWarnings: string[];
  uploadedAt: string;
}

export interface SubmissionReceipt {
  id: string;
  evidenceReferenceNo: string;
  publicShareSlug: string;
  electionId: string;
  electionTitle: string;
  electionCategory: ElectionCategory;
  pollingUnitId: string;
  pollingUnitCode: string;
  pollingUnitName: string;
  stateName: string;
  lgaName: string;
  wardName: string;
  usedSavedPollingUnit: boolean;
  method: SubmissionMethod;
  status: SubmissionStatus;
  locationStatus: LocationVerificationStatus;
  distanceToPuMeters: number | null;
  manualTally: ManualTallyInput | null;
  validationWarningsAcknowledged: boolean;
  validationWarnings: TallyValidationIssue[];
  documents: SubmissionDocumentRecord[];
  serverReceivedAt: string;
  userConfirmedAt: string | null;
}

function isValidNonNegativeInt(val: unknown): val is number {
  return (
    typeof val === "number" &&
    Number.isFinite(val) &&
    Number.isInteger(val) &&
    val >= 0
  );
}

/**
 * Deterministic non-destructive Form EC8A validator (Phase 3.3 & Rule 9).
 * Never mutates any user-entered number: hard errors block invalid syntax/negatives,
 * while mathematical inconsistencies on the sheet itself produce explicit warnings
 * that the citizen can either correct or confirm verbatim.
 */
export function validateManualTally(
  input: ManualTallyInput,
  participatingPartyIds?: number[]
): TallyValidationResult {
  const errors: TallyValidationIssue[] = [];
  const warnings: TallyValidationIssue[] = [];
  const allowedPartySet = participatingPartyIds
    ? new Set(participatingPartyIds)
    : null;

  const requiredSummaryFields: Array<{
    key: keyof ManualTallyInput;
    label: string;
  }> = [
    { key: "accreditedVoters", label: "Number of Accredited Voters" },
    { key: "totalValidVotes", label: "Total Valid Votes" },
    { key: "rejectedVotes", label: "Rejected Ballots" },
    { key: "totalVotesCast", label: "Total Votes Cast" },
  ];

  for (const field of requiredSummaryFields) {
    const val = input[field.key];
    if (val === null || val === undefined) {
      errors.push({
        code: "REQUIRED_FIELD_MISSING",
        field: String(field.key),
        severity: "ERROR",
        message: `${field.label} is required for manual or combined reporting.`,
      });
    } else if (!isValidNonNegativeInt(val)) {
      errors.push({
        code: "NEGATIVE_OR_INVALID_NUMBER",
        field: String(field.key),
        severity: "ERROR",
        message: `${field.label} must be a whole number (0 or greater).`,
      });
    }
  }

  let partyVotesSum = 0;
  for (const pv of input.partyVotes) {
    if (allowedPartySet && !allowedPartySet.has(pv.partyId)) {
      errors.push({
        code: "UNREGISTERED_PARTY_FOR_ELECTION",
        field: `party_${pv.partyId}`,
        severity: "ERROR",
        message: `Party ${pv.acronym} is not listed as participating in this election.`,
      });
    }
    if (!isValidNonNegativeInt(pv.votes)) {
      errors.push({
        code: "NEGATIVE_OR_INVALID_NUMBER",
        field: `party_${pv.partyId}`,
        severity: "ERROR",
        message: `Votes for ${pv.acronym} must be a whole number (0 or greater).`,
      });
    } else {
      partyVotesSum += pv.votes;
    }
  }

  if (errors.length === 0) {
    const validVotes = input.totalValidVotes!;
    const rejectedVotes = input.rejectedVotes!;
    const totalCast = input.totalVotesCast!;
    const accredited = input.accreditedVoters!;

    if (partyVotesSum !== validVotes) {
      warnings.push({
        code: "PARTY_SUM_MISMATCH",
        field: "totalValidVotes",
        severity: "WARNING",
        message: `Sum of party votes (${partyVotesSum.toLocaleString()}) does not equal Total Valid Votes (${validVotes.toLocaleString()}). Check your entry, or confirm if the official sheet itself shows this difference.`,
      });
    }

    if (validVotes + rejectedVotes !== totalCast) {
      warnings.push({
        code: "BALLOT_SUM_MISMATCH",
        field: "totalVotesCast",
        severity: "WARNING",
        message: `Total Valid Votes + Rejected Ballots (${(
          validVotes + rejectedVotes
        ).toLocaleString()}) does not equal Total Votes Cast (${totalCast.toLocaleString()}).`,
      });
    }

    if (totalCast > accredited) {
      warnings.push({
        code: "OVER_VOTING_EXCEEDS_ACCREDITED",
        field: "totalVotesCast",
        severity: "WARNING",
        message: `Total Votes Cast (${totalCast.toLocaleString()}) exceeds Recorded Accredited Voters (${accredited.toLocaleString()}). VoteTrace preserves this verbatim as potential over-voting evidence without altering your figures.`,
      });
    }
  }

  return {
    isValid: errors.length === 0,
    partyVotesSum,
    errors,
    warnings,
  };
}
