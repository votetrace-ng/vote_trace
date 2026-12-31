"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Building2,
  Copy,
  Download,
  FileCheck2,
  Globe2,
  KeyRound,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  PARTNER_API_SCOPES,
  PARTNER_MEMBER_ROLES,
  PARTNER_ORG_TYPE_LABELS,
  PARTNER_ORG_TYPES,
  type PartnerMemberRole,
  type PartnerOrgType,
  type ReportScopeLevel,
  type ReportVisibility,
} from "@votetrace/shared";
import type {
  PartnerApiKeyRecord,
  PartnerMemberRecord,
  PartnerOrganizationRecord,
  SharedReportSummary,
} from "@/lib/governance-repo";
import type { StateCoverageRollup } from "@/lib/results-repo";

interface PartnerPortalClientProps {
  isAuthenticated: boolean;
  userRole: string | null;
  workspace: {
    myMemberRole?: PartnerMemberRole;
    myAssignedStateIds?: number[];
    activeOrg: PartnerOrganizationRecord | null;
    members: PartnerMemberRecord[];
    apiKeys: PartnerApiKeyRecord[];
    reports: SharedReportSummary[];
  } | null;
  publicPartners: Array<{
    orgCode: string;
    name: string;
    shortName: string;
    orgType: PartnerOrgType;
    countryCode: string;
    websiteUrl: string | null;
    logoUrl?: string | null;
  }>;
  states: Array<{ id: number; name: string; geopoliticalZone: string }>;
  parties: Array<{ id: number; acronym: string; name: string }>;
  elections: Array<{ id: string; title: string; category: string }>;
  nationalCoverage: StateCoverageRollup[];
}

