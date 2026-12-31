import crypto from "node:crypto";
import {
  buildReportMandatoryDisclaimer,
  computeReportSnapshotSha256,
  evaluateReviewerEligibility,
  NON_PARTISAN_ATTESTATION_VERSION,
  PARTNER_API_SCOPES,
  PARTNER_ORG_STATUSES,
  PARTNER_ORG_TYPES,
  REPORT_SCOPE_LEVELS,
  REPORT_VISIBILITIES,
  sanitizeScopes,
  type PartnerApiScope,
  type PartnerMemberRole,
  type PartnerOrgStatus,
  type PartnerOrgType,
  type ReportScopeLevel,
  type ReportVisibility,
  type ReviewerAppStatus,
  type UserRole,
} from "@votetrace/shared";
import {
  getEmailDomain,
  isEmailEligibleForPartnerInvite,
  isInstitutionalDomain,
} from "@/lib/partner-invite-utils";
import { opsRepo } from "@/lib/ops-repo";
import { reconciliationRepo } from "@/lib/reconciliation-repo";
import { resultsRepo } from "@/lib/results-repo";
import { securityIntegrityRepo } from "@/lib/security-integrity-repo";
import {
  createSupabaseAdminClient,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase-server";

export function canAccessAdminControlRoom(role: string): boolean {
  return role === "ADMIN" || role === "AUDITOR";
}

export function canMutateGovernance(role: string): boolean {
  return role === "ADMIN";
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function generateOrgCode(shortName: string): string {
  const clean = shortName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8) || "ORG";
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `ORG-2027-${clean}-${rand}`;
}

function generateReportCode(): string {
  const rand = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `RPT-2027-${rand}`;
}

function isMissingRelationError(err: { message?: string; code?: string } | null): boolean {
  if (!err) return false;
  const msg = (err.message ?? "").toLowerCase();
  return (
    err.code === "42P01" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache")
  );
}

export interface PartnerOrganizationRecord {
  id: string;
  orgCode: string;
  name: string;
  shortName: string;
  orgType: PartnerOrgType;
  countryCode: string;
  linkedPartyId: number | null;
  accreditationReference: string | null;
  officialContactEmail: string;
  websiteUrl: string | null;
  missionNotes: string | null;
  isPubliclyListed: boolean;
  status: PartnerOrgStatus;
  allowedScopes: PartnerApiScope[];
  rateLimitRpm: number;
  approvedAt: string | null;
  suspendedReason: string | null;
  createdAt: string;
}

export interface PartnerMemberRecord {
  id: string;
  organizationId: string;
  userId: string;
  displayName: string;
  email: string | null;
  memberRole: PartnerMemberRole;
  assignedStateIds: number[];
  status: "ACTIVE" | "REVOKED";
  acceptedAt: string;
}

export interface PartnerApiKeyRecord {
  id: string;
  organizationId: string;
  organizationName?: string;
  label: string;
  keyPrefix: string;
  scopes: PartnerApiScope[];
  rateLimitRpm: number;
  expiresAt: string | null;
  lastUsedAt: string | null;
  requestCount: number;
  revokedAt: string | null;
  revokedReason: string | null;
  createdAt: string;
}

export interface ReviewerApplicationRecord {
  id: string;
  userId: string;
  applicantName: string;
  applicantEmail: string | null;
  applicantCurrentRole: string;
  hasPartyConflict: boolean;
  organizationName: string | null;
  stateIds: number[];
  languages: string[];
  motivation: string;
  nonPartisanAttestation: boolean;
  attestationVersion: string;
  attestedAt: string;
  status: ReviewerAppStatus;
  decisionNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface SharedReportSummary {
  id: string;
  reportCode: string;
  organizationId: string | null;
  organizationName: string | null;
  electionId: string | null;
  title: string;
  scopeLevel: ReportScopeLevel;
  scopeLabel: string;
  snapshotSha256: string;
  checkpointCode: string | null;
  visibility: ReportVisibility;
  expiresAt: string | null;
  createdAt: string;
}

export interface VerifiableReportDetail extends SharedReportSummary {
  snapshotPayload: Record<string, unknown>;
}

export interface GovernanceAuditItem {
  id: number;
  actorType: string;
  entityTable: string;
  entityId: string;
  action: string;
  previousState: Record<string, unknown> | null;
  newState: Record<string, unknown> | null;
  eventHash: string;
  createdAt: string;
}

function mapOrgRow(row: Record<string, unknown>): PartnerOrganizationRecord {
  return {
    id: String(row.id),
    orgCode: String(row.org_code),
    name: String(row.name),
    shortName: String(row.short_name),
    orgType: row.org_type as PartnerOrgType,
    countryCode: String(row.country_code ?? "NG"),
    linkedPartyId: row.linked_party_id !== null && row.linked_party_id !== undefined
      ? Number(row.linked_party_id)
      : null,
    accreditationReference: row.accreditation_reference
      ? String(row.accreditation_reference)
      : null,
    officialContactEmail: String(row.official_contact_email ?? ""),
    websiteUrl: row.website_url ? String(row.website_url) : null,
    missionNotes: row.mission_notes ? String(row.mission_notes) : null,
    isPubliclyListed: Boolean(row.is_publicly_listed),
    status: row.status as PartnerOrgStatus,
    allowedScopes: sanitizeScopes(
      Array.isArray(row.allowed_scopes) ? row.allowed_scopes.map(String) : []
    ),
    rateLimitRpm: Number(row.rate_limit_rpm ?? 120),
    approvedAt: row.approved_at ? String(row.approved_at) : null,
    suspendedReason: row.suspended_reason ? String(row.suspended_reason) : null,
    createdAt: String(row.created_at),
  };
}

async function appendAuditEvent(params: {
  actorUserId?: string | null;
  actorType: string;
  entityTable: string;
  entityId: string;
  action: string;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
}) {
  if (!isSupabaseServiceRoleConfigured()) return;
  const admin = createSupabaseAdminClient();
  await admin.from("audit_events").insert({
    actor_user_id: params.actorUserId ?? null,
    actor_type: params.actorType,
    entity_table: params.entityTable,
    entity_id: params.entityId,
    action: params.action,
    previous_state: params.previousState ?? null,
    new_state: params.newState ?? null,
    event_hash: "0".repeat(64),
  });
}

async function getActiveOrgTypesForUser(userId: string): Promise<PartnerOrgType[]> {
  if (!isSupabaseServiceRoleConfigured()) return [];
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("partner_memberships")
    .select("partner_organizations(org_type, status)")
    .eq("user_id", userId)
    .eq("status", "ACTIVE");

  if (error || !data) return [];
  const types: PartnerOrgType[] = [];
  for (const row of data as Array<Record<string, unknown>>) {
    const org = row.partner_organizations as Record<string, unknown> | null;
    if (
      org &&
      (org.status === "ACCREDITED" || org.status === "PENDING_REVIEW") &&
      typeof org.org_type === "string"
    ) {
      types.push(org.org_type as PartnerOrgType);
    }
  }
  return types;
}

export const governanceRepo = {
  async syncUserRole(params: {
    targetUserId: string;
    newRole: UserRole;
    actorUserId: string;
    actorRole: string;
    action: string;
    reason?: string | null;
  }) {
    if (!canMutateGovernance(params.actorRole)) {
      throw new Error("Forbidden: ADMIN role required to change user roles.");
    }
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const admin = createSupabaseAdminClient();

    const { data: userRow, error: userErr } = await admin
      .from("users")
      .select("id, email, role")
      .eq("id", params.targetUserId)
      .single();
    if (userErr || !userRow) {
      throw new Error("Target user account not found.");
    }

    if (
      params.newRole === "INDEPENDENT_REVIEWER" ||
      params.newRole === "AUDITOR"
    ) {
      const orgTypes = await getActiveOrgTypesForUser(params.targetUserId);
      if (orgTypes.includes("POLITICAL_PARTY")) {
        throw new Error(
          "Conflict of interest: active POLITICAL_PARTY delegates cannot hold INDEPENDENT_REVIEWER or AUDITOR role."
        );
      }
    }

    const prevRole = String(userRow.role);
    const { error: patchErr } = await admin
      .from("users")
      .update({ role: params.newRole })
      .eq("id", params.targetUserId);
    if (patchErr) {
      throw new Error(`Failed updating public.users.role: ${patchErr.message}`);
    }

    const { error: authErr } = await admin.auth.admin.updateUserById(
      params.targetUserId,
      { app_metadata: { role: params.newRole } }
    );
    if (authErr) {
      throw new Error(
        `Updated public.users.role but failed syncing Auth JWT metadata: ${authErr.message}`
      );
    }

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "users",
      entityId: params.targetUserId,
      action: params.action,
      previousState: { role: prevRole },
      newState: { role: params.newRole, reason: params.reason ?? null },
    });

    return { userId: params.targetUserId, previousRole: prevRole, newRole: params.newRole };
  },

  async getAdminPulse(actorRole: string) {
    if (!canAccessAdminControlRoom(actorRole)) {
      throw new Error("Forbidden: ADMIN or AUDITOR role required.");
    }
    const [telemetry, overview, discrepancies] = await Promise.all([
      opsRepo.getCommandCentreTelemetry(actorRole),
      resultsRepo.getNationalOverview(),
      reconciliationRepo.listDiscrepancies({ limit: 12 }),
    ]);

    let migration0009Ready = true;
    let pendingReviewerApps = 0;
    let accreditedPartnersCount = 0;
    let pendingPartnersCount = 0;
    let activeApiKeysCount = 0;
    let totalReportsGenerated = 0;

    if (isSupabaseServiceRoleConfigured()) {
      const admin = createSupabaseAdminClient();
      const [revRes, accOrgRes, pendOrgRes, keysRes, rptRes] = await Promise.all([
        admin
          .from("reviewer_applications")
          .select("id", { count: "exact", head: true })
          .eq("status", "PENDING"),
        admin
          .from("partner_organizations")
          .select("id", { count: "exact", head: true })
          .eq("status", "ACCREDITED"),
        admin
          .from("partner_organizations")
          .select("id", { count: "exact", head: true })
          .eq("status", "PENDING_REVIEW"),
        admin
          .from("partner_api_keys")
          .select("id", { count: "exact", head: true })
          .is("revoked_at", null),
        admin
          .from("partner_shared_reports")
          .select("id", { count: "exact", head: true }),
      ]);

      if (isMissingRelationError(revRes.error) || isMissingRelationError(accOrgRes.error)) {
        migration0009Ready = false;
      } else {
        pendingReviewerApps = Number(revRes.count ?? 0);
        accreditedPartnersCount = Number(accOrgRes.count ?? 0);
        pendingPartnersCount = Number(pendOrgRes.count ?? 0);
        activeApiKeysCount = Number(keysRes.count ?? 0);
        totalReportsGenerated = Number(rptRes.count ?? 0);
      }
    }

    return {
      migration0009Ready,
      telemetry,
      governanceCounts: {
        pendingReviewerApps,
        accreditedPartnersCount,
        pendingPartnersCount,
        activeApiKeysCount,
        totalReportsGenerated,
      },
      recentSubmissions: overview.recentEvidence.slice(0, 20),
      recentDiscrepancies: discrepancies.slice(0, 10),
    };
  },

  async submitReviewerApplication(params: {
    userId: string;
    currentRole: string;
    organizationName?: string | null;
    stateIds?: number[];
    languages?: string[];
    motivation: string;
    nonPartisanAttestation: boolean;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const activeOrgTypes = await getActiveOrgTypesForUser(params.userId);
    const eligibility = evaluateReviewerEligibility({
      currentRole: params.currentRole,
      activeOrgTypes,
      nonPartisanAttestation: params.nonPartisanAttestation,
    });
    if (!eligibility.eligible) {
      throw new Error(eligibility.blockingReason ?? "Not eligible for reviewer accreditation.");
    }
    const motivation = params.motivation.trim();
    if (motivation.length < 20) {
      throw new Error("Please provide at least 20 characters describing your verification background.");
    }

    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin
      .from("reviewer_applications")
      .select("id, status")
      .eq("user_id", params.userId)
      .eq("status", "PENDING")
      .limit(1);
    if (existing && existing.length > 0) {
      throw new Error("You already have a pending Independent Reviewer application.");
    }

    const { data, error } = await admin
      .from("reviewer_applications")
      .insert({
        user_id: params.userId,
        organization_name: params.organizationName?.trim() || null,
        state_ids: (params.stateIds ?? []).filter((n) => Number.isInteger(n) && n > 0),
        languages:
          params.languages && params.languages.length > 0
            ? params.languages
            : ["en"],
        motivation,
        non_partisan_attestation: true,
        attestation_version: NON_PARTISAN_ATTESTATION_VERSION,
        status: "PENDING",
      })
      .select("id, status, created_at")
      .single();

    if (error) {
      if (isMissingRelationError(error)) {
        throw new Error("Migration 0009 has not been applied yet. Run pnpm db:migrate first.");
      }
      throw new Error(error.message);
    }

    await appendAuditEvent({
      actorUserId: params.userId,
      actorType: params.currentRole,
      entityTable: "reviewer_applications",
      entityId: String(data.id),
      action: "REVIEWER_APPLICATION_SUBMITTED",
      newState: {
        organizationName: params.organizationName?.trim() || null,
        attestationVersion: NON_PARTISAN_ATTESTATION_VERSION,
      },
    });

    return data;
  },

  async getMyReviewerApplication(userId: string) {
    if (!isSupabaseServiceRoleConfigured()) return null;
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("reviewer_applications")
      .select("id, organization_name, state_ids, languages, motivation, status, decision_notes, reviewed_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return {
      id: String(data.id),
      organizationName: data.organization_name ? String(data.organization_name) : null,
      stateIds: Array.isArray(data.state_ids) ? data.state_ids.map(Number) : [],
      languages: Array.isArray(data.languages) ? data.languages.map(String) : ["en"],
      motivation: String(data.motivation),
      status: data.status as ReviewerAppStatus,
      decisionNotes: data.decision_notes ? String(data.decision_notes) : null,
      reviewedAt: data.reviewed_at ? String(data.reviewed_at) : null,
      createdAt: String(data.created_at),
    };
  },

  async listReviewerApplications(actorRole: string): Promise<ReviewerApplicationRecord[]> {
    if (!canAccessAdminControlRoom(actorRole)) {
      throw new Error("Forbidden: ADMIN or AUDITOR role required.");
    }
    if (!isSupabaseServiceRoleConfigured()) return [];
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("reviewer_applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      if (isMissingRelationError(error)) return [];
      throw new Error(error.message);
    }

    const userIds = Array.from(new Set((data ?? []).map((r) => String(r.user_id))));
    const userMap = new Map<string, { email: string | null; role: string; displayName: string }>();
    const partyConflictSet = new Set<string>();

    if (userIds.length > 0) {
      const [usersRes, profilesRes, memRes] = await Promise.all([
        admin.from("users").select("id, email, role").in("id", userIds),
        admin.from("user_profiles").select("user_id, display_name").in("user_id", userIds),
        admin
          .from("partner_memberships")
          .select("user_id, partner_organizations(org_type, status)")
          .in("user_id", userIds)
          .eq("status", "ACTIVE"),
      ]);

      const nameMap = new Map<string, string>();
      for (const p of profilesRes.data ?? []) {
        nameMap.set(String(p.user_id), String(p.display_name));
      }
      for (const u of usersRes.data ?? []) {
        userMap.set(String(u.id), {
          email: u.email ? String(u.email) : null,
          role: String(u.role),
          displayName: nameMap.get(String(u.id)) ?? "Citizen",
        });
      }
      for (const m of (memRes.data ?? []) as Array<Record<string, unknown>>) {
        const org = m.partner_organizations as Record<string, unknown> | null;
        if (org && org.org_type === "POLITICAL_PARTY" && org.status !== "REVOKED") {
          partyConflictSet.add(String(m.user_id));
        }
      }
    }

    return (data ?? []).map((row) => {
      const u = userMap.get(String(row.user_id));
      return {
        id: String(row.id),
        userId: String(row.user_id),
        applicantName: u?.displayName ?? "Citizen",
        applicantEmail: u?.email ?? null,
        applicantCurrentRole: u?.role ?? "CITIZEN",
        hasPartyConflict: partyConflictSet.has(String(row.user_id)),
        organizationName: row.organization_name ? String(row.organization_name) : null,
        stateIds: Array.isArray(row.state_ids) ? row.state_ids.map(Number) : [],
        languages: Array.isArray(row.languages) ? row.languages.map(String) : ["en"],
        motivation: String(row.motivation),
        nonPartisanAttestation: Boolean(row.non_partisan_attestation),
        attestationVersion: String(row.attestation_version),
        attestedAt: String(row.attested_at),
        status: row.status as ReviewerAppStatus,
        decisionNotes: row.decision_notes ? String(row.decision_notes) : null,
        reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
        createdAt: String(row.created_at),
      };
    });
  },

  async decideReviewerApplication(params: {
    applicationId: string;
    decision: "APPROVED" | "REJECTED" | "REVOKED";
    decisionNotes?: string | null;
    actorUserId: string;
    actorRole: string;
  }) {
    if (!canMutateGovernance(params.actorRole)) {
      throw new Error("Forbidden: ADMIN role required.");
    }
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const admin = createSupabaseAdminClient();

    const { data: app, error: appErr } = await admin
      .from("reviewer_applications")
      .select("id, user_id, status")
      .eq("id", params.applicationId)
      .single();
    if (appErr || !app) {
      throw new Error("Reviewer application not found.");
    }

    const targetUserId = String(app.user_id);

    if (params.decision === "APPROVED") {
      await this.syncUserRole({
        targetUserId,
        newRole: "INDEPENDENT_REVIEWER",
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        action: "REVIEWER_APPROVED",
        reason: params.decisionNotes ?? "Approved via Super-Admin Control Room",
      });
    } else if (params.decision === "REVOKED") {
      await this.syncUserRole({
        targetUserId,
        newRole: "CITIZEN",
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        action: "REVIEWER_REVOKED",
        reason: params.decisionNotes ?? "Revoked via Super-Admin Control Room",
      });
    }

    const { error: updateErr } = await admin
      .from("reviewer_applications")
      .update({
        status: params.decision,
        reviewed_by: params.actorUserId,
        reviewed_at: new Date().toISOString(),
        decision_notes: params.decisionNotes?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.applicationId);

    if (updateErr) throw new Error(updateErr.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "reviewer_applications",
      entityId: params.applicationId,
      action: `REVIEWER_APPLICATION_${params.decision}`,
      previousState: { status: app.status },
      newState: { status: params.decision, notes: params.decisionNotes ?? null },
    });

    return { applicationId: params.applicationId, status: params.decision };
  },

  async listPublicAccreditedPartners(): Promise<
    Array<{
      orgCode: string;
      name: string;
      shortName: string;
      orgType: PartnerOrgType;
      countryCode: string;
      websiteUrl: string | null;
      logoUrl: string | null;
    }>
  > {
    if (!isSupabaseServiceRoleConfigured()) return [];
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("partner_organizations")
      .select("org_code, name, short_name, org_type, country_code, website_url, logo_url")
      .eq("status", "ACCREDITED")
      .eq("is_publicly_listed", true)
      .order("name", { ascending: true });

    if (error || !data) return [];
    return data.map((r) => ({
      orgCode: String(r.org_code),
      name: String(r.name),
      shortName: String(r.short_name),
      orgType: r.org_type as PartnerOrgType,
      countryCode: String(r.country_code ?? "NG"),
      websiteUrl: r.website_url ? String(r.website_url) : null,
      logoUrl: r.logo_url ? String(r.logo_url) : null,
    }));
  },

  async updatePartnerOrganizationLogo(params: {
    organizationId: string;
    logoUrl: string | null;
    actorUserId: string;
    actorRole: string;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const cleaned = params.logoUrl ? params.logoUrl.trim() : null;
    if (cleaned !== null) {
      const isSafeHttps = /^https:\/\/[^\s]{4,500}$/i.test(cleaned);
      const isSafeLocal = /^\/partners\/logos\/[a-zA-Z0-9._-]{3,120}$/.test(cleaned);
      if (!isSafeHttps && !isSafeLocal) {
        throw new Error(
          "Logo URL must be a valid https:// image link or an approved /partners/logos/ asset path."
        );
      }
    }

    const admin = createSupabaseAdminClient();
    if (!canMutateGovernance(params.actorRole)) {
      const { data: mem } = await admin
        .from("partner_memberships")
        .select("member_role, status")
        .eq("organization_id", params.organizationId)
        .eq("user_id", params.actorUserId)
        .eq("status", "ACTIVE")
        .maybeSingle();
      if (!mem || mem.member_role !== "ORG_ADMIN") {
        throw new Error("Forbidden: Organization Admin or Platform Admin required.");
      }
    }

    const { data, error } = await admin
      .from("partner_organizations")
      .update({ logo_url: cleaned })
      .eq("id", params.organizationId)
      .select("id, org_code, name, logo_url")
      .single();

    if (error) throw new Error(error.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "partner_organizations",
      entityId: String(data.id),
      action: "PARTNER_LOGO_UPDATED",
      newState: { orgCode: data.org_code, logoUrl: data.logo_url },
    });

    return {
      organizationId: String(data.id),
      orgCode: String(data.org_code),
      logoUrl: data.logo_url ? String(data.logo_url) : null,
    };
  },

  async requestPartnerAccreditation(params: {
    name: string;
    shortName: string;
    orgType: PartnerOrgType;
    countryCode?: string;
    linkedPartyId?: number | null;
    accreditationReference?: string | null;
    officialContactEmail: string;
    websiteUrl?: string | null;
    missionNotes?: string | null;
    isPubliclyListed?: boolean;
    actorUserId?: string | null;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    if (!PARTNER_ORG_TYPES.includes(params.orgType)) {
      throw new Error("Invalid organization type.");
    }
    if (params.orgType === "POLITICAL_PARTY" && !params.linkedPartyId) {
      throw new Error("Political Party organizations must select their registered INEC party.");
    }
    if (params.orgType !== "POLITICAL_PARTY" && params.linkedPartyId) {
      throw new Error("Only POLITICAL_PARTY organizations may link a political party ID.");
    }
    const email = params.officialContactEmail.trim().toLowerCase();
    if (!email.includes("@")) {
      throw new Error("A valid official contact email is required.");
    }

    const admin = createSupabaseAdminClient();
    const orgCode = generateOrgCode(params.shortName);
    const { data, error } = await admin
      .from("partner_organizations")
      .insert({
        org_code: orgCode,
        name: params.name.trim(),
        short_name: params.shortName.trim(),
        org_type: params.orgType,
        country_code: (params.countryCode || "NG").trim().toUpperCase().slice(0, 2),
        linked_party_id: params.orgType === "POLITICAL_PARTY" ? params.linkedPartyId : null,
        accreditation_reference: params.accreditationReference?.trim() || null,
        official_contact_email: email,
        website_url: params.websiteUrl?.trim() || null,
        mission_notes: params.missionNotes?.trim() || null,
        is_publicly_listed: Boolean(params.isPubliclyListed),
        status: "PENDING_REVIEW",
      })
      .select("*")
      .single();

    if (error) {
      if (isMissingRelationError(error)) {
        throw new Error("Migration 0009 has not been applied yet. Run pnpm db:migrate first.");
      }
      throw new Error(error.message);
    }

    await appendAuditEvent({
      actorUserId: params.actorUserId ?? null,
      actorType: params.actorUserId ? "CITIZEN" : "PUBLIC",
      entityTable: "partner_organizations",
      entityId: String(data.id),
      action: "PARTNER_ACCREDITATION_REQUESTED",
      newState: {
        orgCode,
        name: params.name.trim(),
        orgType: params.orgType,
        isPubliclyListed: Boolean(params.isPubliclyListed),
      },
    });

    return mapOrgRow(data as Record<string, unknown>);
  },

  async adminListPartnerOrgs(actorRole: string): Promise<PartnerOrganizationRecord[]> {
    if (!canAccessAdminControlRoom(actorRole)) {
      throw new Error("Forbidden: ADMIN or AUDITOR role required.");
    }
    if (!isSupabaseServiceRoleConfigured()) return [];
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("partner_organizations")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      if (isMissingRelationError(error)) return [];
      throw new Error(error.message);
    }
    return (data ?? []).map((row) => mapOrgRow(row as Record<string, unknown>));
  },

  async adminCreatePartnerOrg(params: {
    actorUserId: string;
    actorRole: string;
    name: string;
    shortName: string;
    orgType: PartnerOrgType;
    countryCode?: string;
    linkedPartyId?: number | null;
    accreditationReference?: string | null;
    officialContactEmail: string;
    websiteUrl?: string | null;
    missionNotes?: string | null;
    isPubliclyListed?: boolean;
    rateLimitRpm?: number;
    allowedScopes?: string[];
  }) {
    if (!canMutateGovernance(params.actorRole)) {
      throw new Error("Forbidden: ADMIN role required.");
    }
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    if (params.orgType === "POLITICAL_PARTY" && !params.linkedPartyId) {
      throw new Error("POLITICAL_PARTY organizations require a linked registered party.");
    }

    const admin = createSupabaseAdminClient();
    const orgCode = generateOrgCode(params.shortName);
    const scopes =
      params.allowedScopes && params.allowedScopes.length > 0
        ? sanitizeScopes(params.allowedScopes)
        : [...PARTNER_API_SCOPES];
    const rpm = Math.max(10, Math.min(2000, Number(params.rateLimitRpm ?? 120)));

    const { data, error } = await admin
      .from("partner_organizations")
      .insert({
        org_code: orgCode,
        name: params.name.trim(),
        short_name: params.shortName.trim(),
        org_type: params.orgType,
        country_code: (params.countryCode || "NG").trim().toUpperCase().slice(0, 2),
        linked_party_id: params.orgType === "POLITICAL_PARTY" ? params.linkedPartyId : null,
        accreditation_reference: params.accreditationReference?.trim() || null,
        official_contact_email: params.officialContactEmail.trim().toLowerCase(),
        website_url: params.websiteUrl?.trim() || null,
        mission_notes: params.missionNotes?.trim() || null,
        is_publicly_listed: Boolean(params.isPubliclyListed),
        status: "ACCREDITED",
        allowed_scopes: scopes,
        rate_limit_rpm: rpm,
        approved_by: params.actorUserId,
        approved_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "partner_organizations",
      entityId: String(data.id),
      action: "PARTNER_ACCREDITED",
      newState: {
        orgCode,
        name: params.name.trim(),
        orgType: params.orgType,
        rateLimitRpm: rpm,
      },
    });

    return mapOrgRow(data as Record<string, unknown>);
  },

  async adminUpdatePartnerOrg(params: {
    orgId: string;
    actorUserId: string;
    actorRole: string;
    status?: PartnerOrgStatus;
    isPubliclyListed?: boolean;
    rateLimitRpm?: number;
    allowedScopes?: string[];
    suspendedReason?: string | null;
  }) {
    if (!canMutateGovernance(params.actorRole)) {
      throw new Error("Forbidden: ADMIN role required.");
    }
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const admin = createSupabaseAdminClient();
    const { data: existing, error: exErr } = await admin
      .from("partner_organizations")
      .select("*")
      .eq("id", params.orgId)
      .single();
    if (exErr || !existing) throw new Error("Partner organization not found.");

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (params.status && PARTNER_ORG_STATUSES.includes(params.status)) {
      patch.status = params.status;
      if (params.status === "ACCREDITED") {
        patch.approved_by = params.actorUserId;
        patch.approved_at = new Date().toISOString();
        patch.suspended_reason = null;
      } else if (params.status === "SUSPENDED" || params.status === "REVOKED") {
        patch.suspended_reason = params.suspendedReason?.trim() || "Governance action";
      }
    }
    if (typeof params.isPubliclyListed === "boolean") {
      patch.is_publicly_listed = params.isPubliclyListed;
    }
    if (typeof params.rateLimitRpm === "number") {
      patch.rate_limit_rpm = Math.max(10, Math.min(2000, Math.round(params.rateLimitRpm)));
    }
    if (Array.isArray(params.allowedScopes)) {
      patch.allowed_scopes = sanitizeScopes(params.allowedScopes);
    }

    const { data: updated, error: upErr } = await admin
      .from("partner_organizations")
      .update(patch)
      .eq("id", params.orgId)
      .select("*")
      .single();
    if (upErr) throw new Error(upErr.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "partner_organizations",
      entityId: params.orgId,
      action:
        params.status === "ACCREDITED"
          ? "PARTNER_ACCREDITED"
          : params.status === "SUSPENDED"
          ? "PARTNER_SUSPENDED"
          : params.status === "REVOKED"
          ? "PARTNER_REVOKED"
          : "PARTNER_UPDATED",
      previousState: {
        status: existing.status,
        isPubliclyListed: existing.is_publicly_listed,
        rateLimitRpm: existing.rate_limit_rpm,
      },
      newState: patch,
    });

    return mapOrgRow(updated as Record<string, unknown>);
  },

  async createPartnerInvitation(params: {
    organizationId: string;
    invitedEmail: string;
    memberRole: PartnerMemberRole;
    assignedStateIds?: number[];
    actorUserId: string;
    actorRole: string;
    expiresInDays?: number;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const admin = createSupabaseAdminClient();

    // Verify caller is either platform ADMIN or ORG_ADMIN of this org
    if (!canMutateGovernance(params.actorRole)) {
      const { data: mem } = await admin
        .from("partner_memberships")
        .select("member_role, status")
        .eq("organization_id", params.organizationId)
        .eq("user_id", params.actorUserId)
        .eq("status", "ACTIVE")
        .maybeSingle();
      if (!mem || mem.member_role !== "ORG_ADMIN") {
        throw new Error("Forbidden: Organization Admin or Platform Admin required.");
      }
    }

    const email = params.invitedEmail.trim().toLowerCase();
    if (!email.includes("@")) {
      throw new Error("Valid invitee email is required.");
    }

    const rawToken = crypto.randomBytes(32).toString("base64url");
    const tokenHash = sha256Hex(rawToken);
    const days = Math.max(1, Math.min(30, Number(params.expiresInDays ?? 7)));
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await admin
      .from("partner_invitations")
      .insert({
        organization_id: params.organizationId,
        invited_email: email,
        member_role: params.memberRole,
        assigned_state_ids: (params.assignedStateIds ?? []).filter(
          (n) => Number.isInteger(n) && n > 0
        ),
        token_hash: tokenHash,
        invited_by: params.actorUserId,
        expires_at: expiresAt,
      })
      .select("id, organization_id, invited_email, member_role, expires_at")
      .single();

    if (error) throw new Error(error.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "partner_invitations",
      entityId: String(data.id),
      action: "PARTNER_INVITATION_CREATED",
      newState: {
        organizationId: params.organizationId,
        memberRole: params.memberRole,
        expiresAt,
      },
    });

    return {
      invitationId: String(data.id),
      organizationId: String(data.organization_id),
      invitedEmail: email,
      memberRole: params.memberRole,
      expiresAt,
      inviteToken: rawToken,
      invitePath: `/partners/invite/${rawToken}`,
    };
  },

  async previewPartnerInvitation(rawToken: string) {
    if (!isSupabaseServiceRoleConfigured()) return null;
    const admin = createSupabaseAdminClient();
    const tokenHash = sha256Hex(rawToken.trim());
    const { data, error } = await admin
      .from("partner_invitations")
      .select(
        "id, invited_email, member_role, expires_at, accepted_at, revoked_at, partner_organizations(id, org_code, name, short_name, org_type, status)"
      )
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (error || !data) return null;
    const org = data.partner_organizations as unknown as Record<string, unknown> | null;
    const expired = new Date(String(data.expires_at)).getTime() < Date.now();

    return {
      invitationId: String(data.id),
      invitedEmail: String(data.invited_email),
      memberRole: data.member_role as PartnerMemberRole,
      expiresAt: String(data.expires_at),
      isExpired: expired,
      isAccepted: Boolean(data.accepted_at),
      isRevoked: Boolean(data.revoked_at),
      organization: org
        ? {
            id: String(org.id),
            orgCode: String(org.org_code),
            name: String(org.name),
            shortName: String(org.short_name),
            orgType: org.org_type as PartnerOrgType,
            status: org.status as PartnerOrgStatus,
          }
        : null,
    };
  },

  async acceptPartnerInvitation(params: {
    rawToken: string;
    userId: string;
    userEmail: string | null;
    userRole: string;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const admin = createSupabaseAdminClient();
    const tokenHash = sha256Hex(params.rawToken.trim());

    const { data: inv, error: invErr } = await admin
      .from("partner_invitations")
      .select(
        "id, organization_id, invited_email, member_role, assigned_state_ids, expires_at, accepted_at, revoked_at, partner_organizations(id, org_type, status, name, is_publicly_listed)"
      )
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (invErr || !inv) {
      throw new Error("Invitation link is invalid or not found.");
    }
    if (inv.revoked_at) throw new Error("This invitation has been revoked.");
    if (inv.accepted_at) throw new Error("This invitation has already been redeemed.");
    if (new Date(String(inv.expires_at)).getTime() < Date.now()) {
      throw new Error("This invitation link has expired.");
    }

    const org = inv.partner_organizations as unknown as Record<string, unknown> | null;
    if (!org || org.status !== "ACCREDITED") {
      throw new Error("This organization is not currently accredited.");
    }
    if (
      !params.userEmail ||
      !isEmailEligibleForPartnerInvite(params.userEmail, String(inv.invited_email))
    ) {
      const domain = getEmailDomain(String(inv.invited_email));
      if (domain && isInstitutionalDomain(String(inv.invited_email))) {
        throw new Error(
          `This invitation was issued for ${inv.invited_email} (or a verified @${domain} address). Sign in with a matching work email to accept.`
        );
      }
      throw new Error(
        `This invitation was issued for ${inv.invited_email}. Sign in with that email address to accept.`
      );
    }

    if (
      org.org_type === "POLITICAL_PARTY" &&
      (params.userRole === "INDEPENDENT_REVIEWER" || params.userRole === "AUDITOR")
    ) {
      throw new Error(
        "Conflict of interest: accounts holding INDEPENDENT_REVIEWER or AUDITOR privileges cannot join a Political Party organization."
      );
    }

    const { error: memErr } = await admin.from("partner_memberships").upsert(
      {
        organization_id: inv.organization_id,
        user_id: params.userId,
        member_role: inv.member_role,
        assigned_state_ids: inv.assigned_state_ids ?? [],
        status: "ACTIVE",
        accepted_at: new Date().toISOString(),
        revoked_at: null,
      },
      { onConflict: "organization_id,user_id" }
    );
    if (memErr) throw new Error(memErr.message);

    await admin
      .from("partner_invitations")
      .update({
        accepted_by_user_id: params.userId,
        accepted_at: new Date().toISOString(),
      })
      .eq("id", inv.id);

    let autoListed = false;
    if (org.is_publicly_listed !== true) {
      const { error: listErr } = await admin
        .from("partner_organizations")
        .update({ is_publicly_listed: true })
        .eq("id", inv.organization_id)
        .eq("status", "ACCREDITED");
      if (!listErr) {
        autoListed = true;
      }
    }

    await appendAuditEvent({
      actorUserId: params.userId,
      actorType: params.userRole,
      entityTable: "partner_memberships",
      entityId: String(inv.organization_id),
      action: "PARTNER_INVITATION_ACCEPTED",
      newState: {
        organizationId: inv.organization_id,
        memberRole: inv.member_role,
        autoPubliclyListed: autoListed,
      },
    });

    return {
      organizationId: String(inv.organization_id),
      organizationName: String(org.name),
      memberRole: inv.member_role as PartnerMemberRole,
    };
  },

  async getPartnerWorkspaceForUser(userId: string) {
    if (!isSupabaseServiceRoleConfigured()) {
      return { memberships: [], activeOrg: null, members: [], apiKeys: [], reports: [] };
    }
    const admin = createSupabaseAdminClient();
    const { data: memRows, error: memErr } = await admin
      .from("partner_memberships")
      .select("id, organization_id, member_role, assigned_state_ids, status, accepted_at, partner_organizations(*)")
      .eq("user_id", userId)
      .eq("status", "ACTIVE")
      .order("accepted_at", { ascending: false });

    if (memErr) {
      if (isMissingRelationError(memErr)) {
        return { memberships: [], activeOrg: null, members: [], apiKeys: [], reports: [] };
      }
      throw new Error(memErr.message);
    }

    const activeRow = (memRows ?? []).find((r) => {
      const o = r.partner_organizations as unknown as Record<string, unknown> | null;
      return o && o.status === "ACCREDITED";
    });

    if (!activeRow) {
      return { memberships: [], activeOrg: null, members: [], apiKeys: [], reports: [] };
    }

    const orgRaw = activeRow.partner_organizations as unknown as Record<string, unknown>;
    const activeOrg = mapOrgRow(orgRaw);
    const myMemberRole = activeRow.member_role as PartnerMemberRole;
    const myAssignedStateIds = Array.isArray(activeRow.assigned_state_ids)
      ? activeRow.assigned_state_ids.map(Number)
      : [];

    const [orgMembersRes, keysRes, reportsRes] = await Promise.all([
      admin
        .from("partner_memberships")
        .select("id, organization_id, user_id, member_role, assigned_state_ids, status, accepted_at")
        .eq("organization_id", activeOrg.id)
        .order("accepted_at", { ascending: false }),
      myMemberRole === "ORG_ADMIN"
        ? admin
            .from("partner_api_keys")
            .select("id, organization_id, label, key_prefix, scopes, rate_limit_rpm, expires_at, last_used_at, request_count, revoked_at, revoked_reason, created_at")
            .eq("organization_id", activeOrg.id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      admin
        .from("partner_shared_reports")
        .select("id, report_code, organization_id, election_id, title, scope_level, scope_label, snapshot_sha256, checkpoint_code, visibility, expires_at, created_at")
        .eq("organization_id", activeOrg.id)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    const memberUserIds = Array.from(
      new Set((orgMembersRes.data ?? []).map((m) => String(m.user_id)))
    );
    const memberProfiles = new Map<string, { displayName: string; email: string | null }>();
    if (memberUserIds.length > 0) {
      const [uRes, pRes] = await Promise.all([
        admin.from("users").select("id, email").in("id", memberUserIds),
        admin.from("user_profiles").select("user_id, display_name").in("user_id", memberUserIds),
      ]);
      const pMap = new Map<string, string>();
      for (const p of pRes.data ?? []) pMap.set(String(p.user_id), String(p.display_name));
      for (const u of uRes.data ?? []) {
        memberProfiles.set(String(u.id), {
          displayName: pMap.get(String(u.id)) ?? "Delegate",
          email: u.email ? String(u.email) : null,
        });
      }
    }

    const members: PartnerMemberRecord[] = (orgMembersRes.data ?? []).map((m) => {
      const info = memberProfiles.get(String(m.user_id));
      return {
        id: String(m.id),
        organizationId: String(m.organization_id),
        userId: String(m.user_id),
        displayName: info?.displayName ?? "Delegate",
        email: info?.email ?? null,
        memberRole: m.member_role as PartnerMemberRole,
        assignedStateIds: Array.isArray(m.assigned_state_ids)
          ? m.assigned_state_ids.map(Number)
          : [],
        status: m.status as "ACTIVE" | "REVOKED",
        acceptedAt: String(m.accepted_at),
      };
    });

    const apiKeys: PartnerApiKeyRecord[] = (keysRes.data ?? []).map((k) => ({
      id: String(k.id),
      organizationId: String(k.organization_id),
      label: String(k.label),
      keyPrefix: String(k.key_prefix),
      scopes: sanitizeScopes(Array.isArray(k.scopes) ? k.scopes.map(String) : []),
      rateLimitRpm: Number(k.rate_limit_rpm ?? 120),
      expiresAt: k.expires_at ? String(k.expires_at) : null,
      lastUsedAt: k.last_used_at ? String(k.last_used_at) : null,
      requestCount: Number(k.request_count ?? 0),
      revokedAt: k.revoked_at ? String(k.revoked_at) : null,
      revokedReason: k.revoked_reason ? String(k.revoked_reason) : null,
      createdAt: String(k.created_at),
    }));

    const reports: SharedReportSummary[] = (reportsRes.data ?? []).map((r) => ({
      id: String(r.id),
      reportCode: String(r.report_code),
      organizationId: r.organization_id ? String(r.organization_id) : null,
      organizationName: activeOrg.name,
      electionId: r.election_id ? String(r.election_id) : null,
      title: String(r.title),
      scopeLevel: r.scope_level as ReportScopeLevel,
      scopeLabel: String(r.scope_label),
      snapshotSha256: String(r.snapshot_sha256),
      checkpointCode: r.checkpoint_code ? String(r.checkpoint_code) : null,
      visibility: r.visibility as ReportVisibility,
      expiresAt: r.expires_at ? String(r.expires_at) : null,
      createdAt: String(r.created_at),
    }));

    return {
      myMemberRole,
      myAssignedStateIds,
      activeOrg,
      members,
      apiKeys,
      reports,
    };
  },

  async revokePartnerMember(params: {
    organizationId: string;
    targetUserId: string;
    actorUserId: string;
    actorRole: string;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const admin = createSupabaseAdminClient();
    if (!canMutateGovernance(params.actorRole)) {
      const { data: mem } = await admin
        .from("partner_memberships")
        .select("member_role")
        .eq("organization_id", params.organizationId)
        .eq("user_id", params.actorUserId)
        .eq("status", "ACTIVE")
        .maybeSingle();
      if (!mem || mem.member_role !== "ORG_ADMIN") {
        throw new Error("Forbidden: Organization Admin required.");
      }
    }

    const { error } = await admin
      .from("partner_memberships")
      .update({ status: "REVOKED", revoked_at: new Date().toISOString() })
      .eq("organization_id", params.organizationId)
      .eq("user_id", params.targetUserId);
    if (error) throw new Error(error.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "partner_memberships",
      entityId: params.targetUserId,
      action: "PARTNER_MEMBER_REVOKED",
      newState: { organizationId: params.organizationId },
    });
  },

  async issuePartnerApiKey(params: {
    organizationId: string;
    label: string;
    scopes: string[];
    expiresInDays?: number | null;
    actorUserId: string;
    actorRole: string;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const admin = createSupabaseAdminClient();
    const { data: org, error: orgErr } = await admin
      .from("partner_organizations")
      .select("id, status, allowed_scopes, rate_limit_rpm")
      .eq("id", params.organizationId)
      .single();
    if (orgErr || !org) throw new Error("Organization not found.");
    if (org.status !== "ACCREDITED") {
      throw new Error("Organization must be ACCREDITED to issue API keys.");
    }

    if (!canMutateGovernance(params.actorRole)) {
      const { data: mem } = await admin
        .from("partner_memberships")
        .select("member_role")
        .eq("organization_id", params.organizationId)
        .eq("user_id", params.actorUserId)
        .eq("status", "ACTIVE")
        .maybeSingle();
      if (!mem || mem.member_role !== "ORG_ADMIN") {
        throw new Error("Forbidden: Organization Admin or Platform Admin required.");
      }
    }

    const orgAllowed = Array.isArray(org.allowed_scopes)
      ? org.allowed_scopes.map(String)
      : [...PARTNER_API_SCOPES];
    const scopes = sanitizeScopes(params.scopes, orgAllowed);
    if (scopes.length === 0) {
      throw new Error("Select at least one permitted read-only scope.");
    }

    const prefixId = crypto.randomBytes(4).toString("hex");
    const secret = crypto.randomBytes(32).toString("base64url");
    const plaintextKey = `vtn_live_${prefixId}_${secret}`;
    const keyPrefix = `vtn_live_${prefixId}`;
    const keyHash = sha256Hex(plaintextKey);

    const expiresAt =
      params.expiresInDays && params.expiresInDays > 0
        ? new Date(Date.now() + params.expiresInDays * 24 * 60 * 60 * 1000).toISOString()
        : null;

    const { data, error } = await admin
      .from("partner_api_keys")
      .insert({
        organization_id: params.organizationId,
        label: params.label.trim().slice(0, 120) || "Situation Room Key",
        key_prefix: keyPrefix,
        key_hash: keyHash,
        scopes,
        rate_limit_rpm: Number(org.rate_limit_rpm ?? 120),
        created_by: params.actorUserId,
        expires_at: expiresAt,
      })
      .select("id, label, key_prefix, scopes, rate_limit_rpm, expires_at, created_at")
      .single();

    if (error) throw new Error(error.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "partner_api_keys",
      entityId: String(data.id),
      action: "API_KEY_ISSUED",
      newState: {
        organizationId: params.organizationId,
        keyPrefix,
        scopes,
      },
    });

    return {
      id: String(data.id),
      label: String(data.label),
      keyPrefix,
      plaintextKey,
      scopes,
      rateLimitRpm: Number(data.rate_limit_rpm),
      expiresAt,
      createdAt: String(data.created_at),
    };
  },

  async revokePartnerApiKey(params: {
    keyId: string;
    reason?: string | null;
    actorUserId: string;
    actorRole: string;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    const admin = createSupabaseAdminClient();
    const { data: keyRow, error: keyErr } = await admin
      .from("partner_api_keys")
      .select("id, organization_id, key_prefix, revoked_at")
      .eq("id", params.keyId)
      .single();
    if (keyErr || !keyRow) throw new Error("API key not found.");

    if (!canMutateGovernance(params.actorRole)) {
      const { data: mem } = await admin
        .from("partner_memberships")
        .select("member_role")
        .eq("organization_id", keyRow.organization_id)
        .eq("user_id", params.actorUserId)
        .eq("status", "ACTIVE")
        .maybeSingle();
      if (!mem || mem.member_role !== "ORG_ADMIN") {
        throw new Error("Forbidden: Organization Admin or Platform Admin required.");
      }
    }

    const { error } = await admin
      .from("partner_api_keys")
      .update({
        revoked_at: new Date().toISOString(),
        revoked_by: params.actorUserId,
        revoked_reason: params.reason?.trim() || "Revoked by administrator",
      })
      .eq("id", params.keyId);
    if (error) throw new Error(error.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "partner_api_keys",
      entityId: params.keyId,
      action: "API_KEY_REVOKED",
      newState: {
        keyPrefix: keyRow.key_prefix,
        reason: params.reason?.trim() || "Revoked by administrator",
      },
    });
  },

  async adminListAllApiKeys(actorRole: string): Promise<PartnerApiKeyRecord[]> {
    if (!canAccessAdminControlRoom(actorRole)) {
      throw new Error("Forbidden: ADMIN or AUDITOR role required.");
    }
    if (!isSupabaseServiceRoleConfigured()) return [];
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("partner_api_keys")
      .select("*, partner_organizations(name)")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      if (isMissingRelationError(error)) return [];
      throw new Error(error.message);
    }

    return (data ?? []).map((k) => {
      const org = k.partner_organizations as unknown as Record<string, unknown> | null;
      return {
        id: String(k.id),
        organizationId: String(k.organization_id),
        organizationName: org ? String(org.name) : undefined,
        label: String(k.label),
        keyPrefix: String(k.key_prefix),
        scopes: sanitizeScopes(Array.isArray(k.scopes) ? k.scopes.map(String) : []),
        rateLimitRpm: Number(k.rate_limit_rpm ?? 120),
        expiresAt: k.expires_at ? String(k.expires_at) : null,
        lastUsedAt: k.last_used_at ? String(k.last_used_at) : null,
        requestCount: Number(k.request_count ?? 0),
        revokedAt: k.revoked_at ? String(k.revoked_at) : null,
        revokedReason: k.revoked_reason ? String(k.revoked_reason) : null,
        createdAt: String(k.created_at),
      };
    });
  },

  async generatePartnerReport(params: {
    organizationId: string | null;
    actorUserId: string;
    actorRole: string;
    title: string;
    electionId?: string | null;
    scopeLevel: ReportScopeLevel;
    stateId?: number | null;
    visibility: ReportVisibility;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Live Supabase service role configuration required.");
    }
    if (!REPORT_SCOPE_LEVELS.includes(params.scopeLevel)) {
      throw new Error("Invalid report scope level.");
    }
    if (!REPORT_VISIBILITIES.includes(params.visibility)) {
      throw new Error("Invalid report visibility.");
    }

    const admin = createSupabaseAdminClient();
    const generatedAt = new Date().toISOString();

    const [overview, discrepancies, checkpoints] = await Promise.all([
      resultsRepo.getNationalOverview(params.electionId ?? undefined),
      reconciliationRepo.listDiscrepancies({
        electionId: params.electionId ?? undefined,
        stateId: params.stateId ?? undefined,
        limit: 100,
      }),
      securityIntegrityRepo.listCheckpoints(1),
    ]);

    let scopeLabel = "Nigeria Nationwide (36 States + FCT)";
    let stateBreakdown = null;
    if (params.scopeLevel === "STATE" && params.stateId) {
      stateBreakdown = await resultsRepo.getStateBreakdown(
        params.stateId,
        params.electionId ?? undefined
      );
      if (stateBreakdown) {
        scopeLabel = `${stateBreakdown.state.name} State (${stateBreakdown.state.geopoliticalZone})`;
      }
    }

    const latestCheckpoint = checkpoints[0] ?? null;

    const snapshotPayload: Record<string, unknown> = {
      schemaVersion: "2027.1-observation-briefing",
      generatedAt,
      disclaimer: buildReportMandatoryDisclaimer(generatedAt),
      electionId: params.electionId ?? null,
      scopeLevel: params.scopeLevel,
      scopeLabel,
      merkleAnchor: latestCheckpoint
        ? {
            checkpointCode: latestCheckpoint.checkpointCode,
            merkleRoot: latestCheckpoint.merkleRoot,
            rfc3161Status: latestCheckpoint.rfc3161Status,
            externalAnchorStatus: latestCheckpoint.externalAnchorStatus,
            createdAt: latestCheckpoint.createdAt,
          }
        : null,
      nationalSummary: {
        totalPollingUnits: overview.totalPollingUnits,
        reportingPollingUnits: overview.reportingPollingUnits,
        coveragePct: overview.coveragePct,
        totalSubmissions: overview.totalSubmissions,
        corroboratedPollingUnits: overview.corroboratedPollingUnits,
        underVerificationPollingUnits: overview.underVerificationPollingUnits,
        conflictingPollingUnits: overview.conflictingPollingUnits,
      },
      stateCoverage: params.stateId
        ? overview.states.filter((s) => s.stateId === params.stateId)
        : overview.states,
      lgaBreakdown: stateBreakdown ? stateBreakdown.lgas : [],
      discrepanciesSummary: {
        totalListed: discrepancies.length,
        items: discrepancies.map((d) => ({
          discrepancyCode: d.discrepancyCode,
          comparisonLevel: d.comparisonLevel,
          category: d.discrepancyCategory,
          humanReviewStatus: d.humanReviewStatus,
          stateName: d.stateName,
          lgaName: d.lgaName,
          pollingUnitCode: d.pollingUnitCode,
          maxPartyDelta: d.maxAbsolutePartyDelta,
          createdAt: d.detectedAt,
        })),
      },
    };

    const snapshotSha256 = computeReportSnapshotSha256(snapshotPayload);
    const reportCode = generateReportCode();

    let shareToken: string | null = null;
    let shareTokenHash: string | null = null;
    if (params.visibility === "TOKEN_LINK") {
      shareToken = crypto.randomBytes(24).toString("base64url");
      shareTokenHash = sha256Hex(shareToken);
    }

    const { data, error } = await admin
      .from("partner_shared_reports")
      .insert({
        report_code: reportCode,
        organization_id: params.organizationId,
        created_by_user_id: params.actorUserId,
        election_id: params.electionId ?? null,
        title: params.title.trim().slice(0, 180) || "2027 Election Observation Briefing",
        scope_level: params.scopeLevel,
        scope_label: scopeLabel,
        snapshot_payload: snapshotPayload,
        snapshot_sha256: snapshotSha256,
        checkpoint_code: latestCheckpoint?.checkpointCode ?? null,
        visibility: params.visibility,
        share_token_hash: shareTokenHash,
      })
      .select("id, report_code, created_at")
      .single();

    if (error) throw new Error(error.message);

    await appendAuditEvent({
      actorUserId: params.actorUserId,
      actorType: params.actorRole,
      entityTable: "partner_shared_reports",
      entityId: String(data.id),
      action: "REPORT_PUBLISHED",
      newState: {
        reportCode,
        scopeLevel: params.scopeLevel,
        visibility: params.visibility,
        snapshotSha256,
      },
    });

    const sharePath = shareToken
      ? `/reports/${reportCode}?token=${encodeURIComponent(shareToken)}`
      : `/reports/${reportCode}`;

    return {
      id: String(data.id),
      reportCode,
      snapshotSha256,
      checkpointCode: latestCheckpoint?.checkpointCode ?? null,
      visibility: params.visibility,
      sharePath,
      createdAt: String(data.created_at),
    };
  },

  async getVerifiableReport(params: {
    reportCode: string;
    shareToken?: string | null;
    viewerUserId?: string | null;
    viewerRole?: string | null;
  }): Promise<VerifiableReportDetail | null> {
    if (!isSupabaseServiceRoleConfigured()) return null;
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("partner_shared_reports")
      .select("*, partner_organizations(name)")
      .eq("report_code", params.reportCode.trim().toUpperCase())
      .maybeSingle();

    if (error || !data) return null;

    if (data.expires_at && new Date(String(data.expires_at)).getTime() < Date.now()) {
      return null;
    }

    const visibility = data.visibility as ReportVisibility;
    let authorized = visibility === "PUBLIC";

    if (!authorized && params.viewerRole && canAccessAdminControlRoom(params.viewerRole)) {
      authorized = true;
    }

    if (!authorized && visibility === "TOKEN_LINK" && params.shareToken && data.share_token_hash) {
      const providedHash = sha256Hex(params.shareToken.trim());
      if (
        providedHash.length === String(data.share_token_hash).length &&
        crypto.timingSafeEqual(
          Buffer.from(providedHash, "utf8"),
          Buffer.from(String(data.share_token_hash), "utf8")
        )
      ) {
        authorized = true;
      }
    }

    if (!authorized && params.viewerUserId && data.organization_id) {
      const { data: mem } = await admin
        .from("partner_memberships")
        .select("id")
        .eq("organization_id", data.organization_id)
        .eq("user_id", params.viewerUserId)
        .eq("status", "ACTIVE")
        .maybeSingle();
      if (mem) authorized = true;
    }

    if (!authorized) {
      throw new Error("FORBIDDEN_REPORT");
    }

    const org = data.partner_organizations as unknown as Record<string, unknown> | null;
    return {
      id: String(data.id),
      reportCode: String(data.report_code),
      organizationId: data.organization_id ? String(data.organization_id) : null,
      organizationName: org ? String(org.name) : "VoteTrace Nigeria Governance",
      electionId: data.election_id ? String(data.election_id) : null,
      title: String(data.title),
      scopeLevel: data.scope_level as ReportScopeLevel,
      scopeLabel: String(data.scope_label),
      snapshotSha256: String(data.snapshot_sha256),
      checkpointCode: data.checkpoint_code ? String(data.checkpoint_code) : null,
      visibility,
      expiresAt: data.expires_at ? String(data.expires_at) : null,
      createdAt: String(data.created_at),
      snapshotPayload: (data.snapshot_payload ?? {}) as Record<string, unknown>,
    };
  },

  async listGovernanceAuditEvents(
    actorRole: string,
    limit = 60
  ): Promise<GovernanceAuditItem[]> {
    if (!canAccessAdminControlRoom(actorRole)) {
      throw new Error("Forbidden: ADMIN or AUDITOR role required.");
    }
    if (!isSupabaseServiceRoleConfigured()) return [];
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("audit_events")
      .select("id, actor_type, entity_table, entity_id, action, previous_state, new_state, event_hash, created_at")
      .order("id", { ascending: false })
      .limit(Math.max(1, Math.min(200, limit)));

    if (error || !data) return [];
    return data.map((row) => ({
      id: Number(row.id),
      actorType: String(row.actor_type),
      entityTable: String(row.entity_table),
      entityId: String(row.entity_id),
      action: String(row.action),
      previousState: (row.previous_state ?? null) as Record<string, unknown> | null,
      newState: (row.new_state ?? null) as Record<string, unknown> | null,
      eventHash: String(row.event_hash),
      createdAt: String(row.created_at),
    }));
  },
};