export function PartnerPortalClient({
  isAuthenticated,
  userRole,
  workspace,
  publicPartners,
  states,
  parties,
  elections,
  nationalCoverage,
}: PartnerPortalClientProps) {
  const activeOrg = workspace?.activeOrg ?? null;
  const isOrgAdmin =
    workspace?.myMemberRole === "ORG_ADMIN" || userRole === "ADMIN";

  // Public accreditation request form
  const [reqName, setReqName] = useState("");
  const [reqShortName, setReqShortName] = useState("");
  const [reqType, setReqType] = useState<PartnerOrgType>("INTL_OBSERVER_MISSION");
  const [reqCountry, setReqCountry] = useState("NG");
  const [reqPartyId, setReqPartyId] = useState("");
  const [reqEmail, setReqEmail] = useState("");
  const [reqAccredRef, setReqAccredRef] = useState("");
  const [reqNotes, setReqNotes] = useState("");
  const [reqPublicList, setReqPublicList] = useState(false);
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqResult, setReqResult] = useState<string | null>(null);
  const [reqError, setReqError] = useState<string | null>(null);

  // Authenticated workspace state
  const [reports, setReports] = useState(workspace?.reports ?? []);
  const [apiKeys, setApiKeys] = useState(workspace?.apiKeys ?? []);
  const [members, setMembers] = useState(workspace?.members ?? []);
  const [watchStateFilter, setWatchStateFilter] = useState<string>("");

  // Briefing generator
  const [rptTitle, setRptTitle] = useState("2027 Election Observation Briefing");
  const [rptElectionId, setRptElectionId] = useState(elections[0]?.id ?? "");
  const [rptScopeLevel, setRptScopeLevel] = useState<ReportScopeLevel>("NATIONAL");
  const [rptStateId, setRptStateId] = useState("");
  const [rptVisibility, setRptVisibility] = useState<ReportVisibility>("TOKEN_LINK");
  const [creatingReport, setCreatingReport] = useState(false);
  const [lastReportLink, setLastReportLink] = useState<string | null>(null);

  // API key issuance
  const [keyLabel, setKeyLabel] = useState("Situation Room Live Feed");
  const [newPlaintextKey, setNewPlaintextKey] = useState<string | null>(null);
  const [issuingKey, setIssuingKey] = useState(false);

  // Delegation invite
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<PartnerMemberRole>("OBSERVER_ANALYST");
  const [newInviteUrl, setNewInviteUrl] = useState<string | null>(null);

  const [wsNotice, setWsNotice] = useState<string | null>(null);
  const [wsError, setWsError] = useState<string | null>(null);
  const [logoInput, setLogoInput] = useState("");
  const [savingLogo, setSavingLogo] = useState(false);

  async function handleSaveOrgLogo(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrg) return;
    setSavingLogo(true);
    setWsError(null);
    setWsNotice(null);
    try {
      const res = await fetch("/api/v1/partner/organization/logo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.id,
          logoUrl: logoInput.trim() || null,
        }),
      });
      const j = await res.json();
      if (!res.ok || !j?.ok) {
        setWsError(j?.error || "Unable to update organization logo.");
      } else {
        setWsNotice(
          "Organization logo saved! It is now featured on the VoteTrace Nigeria homepage and partner directory."
        );
      }
    } catch {
      setWsError("Network error while saving logo.");
    } finally {
      setSavingLogo(false);
    }
  }

  async function handleAccreditationRequest(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReq(true);
    setReqError(null);
    setReqResult(null);
    const res = await fetch("/api/v1/partner/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: reqName,
        shortName: reqShortName,
        orgType: reqType,
        countryCode: reqCountry,
        linkedPartyId: reqType === "POLITICAL_PARTY" ? Number(reqPartyId) : null,
        officialContactEmail: reqEmail,
        accreditationReference: reqAccredRef || null,
        missionNotes: reqNotes || null,
        isPubliclyListed: reqPublicList,
      }),
    });
    const json = await res.json();
    setSubmittingReq(false);
    if (!res.ok) {
      setReqError(json.error ?? "Failed submitting accreditation request.");
      return;
    }
    setReqResult(
      `Accreditation request logged (${json.data.orgCode}). A VoteTrace Governance Administrator will verify credentials and issue your single-use ORG_ADMIN onboarding link.`
    );
    setReqName("");
    setReqShortName("");
    setReqEmail("");
    setReqAccredRef("");
    setReqNotes("");
  }

  async function handleGenerateReport(e: React.FormEvent) {
    e.preventDefault();
    setCreatingReport(true);
    setWsError(null);
    setWsNotice(null);
    const res = await fetch("/api/v1/partner/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: rptTitle,
        electionId: rptElectionId || null,
        scopeLevel: rptScopeLevel,
        stateId: rptScopeLevel === "STATE" && rptStateId ? Number(rptStateId) : null,
        visibility: rptVisibility,
      }),
    });
    const json = await res.json();
    setCreatingReport(false);
    if (!res.ok) {
      setWsError(json.error ?? "Failed generating verifiable briefing.");
      return;
    }
    const url = `${window.location.origin}${json.data.sharePath}`;
    setLastReportLink(url);
    setWsNotice(`Sealed briefing ${json.data.reportCode} with SHA-256 ${json.data.snapshotSha256.slice(0, 16)}...`);
    const listRes = await fetch("/api/v1/partner/reports");
    if (listRes.ok) setReports((await listRes.json()).data);
  }

  async function handleIssueApiKey(e: React.FormEvent) {
    e.preventDefault();
    setIssuingKey(true);
    setWsError(null);
    setWsNotice(null);
    const res = await fetch("/api/v1/partner/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: keyLabel,
        scopes: [...PARTNER_API_SCOPES],
      }),
    });
    const json = await res.json();
    setIssuingKey(false);
    if (!res.ok) {
      setWsError(json.error ?? "Failed issuing API key.");
      return;
    }
    setNewPlaintextKey(json.data.plaintextKey);
    setWsNotice("Scoped read-only API key generated. Copy it now; plaintext is never stored.");
    const listRes = await fetch("/api/v1/partner/api-keys");
    if (listRes.ok) setApiKeys((await listRes.json()).data);
  }

  async function handleRevokeKey(id: string) {
    const res = await fetch(`/api/v1/partner/api-keys/${id}`, { method: "DELETE" });
    if (res.ok) {
      setApiKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, revokedAt: new Date().toISOString() } : k))
      );
      setWsNotice("API key revoked.");
    }
  }

  async function handleInviteDelegate(e: React.FormEvent) {
    e.preventDefault();
    setWsError(null);
    const res = await fetch("/api/v1/partner/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invitedEmail: inviteEmail,
        memberRole: inviteRole,
        expiresInDays: 7,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setWsError(json.error ?? "Failed creating delegation invite.");
      return;
    }
    setNewInviteUrl(`${window.location.origin}${json.data.invitePath}`);
    setInviteEmail("");
    setWsNotice("Single-use delegate invitation generated.");
  }

  async function handleRevokeMember(userId: string) {
    const res = await fetch(`/api/v1/partner/members/${userId}`, { method: "DELETE" });
    if (res.ok) {
      setMembers((prev) =>
        prev.map((m) => (m.userId === userId ? { ...m, status: "REVOKED" } : m))
      );
      setWsNotice("Delegate membership revoked.");
    }
  }

  const filteredCoverage = watchStateFilter
    ? nationalCoverage.filter((s) => String(s.stateId) === watchStateFilter)
    : nationalCoverage.slice(0, 12);

  return (
    <div className="space-y-10">
      {/* Equal-Access Neutrality Charter Banner */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-feature border border-vt-frame bg-white p-5">
          <Scale className="h-5 w-5 text-vt-green" />
          <h2 className="mt-3 font-sans text-sm font-bold text-vt-white">
            Equal-Access Data Parity
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-vt-muted">
            International missions, domestic CSOs, accredited media, and all
            registered political parties receive the exact same verified, zero-PII
            dataset at the exact same timestamp.
          </p>
        </div>
        <div className="rounded-feature border border-vt-frame bg-white p-5">
          <ShieldCheck className="h-5 w-5 text-vt-green" />
          <h2 className="mt-3 font-sans text-sm font-bold text-vt-white">
            Non-Partisan Verification Firewall
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-vt-muted">
            Political party delegations can observe live coverage, export CSV/JSON
            feeds, and share signed reports, but are structurally blocked from
            adjudicating Form EC8A sheets.
          </p>
        </div>
        <div className="rounded-feature border border-vt-frame bg-white p-5">
          <FileCheck2 className="h-5 w-5 text-vt-green" />
          <h2 className="mt-3 font-sans text-sm font-bold text-vt-white">
            SHA-256 &amp; Merkle Verifiable Briefings
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-vt-muted">
            Every Situation-Room Briefing is sealed with a canonical SHA-256 hash
            and pinned to an RFC 3161 Merkle checkpoint so recipients can verify
            authenticity offline or in-browser.
          </p>
        </div>
      </section>

      {/* AUTHENTICATED ACCREDITED PARTNER WORKSPACE */}
      {activeOrg && (
        <div className="space-y-8 rounded-feature border-2 border-vt-green/40 bg-vt-slate/30 p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-vt-frame pb-4">
            <div>
              <span className="vt-mono-label text-vt-green">
                ACCREDITED SITUATION ROOM | {PARTNER_ORG_TYPE_LABELS[activeOrg.orgType]}
              </span>
              <h2 className="mt-1 font-display text-3xl uppercase text-vt-white">
                {activeOrg.name}
              </h2>
              <p className="mt-1 font-mono text-xs text-vt-secondary">
                Code: {activeOrg.orgCode} | Your Role: {workspace?.myMemberRole} |
                Rate Limit: {activeOrg.rateLimitRpm} RPM
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/api/v1/partner/exports/coverage?format=csv"
                className="vt-btn-outline inline-flex items-center gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                COVERAGE CSV
              </a>
              <a
                href="/api/v1/partner/exports/discrepancies?format=csv"
                className="vt-btn-outline inline-flex items-center gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                DISCREPANCIES CSV
              </a>
            </div>
          </div>

          {wsNotice && (
            <div className="rounded-feature border border-vt-green bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
              {wsNotice}
            </div>
          )}
          {wsError && (
            <div className="rounded-feature border border-red-400 bg-red-50 px-4 py-3 text-sm text-red-900">
              {wsError}
            </div>
          )}

          {workspace?.myMemberRole === "ORG_ADMIN" && (
            <form
              onSubmit={handleSaveOrgLogo}
              className="flex flex-col gap-2.5 rounded-ledger border border-vt-frame bg-white p-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-[1.2px] text-vt-green">
                  Official Organization Logo URL (Featured on Homepage)
                </label>
                <input
                  type="url"
                  value={logoInput}
                  onChange={(e) => setLogoInput(e.target.value)}
                  placeholder="https://your-organization.org/logo.png"
                  className="mt-1.5 w-full rounded-ledger border border-vt-frame bg-vt-slate/40 px-3 py-2 font-mono text-xs text-vt-white focus:border-vt-green focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingLogo}
                className="vt-btn-primary whitespace-nowrap text-xs disabled:opacity-60"
              >
                {savingLogo ? "SAVING LOGO..." : "SAVE HOMEPAGE LOGO"}
              </button>
            </form>
          )}

          {/* 1. Mission Watchlist + Briefing Builder */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-feature border border-vt-frame bg-white p-5 lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="vt-mono-label text-vt-green">
                  Geographic Coverage Watchlist
                </h3>
                <select
                  value={watchStateFilter}
                  onChange={(e) => setWatchStateFilter(e.target.value)}
                  className="vt-input vt-select text-xs"
                >
                  <option value="">Top 12 States Snapshot</option>
                  {states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.geopoliticalZone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-vt-frame font-mono uppercase text-vt-secondary">
                      <th className="py-2 pr-3">State</th>
                      <th className="py-2 pr-3">PUs</th>
                      <th className="py-2 pr-3">Reporting</th>
                      <th className="py-2 pr-3">Corroborated</th>
                      <th className="py-2">Conflicts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-vt-frame/60 tabular-nums">
                    {filteredCoverage.map((s) => (
                      <tr key={s.stateId}>
                        <td className="py-2 pr-3 font-medium text-vt-white">
                          {s.name}
                        </td>
                        <td className="py-2 pr-3 text-vt-muted">
                          {s.officialPuCount.toLocaleString()}
                        </td>
                        <td className="py-2 pr-3 text-vt-white">
                          {s.reportingPuCount.toLocaleString()} ({s.coveragePct}%)
                        </td>
                        <td className="py-2 pr-3 text-vt-green font-semibold">
                          {s.corroboratedPuCount.toLocaleString()}
                        </td>
                        <td className="py-2 text-amber-700 font-semibold">
                          {s.conflictingPuCount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-feature border border-vt-frame bg-white p-5 lg:col-span-5 space-y-4">
              <h3 className="vt-mono-label text-vt-green">
                Generate Verifiable Situation-Room Briefing
              </h3>
              <form onSubmit={handleGenerateReport} className="space-y-3">
                <div>
                  <label className="vt-mono-label text-vt-secondary">
                    Briefing Title
                  </label>
                  <input
                    required
                    value={rptTitle}
                    onChange={(e) => setRptTitle(e.target.value)}
                    className="vt-input mt-1 w-full"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="vt-mono-label text-vt-secondary">Scope</label>
                    <select
                      value={rptScopeLevel}
                      onChange={(e) =>
                        setRptScopeLevel(e.target.value as ReportScopeLevel)
                      }
                      className="vt-input vt-select mt-1 w-full"
                    >
                      <option value="NATIONAL">National</option>
                      <option value="STATE">Single State</option>
                    </select>
                  </div>
                  <div>
                    <label className="vt-mono-label text-vt-secondary">
                      Sharing Mode
                    </label>
                    <select
                      value={rptVisibility}
                      onChange={(e) =>
                        setRptVisibility(e.target.value as ReportVisibility)
                      }
                      className="vt-input vt-select mt-1 w-full"
                    >
                      <option value="TOKEN_LINK">Signed Share Link</option>
                      <option value="ORG_ONLY">Organization Only</option>
                      <option value="PUBLIC">Public Briefing</option>
                    </select>
                  </div>
                </div>
                {rptScopeLevel === "STATE" && (
                  <div>
                    <label className="vt-mono-label text-vt-secondary">State</label>
                    <select
                      required
                      value={rptStateId}
                      onChange={(e) => setRptStateId(e.target.value)}
                      className="vt-input vt-select mt-1 w-full"
                    >
                      <option value="">Choose state...</option>
                      {states.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {elections.length > 0 && (
                  <div>
                    <label className="vt-mono-label text-vt-secondary">
                      Election Context
                    </label>
                    <select
                      value={rptElectionId}
                      onChange={(e) => setRptElectionId(e.target.value)}
                      className="vt-input vt-select mt-1 w-full"
                    >
                      <option value="">All Active 2027 Contests</option>
                      {elections.map((el) => (
                        <option key={el.id} value={el.id}>
                          {el.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={creatingReport}
                  className="vt-btn-primary w-full text-xs"
                >
                  {creatingReport
                    ? "SEALING SHA-256 BRIEFING..."
                    : "SEAL & GENERATE BRIEFING"}
                </button>
              </form>

              {lastReportLink && (
                <div className="rounded-ledger border border-vt-green bg-emerald-50 p-3 text-xs space-y-2">
                  <p className="font-mono font-bold uppercase text-emerald-900">
                    Shareable Briefing Ready
                  </p>
                  <p className="break-all font-mono text-[11px]">{lastReportLink}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(lastReportLink)}
                      className="vt-btn-outline inline-flex items-center gap-1 text-xs"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      COPY
                    </button>
                    <a href={lastReportLink} className="vt-btn-primary text-xs">
                      OPEN BRIEFING
                    </a>
                  </div>
                </div>
              )}

              {reports.length > 0 && (
                <div className="border-t border-vt-frame pt-3 space-y-2">
                  <p className="vt-mono-label text-vt-secondary">Recent Briefings</p>
                  {reports.slice(0, 5).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <Link
                        href={`/reports/${r.reportCode}`}
                        className="font-mono font-bold text-vt-green hover:underline"
                      >
                        {r.reportCode}
                      </Link>
                      <span className="truncate text-vt-muted">{r.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* 2. API Key Console & Team Delegation (ORG_ADMIN) */}
          {isOrgAdmin && (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-feature border border-vt-frame bg-white p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-vt-green" />
                  <h3 className="vt-mono-label text-vt-green">
                    Read-Only Partner API Keys (PowerBI, Python, Curl)
                  </h3>
                </div>
                <form onSubmit={handleIssueApiKey} className="flex flex-wrap gap-2">
                  <input
                    required
                    value={keyLabel}
                    onChange={(e) => setKeyLabel(e.target.value)}
                    placeholder="Key label..."
                    className="vt-input flex-1 min-w-[200px]"
                  />
                  <button
                    type="submit"
                    disabled={issuingKey}
                    className="vt-btn-primary text-xs"
                  >
                    ISSUE KEY
                  </button>
                </form>
                {newPlaintextKey && (
                  <div className="rounded-ledger border border-vt-green bg-emerald-50 p-3 text-xs space-y-2">
                    <p className="font-mono font-bold uppercase text-emerald-900">
                      Copy Now (Shown Once Only)
                    </p>
                    <code className="block break-all rounded bg-white p-2 border border-emerald-200">
                      {newPlaintextKey}
                    </code>
                    <code className="block break-all rounded bg-white p-2 text-[11px] text-vt-muted border border-emerald-200">
                      {`curl -H "Authorization: Bearer ${newPlaintextKey}" "https://votetrace.ng/api/v1/partner/exports/coverage?format=csv"`}
                    </code>
                  </div>
                )}
                <div className="space-y-2">
                  {apiKeys.map((k) => (
                    <div
                      key={k.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-ledger border border-vt-frame px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-mono font-bold text-vt-white">
                          {k.keyPrefix}_*** ({k.label})
                        </p>
                        <p className="text-[11px] text-vt-muted">
                          {k.revokedAt ? "REVOKED" : `Active | ${k.requestCount} calls`}
                        </p>
                      </div>
                      {!k.revokedAt && (
                        <button
                          type="button"
                          onClick={() => handleRevokeKey(k.id)}
                          className="rounded border border-red-400 px-2 py-1 font-mono text-[10px] font-bold uppercase text-red-700 hover:bg-red-50"
                        >
                          REVOKE
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-feature border border-vt-frame bg-white p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-vt-green" />
                  <h3 className="vt-mono-label text-vt-green">
                    Delegation Team Roster ({members.filter((m) => m.status === "ACTIVE").length} Active)
                  </h3>
                </div>
                <form onSubmit={handleInviteDelegate} className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="observer@mission.org"
                    className="vt-input sm:col-span-2"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as PartnerMemberRole)
                    }
                    className="vt-input vt-select"
                  >
                    {PARTNER_MEMBER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="vt-btn-primary sm:col-span-3 text-xs"
                  >
                    CREATE SINGLE-USE DELEGATE INVITE
                  </button>
                </form>

                {newInviteUrl && (
                  <div className="rounded-ledger border border-vt-green bg-emerald-50 p-3 text-xs space-y-1">
                    <p className="font-mono font-bold uppercase text-emerald-900">
                      Delegate Invite Link
                    </p>
                    <p className="break-all font-mono text-[11px]">{newInviteUrl}</p>
                  </div>
                )}

                <div className="space-y-2">
                  {members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-ledger border border-vt-frame px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-vt-white">{m.displayName}</p>
                        <p className="font-mono text-[10px] text-vt-secondary">
                          {m.memberRole} | {m.status}
                        </p>
                      </div>
                      {m.status === "ACTIVE" && (
                        <button
                          type="button"
                          onClick={() => handleRevokeMember(m.userId)}
                          className="rounded border border-red-400 px-2 py-1 font-mono text-[10px] font-bold uppercase text-red-700 hover:bg-red-50"
                        >
                          REVOKE
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* PUBLIC ACCREDITATION APPLICATION + OPT-IN DIRECTORY */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="rounded-feature border border-vt-frame bg-white p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-vt-green" />
            <h2 className="vt-mono-label text-vt-green">
              Request Institutional Observer or Party Situation-Room Accreditation
            </h2>
          </div>
          <p className="text-sm text-vt-muted">
            Accredited delegations receive tenant-isolated team workspaces,
            read-only CSV/JSONL/JSON API feeds, and cryptographically sealed
            observation briefings.
          </p>

          {reqResult && (
            <div className="rounded-feature border border-vt-green bg-emerald-50 p-4 text-sm text-emerald-950">
              {reqResult}
            </div>
          )}
          {reqError && (
            <div className="rounded-feature border border-red-400 bg-red-50 p-4 text-sm text-red-900">
              {reqError}
            </div>
          )}

          <form onSubmit={handleAccreditationRequest} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="vt-mono-label text-vt-secondary">
                  Organization Full Name
                </label>
                <input
                  required
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  placeholder="e.g. ECOWAS Election Observation Mission"
                  className="vt-input mt-1 w-full"
                />
              </div>
              <div>
                <label className="vt-mono-label text-vt-secondary">
                  Short Name / Acronym
                </label>
                <input
                  required
                  value={reqShortName}
                  onChange={(e) => setReqShortName(e.target.value)}
                  placeholder="e.g. ECOWAS-EOM"
                  className="vt-input mt-1 w-full"
                />
              </div>
              <div>
                <label className="vt-mono-label text-vt-secondary">
                  Organization Type
                </label>
                <select
                  value={reqType}
                  onChange={(e) => setReqType(e.target.value as PartnerOrgType)}
                  className="vt-input vt-select mt-1 w-full"
                >
                  {PARTNER_ORG_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {PARTNER_ORG_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="vt-mono-label text-vt-secondary">
                  Official Contact Email
                </label>
                <input
                  type="email"
                  required
                  value={reqEmail}
                  onChange={(e) => setReqEmail(e.target.value)}
                  placeholder="head.mission@organization.org"
                  className="vt-input mt-1 w-full"
                />
              </div>
              {reqType === "POLITICAL_PARTY" && (
                <div className="sm:col-span-2">
                  <label className="vt-mono-label text-vt-secondary">
                    Registered INEC Political Party
                  </label>
                  <select
                    required
                    value={reqPartyId}
                    onChange={(e) => setReqPartyId(e.target.value)}
                    className="vt-input vt-select mt-1 w-full"
                  >
                    <option value="">Select Registered Party...</option>
                    {parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.acronym} | {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="vt-mono-label text-vt-secondary">
                  Country Code (ISO-2)
                </label>
                <input
                  value={reqCountry}
                  maxLength={2}
                  onChange={(e) => setReqCountry(e.target.value.toUpperCase())}
                  className="vt-input mt-1 w-full"
                />
              </div>
              <div>
                <label className="vt-mono-label text-vt-secondary">
                  INEC Accreditation Letter / Ref (Optional)
                </label>
                <input
                  value={reqAccredRef}
                  onChange={(e) => setReqAccredRef(e.target.value)}
                  placeholder="INEC/OBS/2027/..."
                  className="vt-input mt-1 w-full"
                />
              </div>
            </div>

            <div>
              <label className="vt-mono-label text-vt-secondary">
                Observation Mandate &amp; Deployment Notes
              </label>
              <textarea
                rows={3}
                value={reqNotes}
                onChange={(e) => setReqNotes(e.target.value)}
                placeholder="States/zones covered, anticipated delegation size, and data integration needs..."
                className="vt-input mt-1 w-full"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-vt-white">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={reqPublicList}
                onChange={(e) => setReqPublicList(e.target.checked)}
              />
              <span>
                Opt-in to display our organization name in the public VoteTrace
                Accredited Partners Directory (unchecked by default for confidential
                observation).
              </span>
            </label>

            <button
              type="submit"
              disabled={submittingReq}
              className="vt-btn-primary text-xs"
            >
              {submittingReq ? "SUBMITTING REQUEST..." : "SUBMIT ACCREDITATION REQUEST"}
            </button>
          </form>
        </section>

        <section className="rounded-feature border border-vt-frame bg-white p-6 lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-vt-green" />
            <h2 className="vt-mono-label text-vt-green">
              Public Opt-In Accredited Directory
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-vt-muted">
            Organizations listed below have been accredited by VoteTrace Governance
            and explicitly opted in to public listing. Confidential missions are
            excluded by default.
          </p>

          {publicPartners.length === 0 ? (
            <div className="rounded-ledger border border-dashed border-vt-frame p-4 text-xs text-vt-muted">
              No accredited organizations have opted in to public listing yet.
              {!isAuthenticated && (
                <p className="mt-2">
                  Already invited by your mission?{" "}
                  <Link href="/login" className="text-vt-green underline">
                    Sign in to access your workspace
                  </Link>
                  .
                </p>
              )}
            </div>
          ) : (
            <ul className="space-y-2.5">
              {publicPartners.map((p) => (
                <li
                  key={p.orgCode}
                  className="flex items-center gap-3 rounded-ledger border border-vt-frame p-3 text-xs"
                >
                  {p.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.logoUrl}
                      alt={`${p.name} logo`}
                      width={36}
                      height={36}
                      className="h-9 w-9 shrink-0 rounded border border-vt-frame bg-white object-contain p-0.5"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <p className="truncate font-sans text-sm font-bold text-vt-white">
                      {p.name}
                    </p>
                    <p className="font-mono text-[11px] uppercase text-vt-secondary">
                      {PARTNER_ORG_TYPE_LABELS[p.orgType]} | {p.countryCode} |{" "}
                      {p.orgCode}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
