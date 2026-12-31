"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSearch,
  Globe,
  Radio,
  RefreshCw,
  Rss,
  Server,
  Share2,
  ShieldCheck,
} from "lucide-react";
import type {
  WatchtowerDashboardData,
  WatchtowerFileObservationItem,
  WatchtowerTargetKey,
} from "@/lib/watchtower-repo";
import { FACEBOOK_PAGE_URL, WHATSAPP_CHANNEL_URL, X_PROFILE_URL } from "@/lib/seo";
import { FacebookIcon, WhatsAppIcon, XIcon } from "@/components/social-icons";

function statusPillClass(status: string): string {
  switch (status) {
    case "UP":
      return "border-emerald-500/40 bg-emerald-50 text-emerald-800";
    case "SLOW":
      return "border-amber-500/40 bg-amber-50 text-amber-800";
    case "HTTP_ERROR":
    case "TIMEOUT":
    case "DOWN":
      return "border-red-500/40 bg-red-50 text-red-800";
    default:
      return "border-vt-frame bg-vt-slate text-vt-secondary";
  }
}

function severityPillClass(sev: string): string {
  switch (sev) {
    case "CRITICAL":
      return "border-red-500/40 bg-red-50 text-red-800";
    case "HIGH":
      return "border-amber-500/40 bg-amber-50 text-amber-800";
    case "MEDIUM":
      return "border-blue-500/40 bg-blue-50 text-blue-800";
    default:
      return "border-emerald-500/40 bg-emerald-50 text-emerald-800";
  }
}

export function WatchtowerClient({
  initialData,
}: {
  initialData: WatchtowerDashboardData;
}) {
  const [data, setData] = useState<WatchtowerDashboardData>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [pulsingKey, setPulsingKey] = useState<string | null>(null);
  const [pulseNote, setPulseNote] = useState<string | null>(null);

  const [fileUrl, setFileUrl] = useState("");
  const [verifyingUrl, setVerifyingUrl] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifiedFile, setVerifiedFile] =
    useState<WatchtowerFileObservationItem | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [logTab, setLogTab] = useState<"probes" | "incidents" | "files">("probes");
  const [probeFilter, setProbeFilter] = useState<string>("all");

  const filteredProbes =
    probeFilter === "all"
      ? data.recentProbes
      : data.recentProbes.filter((p) => p.targetKey === probeFilter);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/v1/watchtower/summary", {
        cache: "no-store",
      });
      const json = await res.json();
      if (json?.ok && json.data) {
        setData(json.data);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCitizenPulse(targetKey: WatchtowerTargetKey, url: string) {
    setPulsingKey(targetKey);
    setPulseNote(null);
    const start = performance.now();
    let reachable = false;
    let latencyMs: number | null = null;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      await fetch(`${url}/?vt_pulse=${Date.now()}`, {
        method: "HEAD",
        mode: "no-cors",
        cache: "no-store",
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      reachable = true;
      latencyMs = Math.round(performance.now() - start);
    } catch {
      reachable = false;
      latencyMs = Math.round(performance.now() - start);
    }

    try {
      const res = await fetch("/api/v1/watchtower/pulse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetKey, reachable, latencyMs }),
      });
      const j = await res.json();
      if (j?.ok) {
        setPulseNote(
          `Recorded your live network check (${j.countryCode || "NG"}: ${
            reachable ? `Reachable in ${latencyMs}ms` : "Timed out / Unreachable"
          }). Zero personal IP stored.`
        );
        await handleRefresh();
      } else {
        setPulseNote(j?.error || "Could not record pulse right now.");
      }
    } catch {
      setPulseNote("Network check finished locally, but reporting timed out.");
    } finally {
      setPulsingKey(null);
    }
  }

  async function handleVerifyUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!fileUrl.trim()) return;
    setVerifyingUrl(true);
    setVerifyError(null);
    setVerifiedFile(null);
    try {
      const res = await fetch("/api/v1/watchtower/verify-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: fileUrl.trim() }),
      });
      const j = await res.json();
      if (!res.ok || !j?.ok) {
        setVerifyError(j?.error || "Verification failed.");
      } else {
        setVerifiedFile(j.observation);
        await handleRefresh();
      }
    } catch {
      setVerifyError("Network error while verifying public INEC URL.");
    } finally {
      setVerifyingUrl(false);
    }
  }

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2500);
    });
  }

  function downloadEvidenceJson(filename: string, payload: unknown) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-10">
      {/* TOP BAR: LIVE TIMESTAMP + ACTIONS */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-tile border border-vt-frame bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="font-mono text-xs font-bold uppercase tracking-[1.3px] text-vt-white">
            Passive Public Observation Active
          </span>
          <span className="font-mono text-[11px] text-vt-secondary">
            (Updated {new Date(data.generatedAt).toLocaleTimeString()} UTC)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-ledger border border-vt-frame bg-vt-slate px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[1.2px] text-vt-white hover:border-vt-green disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh Live</span>
          </button>

          <a
            href="/irev-monitor/feed.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-ledger border border-vt-frame bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[1.2px] text-vt-green hover:border-vt-green"
          >
            <Rss className="h-3.5 w-3.5" />
            <span>RSS Alert Feed</span>
          </a>

          <button
            type="button"
            onClick={() =>
              downloadEvidenceJson(
                `votetrace-watchtower-snapshot-${new Date()
                  .toISOString()
                  .slice(0, 19)
                  .replaceAll(":", "")}.json`,
                {
                  platform: "VoteTrace Nigeria Watchtower",
                  bnbAnchorContract: "0xc96B05399a65F6DB88630330e57Fea31a17ab331",
                  integrityVerifierUrl: "https://votetrace.ng/integrity",
                  snapshot: data,
                }
              )
            }
            className="inline-flex items-center gap-1.5 rounded-ledger border border-vt-green bg-vt-green px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[1.2px] text-white hover:bg-vt-hover"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Full Evidence JSON</span>
          </button>
        </div>
      </div>

      {/* 24-HOUR NATIONAL SUMMARY SCORECARD */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-tile border border-vt-frame bg-white p-5 shadow-sm">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-secondary">
            24h Problems Detected
          </p>
          <p className="mt-2 font-display text-4xl text-vt-white tabular-nums">
            {data.totals24h.problems24h}
          </p>
          <p className="mt-1 font-mono text-[11px] text-vt-secondary">
            {data.totals24h.timeouts24h} timeouts &middot;{" "}
            {data.totals24h.slowSpells24h} slow &middot;{" "}
            {data.totals24h.httpErrors24h} errors &middot;{" "}
            {data.totals24h.downChecks24h} down
          </p>
        </div>

        <div className="rounded-tile border border-vt-frame bg-white p-5 shadow-sm">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-secondary">
            Server &amp; JS Bundle Switches
          </p>
          <p className="mt-2 font-display text-4xl text-vt-white tabular-nums">
            {data.totals24h.infraSwitches}
          </p>
          <p className="mt-1 font-mono text-[11px] text-vt-secondary">
            DNS, ASN, SSL &amp; frontend bundle SHA-256
          </p>
        </div>

        <div className="rounded-tile border border-vt-frame bg-white p-5 shadow-sm">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-secondary">
            API Schema &amp; Silent Swaps
          </p>
          <p className="mt-2 font-display text-4xl text-vt-white tabular-nums">
            {data.totals24h.schemaChanges + data.totals24h.silentSwapsDetected}
          </p>
          <p className="mt-1 font-mono text-[11px] text-vt-secondary">
            {data.totals24h.schemaChanges} field diffs &middot;{" "}
            {data.totals24h.silentSwapsDetected} file hash swaps
          </p>
        </div>

        <div className="rounded-tile border border-vt-frame bg-white p-5 shadow-sm">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-secondary">
            Result Files EXIF Stripped
          </p>
          <p className="mt-2 font-display text-4xl text-vt-white tabular-nums">
            {data.totals24h.filesAudited > 0
              ? `${data.totals24h.filesMetadataStripped}/${data.totals24h.filesAudited}`
              : "0"}
          </p>
          <p className="mt-1 font-mono text-[11px] text-vt-secondary">
            Public IReV PDF/JPEG metadata audits
          </p>
        </div>
      </div>

      {/* MODULE A: LIVE SERVICE STATUS & 3-VANTAGE NETWORK PULSE */}
      <section aria-labelledby="service-status-heading" className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="vt-mono-label text-vt-green">
              Module A &middot; 3-Vantage Uptime &amp; Geo-Block Radar
            </span>
            <h2
              id="service-status-heading"
              className="mt-1 font-sans text-2xl font-bold text-vt-white"
            >
              Public INEC &amp; IReV Service Health
            </h2>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[1.2px] text-vt-secondary">
            Calibrated Thresholds: IReV 3.5s &middot; Main &amp; CVR 7.5s
          </p>
        </div>

        {pulseNote && (
          <div className="rounded-ledger border border-emerald-500/40 bg-emerald-50 px-4 py-3 font-sans text-sm text-emerald-900">
            {pulseNote}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-3">
          {data.targets.map((t) => (
            <div
              key={t.targetKey}
              className="flex flex-col justify-between rounded-tile border border-vt-frame bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-sans text-lg font-bold text-vt-white">
                      {t.label}
                    </h3>
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs text-vt-green hover:underline"
                    >
                      <span>{t.url.replace("https://", "")}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <span
                    className={`rounded-pill border px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[1.2px] ${statusPillClass(
                      t.latestStatus
                    )}`}
                  >
                    {t.latestStatus}
                  </span>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-vt-frame/60 pt-4 font-mono text-xs">
                  <div>
                    <dt className="text-[10px] uppercase text-vt-secondary">
                      Latest Latency
                    </dt>
                    <dd className="mt-0.5 font-bold text-vt-white tabular-nums">
                      {t.latestLatencyMs !== null ? `${t.latestLatencyMs} ms` : "Pending"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase text-vt-secondary">
                      24h Reachability
                    </dt>
                    <dd className="mt-0.5 font-bold text-vt-white tabular-nums">
                      {t.uptimePct24h !== null ? `${t.uptimePct24h}%` : "100%"}{" "}
                      <span className="font-normal text-vt-secondary">
                        ({t.checks24h} checks)
                      </span>
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[10px] uppercase text-vt-secondary">
                      Observed Hosting &amp; Edge IP
                    </dt>
                    <dd className="mt-0.5 truncate text-vt-muted">
                      {t.hostingProvider || "Public Edge"}{" "}
                      {t.resolvedIp ? `(${t.resolvedIp})` : ""}
                    </dd>
                  </div>
                  {t.tlsSha256 && (
                    <div className="col-span-2">
                      <dt className="text-[10px] uppercase text-vt-secondary">
                        TLS Cert SHA-256
                      </dt>
                      <dd className="mt-0.5 truncate text-vt-muted">
                        {t.tlsSha256.slice(0, 28)}...
                      </dd>
                    </div>
                  )}
                </dl>

                {t.vantageSplitWarning && (
                  <div className="mt-3 rounded-ledger border border-amber-500/40 bg-amber-50 px-3 py-2 font-mono text-[11px] text-amber-900">
                    Split-View Warning: Primary cloud vantage and Nym Mixnet exit saw different reachability.
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-vt-frame/60 pt-4">
                <button
                  type="button"
                  onClick={() => handleCitizenPulse(t.targetKey, t.url)}
                  disabled={pulsingKey === t.targetKey}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-ledger border border-vt-green/50 bg-vt-mint-tint/40 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[1.2px] text-vt-green hover:border-vt-green hover:bg-vt-mint-tint disabled:opacity-60"
                >
                  <Radio className="h-3.5 w-3.5" />
                  <span>
                    {pulsingKey === t.targetKey
                      ? "Testing From Your Network..."
                      : `Test From My Network (${t.ngPulseCount24h} Citizen Pulses)`}
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CITIZEN GROUND-TRUTH CONVERSION BANNER */}
      <section className="rounded-feature bg-vt-flag p-6 text-white sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-bold uppercase tracking-[1.6px] text-emerald-200">
              The Legal Antidote &middot; Target: 5 Citizens Per Polling Unit
            </span>
            <h2 className="mt-2 font-sans text-2xl font-bold sm:text-3xl">
              Portals Can Go Down or Strip Metadata. Physical Form EC8A Proof Cannot Be Erased.
            </h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-white/90 sm:text-base">
              Supreme Court precedent recognizes physical Form EC8A sheets from polling units through collation. Help put at least 5 independent citizens at every one of Nigeria&apos;s 176,846 polling units before January 16, 2027.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/onboarding"
              className="inline-flex items-center justify-center rounded-ledger bg-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-[1.3px] text-vt-flag hover:bg-emerald-50"
            >
              Adopt Your Polling Unit (30s) &rarr;
            </Link>
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-ledger border border-white/50 px-5 py-3 font-mono text-xs font-bold uppercase tracking-[1.3px] text-white hover:bg-white/10"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#4ADE80]" />
              <span>Join 2027 WhatsApp Channel</span>
            </a>
            <a
              href={FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-ledger border border-white/50 px-5 py-3 font-mono text-xs font-bold uppercase tracking-[1.3px] text-white hover:bg-white/10"
            >
              <FacebookIcon className="h-4 w-4 shrink-0 text-white" />
              <span>Follow Facebook Page</span>
            </a>
            <a
              href={X_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-ledger border border-white/50 px-5 py-3 font-mono text-xs font-bold uppercase tracking-[1.3px] text-white hover:bg-white/10"
            >
              <XIcon className="h-3.5 w-3.5 shrink-0 text-white" />
              <span>Follow @votetrace on X</span>
            </a>
          </div>
        </div>
      </section>

      {/* MODULE C: PUBLIC IREV FILE SHA-256, EXIF & SILENT-SWAP VERIFIER */}
      <section
        aria-labelledby="file-verifier-heading"
        className="rounded-tile border border-vt-frame bg-white p-6 shadow-sm sm:p-7"
      >
        <div className="max-w-3xl">
          <span className="vt-mono-label text-vt-green">
            Module C &middot; Silent-Swap &amp; EXIF Metadata Forensics
          </span>
          <h2
            id="file-verifier-heading"
            className="mt-1 font-sans text-2xl font-bold text-vt-white"
          >
            Verify &amp; Lock Any Public IReV Result Sheet URL
          </h2>
          <p className="mt-2 font-sans text-sm leading-relaxed text-vt-muted">
            Paste any public PDF or JPEG URL hosted on{" "}
            <code className="rounded bg-vt-slate px-1.5 py-0.5 font-mono text-xs">
              inecelectionresults.ng
            </code>{" "}
            or{" "}
            <code className="rounded bg-vt-slate px-1.5 py-0.5 font-mono text-xs">
              inecnigeria.org
            </code>
            . Watchtower computes its cryptographic SHA-256 hash, checks if camera/timestamp EXIF metadata was stripped, and monitors whether that file is ever silently replaced later.
          </p>
        </div>

        <form onSubmit={handleVerifyUrl} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="url"
            required
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            placeholder="https://www.inecelectionresults.ng/..."
            className="flex-1 rounded-ledger border border-vt-frame bg-vt-slate/40 px-4 py-3 font-mono text-xs text-vt-white placeholder:text-vt-secondary focus:border-vt-green focus:outline-none"
          />
          <button
            type="submit"
            disabled={verifyingUrl}
            className="inline-flex items-center justify-center gap-2 rounded-ledger bg-vt-green px-5 py-3 font-mono text-xs font-bold uppercase tracking-[1.3px] text-white hover:bg-vt-hover disabled:opacity-60"
          >
            <FileSearch className="h-4 w-4" />
            <span>
              {verifyingUrl ? "Hashing & Auditing..." : "Verify & Track File"}
            </span>
          </button>
        </form>

        {verifyError && (
          <div className="mt-4 rounded-ledger border border-red-500/40 bg-red-50 px-4 py-3 font-sans text-sm text-red-800">
            {verifyError}
          </div>
        )}

        {verifiedFile && (
          <div className="mt-5 rounded-tile border border-vt-green/40 bg-vt-mint-tint/30 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-[1.3px] text-vt-green">
                Forensic Observation Recorded
              </span>
              <span
                className={`rounded-pill border px-2.5 py-1 font-mono text-[11px] font-bold uppercase ${
                  verifiedFile.swapDetected
                    ? "border-red-500/40 bg-red-50 text-red-800"
                    : "border-emerald-500/40 bg-emerald-50 text-emerald-800"
                }`}
              >
                {verifiedFile.swapDetected
                  ? `CRITICAL: FILE SWAPPED (${verifiedFile.swapCount}x)`
                  : "NO FILE SWAP DETECTED"}
              </span>
            </div>
            <dl className="mt-4 grid gap-3 font-mono text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase text-vt-secondary">
                  First-Seen SHA-256
                </dt>
                <dd className="mt-0.5 break-all font-bold text-vt-white">
                  {verifiedFile.firstSha256}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-vt-secondary">
                  Latest SHA-256
                </dt>
                <dd className="mt-0.5 break-all font-bold text-vt-white">
                  {verifiedFile.latestSha256}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-vt-secondary">
                  EXIF / Document Metadata Status
                </dt>
                <dd className="mt-0.5 font-bold text-vt-white">
                  {verifiedFile.metadataStatus}{" "}
                  {verifiedFile.byteSize !== null
                    ? `(${verifiedFile.byteSize.toLocaleString()} bytes)`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-vt-secondary">
                  Embedded Creation Timestamp
                </dt>
                <dd className="mt-0.5 text-vt-white">
                  {verifiedFile.documentCreatedAt || "None (Stripped / Absent)"}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </section>

      {/* MODULE F: SERVER, DNS/ASN, SSL & LIVE JS-BUNDLE ORIGIN RADAR */}
      <section aria-labelledby="infra-radar-heading" className="space-y-4">
        <div>
          <span className="vt-mono-label text-vt-green">
            Module F &middot; Election Server, DNS, TLS &amp; Frontend Bundle Radar
          </span>
          <h2
            id="infra-radar-heading"
            className="mt-1 font-sans text-2xl font-bold text-vt-white"
          >
            Cryptographic Infrastructure &amp; Backend Origin Fingerprints
          </h2>
          <p className="mt-1 font-sans text-sm text-vt-muted">
            Detects backend server/ASN migrations, SSL certificate replacements, new Certificate Transparency subdomains, and live IReV JavaScript bundle redeployments behind Cloudflare.
          </p>
        </div>

        <div className="space-y-3">
          {data.infraFingerprints.map((fp) => (
            <div
              key={fp.id}
              className="rounded-tile border border-vt-frame bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-vt-green" />
                  <span className="font-mono text-xs font-bold uppercase tracking-[1.2px] text-vt-white">
                    {fp.domainName}
                  </span>
                  <span className="font-mono text-[11px] text-vt-secondary">
                    &middot; {fp.hostingProvider || "Public Edge"}
                  </span>
                </div>
                <span className="rounded-pill border border-vt-green/30 bg-vt-mint-tint/50 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[1.2px] text-vt-green">
                  {fp.changeType.replaceAll("_", " ")}
                </span>
              </div>

              <p className="mt-2 font-sans text-sm text-vt-muted">
                {fp.factualSummary}
              </p>

              <div className="mt-3 grid gap-2 border-t border-vt-frame/60 pt-3 font-mono text-[11px] text-vt-secondary sm:grid-cols-3">
                <div>
                  <strong className="text-vt-white">DNS A:</strong>{" "}
                  {fp.dnsARecords.join(", ") || "N/A"}
                </div>
                <div className="truncate">
                  <strong className="text-vt-white">HTML SHA-256:</strong>{" "}
                  {fp.htmlSha256 ? `${fp.htmlSha256.slice(0, 20)}...` : "N/A"}
                </div>
                <div className="truncate">
                  <strong className="text-vt-white">JS Bundle SHA-256:</strong>{" "}
                  {fp.jsBundleSha256
                    ? `${fp.jsBundleSha256.slice(0, 20)}...`
                    : `${fp.jsBundleUrls.length} script(s) tracked`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HISTORICAL AUDIT & LIVE TELEMETRY LOG */}
      <section aria-labelledby="history-log-heading" className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="vt-mono-label text-vt-green">
              Append-Only Historical Audit Trail
            </span>
            <h2
              id="history-log-heading"
              className="mt-1 font-sans text-2xl font-bold text-vt-white"
            >
              Live Watchtower Probe, Incident &amp; File Logs
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "probes", label: `Recent Probes (${data.recentProbes.length})` },
                { id: "incidents", label: `Incidents (${data.incidents.length})` },
                { id: "files", label: `Audited Files (${data.fileObservations.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLogTab(tab.id)}
                className={`rounded-ledger border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[1.2px] transition-colors ${
                  logTab === tab.id
                    ? "border-vt-green bg-vt-green text-white"
                    : "border-vt-frame bg-white text-vt-secondary hover:border-vt-green hover:text-vt-green"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {logTab === "probes" && (
          <div className="rounded-tile border border-vt-frame bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-vt-frame/70 px-4 py-3">
              <span className="font-mono text-[11px] uppercase tracking-[1.2px] text-vt-secondary">
                Showing latest {filteredProbes.length} timestamped checks (60s cadence)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "all", label: "All" },
                  { key: "irev_home", label: "IReV" },
                  { key: "inec_main", label: "INEC Main" },
                  { key: "inec_cvr", label: "INEC CVR" },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setProbeFilter(f.key)}
                    className={`rounded-pill border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      probeFilter === f.key
                        ? "border-vt-green bg-vt-mint-tint/60 text-vt-green"
                        : "border-vt-frame bg-vt-slate/40 text-vt-secondary hover:border-vt-green"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="sticky top-0 bg-vt-slate text-[10px] uppercase tracking-[1.2px] text-vt-secondary">
                  <tr>
                    <th className="px-4 py-2.5">Time (UTC)</th>
                    <th className="px-4 py-2.5">Service</th>
                    <th className="px-4 py-2.5">Vantage</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">HTTP</th>
                    <th className="px-4 py-2.5">Latency</th>
                    <th className="hidden px-4 py-2.5 md:table-cell">Edge / ASN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-vt-frame/60">
                  {filteredProbes.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-vt-secondary">
                        No probes logged for this filter yet.
                      </td>
                    </tr>
                  ) : (
                    filteredProbes.map((p, idx) => (
                      <tr key={`${p.checkedAt}-${p.targetKey}-${p.vantage}-${idx}`} className="hover:bg-vt-slate/30">
                        <td className="whitespace-nowrap px-4 py-2.5 text-vt-secondary tabular-nums">
                          {new Date(p.checkedAt).toISOString().replace("T", " ").slice(0, 19)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 font-bold text-vt-white">
                          {p.targetKey === "irev_home"
                            ? "IReV Portal"
                            : p.targetKey === "inec_main"
                            ? "INEC Main"
                            : p.targetKey === "inec_cvr"
                            ? "INEC CVR"
                            : p.targetKey}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-vt-muted">
                          {p.vantage === "NYM_MIXNET"
                            ? "Nym Mixnet"
                            : p.vantage === "NG_CITIZEN_PULSE"
                            ? "Citizen Pulse"
                            : "Primary Cloud"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <span
                            className={`inline-block rounded-pill border px-2 py-0.5 text-[10px] font-bold uppercase ${statusPillClass(
                              p.status
                            )}`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-vt-white tabular-nums">
                          {p.httpStatus ?? "ERR"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-vt-white tabular-nums">
                          {p.latencyMs !== null ? `${p.latencyMs} ms` : "N/A"}
                        </td>
                        <td className="hidden max-w-[240px] truncate px-4 py-2.5 text-vt-secondary md:table-cell">
                          {p.hostingProvider || "Public Edge"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {logTab === "incidents" && (
          <div className="space-y-3">
            {data.incidents.length === 0 ? (
              <div className="flex items-center gap-3 rounded-tile border border-vt-frame bg-white p-6 shadow-sm">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <p className="font-sans text-sm text-vt-muted">
                  Zero confirmed multi-vantage outages recorded. Every future outage or degradation will be preserved permanently here with start time, resolution time, and duration.
                </p>
              </div>
            ) : (
              data.incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-tile border border-vt-frame bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-[1.2px] text-vt-white">
                      {inc.incidentCode} &middot; {inc.targetKey.toUpperCase()}
                    </span>
                    <span
                      className={`rounded-pill border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        inc.isActive
                          ? "border-red-500/40 bg-red-50 text-red-800"
                          : "border-emerald-500/40 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {inc.isActive ? "ACTIVE OUTAGE" : "RESOLVED"}
                    </span>
                  </div>
                  <p className="mt-2 font-sans text-sm text-vt-muted">
                    {inc.factualSummary}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-vt-secondary">
                    Started: {new Date(inc.startedAt).toUTCString()}
                    {inc.resolvedAt
                      ? ` | Resolved: ${new Date(inc.resolvedAt).toUTCString()}`
                      : " | Ongoing"}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {logTab === "files" && (
          <div className="space-y-3">
            {data.fileObservations.length === 0 ? (
              <div className="rounded-tile border border-vt-frame bg-white p-6 font-sans text-sm text-vt-muted shadow-sm">
                No public INEC or IReV result-sheet URLs have been submitted for SHA-256 and EXIF auditing yet. Use the verifier form above to lock any public result sheet into the permanent Watchtower log.
              </div>
            ) : (
              data.fileObservations.map((f) => (
                <div
                  key={f.id}
                  className="rounded-tile border border-vt-frame bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={f.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="max-w-xl truncate font-mono text-xs font-bold text-vt-green hover:underline"
                    >
                      {f.sourceUrl}
                    </a>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-pill border border-vt-frame bg-vt-slate px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-vt-white">
                        EXIF: {f.metadataStatus}
                      </span>
                      <span
                        className={`rounded-pill border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          f.swapDetected
                            ? "border-red-500/40 bg-red-50 text-red-800"
                            : "border-emerald-500/40 bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {f.swapDetected ? `SWAPPED (${f.swapCount}x)` : "INTACT"}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 break-all font-mono text-[11px] text-vt-secondary">
                    SHA-256: <strong className="text-vt-white">{f.latestSha256}</strong> &middot; Last checked{" "}
                    {new Date(f.lastCheckedAt).toUTCString()}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* MODULE D & B: OVER-VOTING, SCHEMA DIFF & ANOMALY LEDGER */}
      <section aria-labelledby="anomaly-ledger-heading" className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="vt-mono-label text-vt-green">
              Modules B &amp; D &middot; Over-Voting, Zero-Accreditation &amp; Tampering Ledger
            </span>
            <h2
              id="anomaly-ledger-heading"
              className="mt-1 font-sans text-2xl font-bold text-vt-white"
            >
              Verified Mathematical &amp; Protocol Anomalies
            </h2>
          </div>
          <div className="flex flex-wrap gap-3 font-mono text-xs font-bold uppercase tracking-[1.2px]">
            <Link href="/discrepancies" className="text-vt-green hover:underline">
              Collation Discrepancies &rarr;
            </Link>
            <Link href="/integrity" className="text-vt-green hover:underline">
              Merkle &amp; BNB Verifier &rarr;
            </Link>
          </div>
        </div>

        {data.anomalies.length === 0 ? (
          <div className="flex items-center gap-3 rounded-tile border border-vt-frame bg-white p-6 shadow-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <p className="font-sans text-sm text-vt-muted">
              Zero public mathematical over-voting, silent file-swap, or breaking API schema anomalies triggered on active 2027 election feeds so far. All 6 automated detectors are armed 24/7.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.anomalies.map((a) => (
              <div
                key={a.id}
                id={`anomaly-${a.id}`}
                className="rounded-tile border border-vt-frame bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <h3 className="font-sans text-base font-bold text-vt-white">
                      {a.title}
                    </h3>
                  </div>
                  <span
                    className={`rounded-pill border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${severityPillClass(
                      a.severity
                    )}`}
                  >
                    {a.severity} &middot; {a.ruleCode}
                  </span>
                </div>
                <p className="mt-2 font-sans text-sm text-vt-muted">
                  {a.factualSummary}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-vt-frame/60 pt-3">
                  <span className="font-mono text-[11px] text-vt-secondary">
                    Observed {new Date(a.detectedAt).toUTCString()}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      downloadEvidenceJson(`votetrace-anomaly-${a.id}.json`, a)
                    }
                    className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase text-vt-green hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Evidence Bundle</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MODULE E: WATCHTOWER MEGAPHONE - SHAREABLE X, FACEBOOK & WHATSAPP ALERTS */}
      <section aria-labelledby="megaphone-heading" className="space-y-4">
        <div>
          <span className="vt-mono-label text-vt-green">
            Module E &middot; Watchtower Megaphone
          </span>
          <h2
            id="megaphone-heading"
            className="mt-1 font-sans text-2xl font-bold text-vt-white"
          >
            Share Verified Watchtower Alerts Across X, Facebook &amp; WhatsApp
          </h2>
          <p className="mt-1 font-sans text-sm text-vt-muted">
            Every Watchtower scorecard and infrastructure alert generates a verifiable social card so citizens, journalists, and CSOs can broadcast the facts immediately.
          </p>
        </div>

        <div className="space-y-4">
          {data.broadcasts.map((b) => {
            const xShareUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
              b.xCopy
            )}`;
            const fbShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
              b.evidenceUrl
            )}&quote=${encodeURIComponent(b.facebookCopy)}`;
            const cardSquareUrl = `/api/v1/watchtower/card/${encodeURIComponent(
              b.broadcastCode
            )}?format=square`;

            return (
              <div
                key={b.id}
                id={b.broadcastCode}
                className="rounded-tile border border-vt-frame bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-green">
                    {b.broadcastCode} &middot; {b.category.replaceAll("_", " ")}
                  </span>
                  <span
                    className={`rounded-pill border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${severityPillClass(
                      b.severity
                    )}`}
                  >
                    {b.severity}
                  </span>
                </div>

                <h3 className="mt-2 font-sans text-xl font-bold text-vt-white">
                  {b.headline}
                </h3>
                <p className="mt-1 font-sans text-sm text-vt-muted">
                  {b.factualSubhead}
                </p>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <a
                    href={xShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-ledger bg-vt-white px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[1.2px] text-white hover:opacity-90"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Post on X</span>
                  </a>

                  <a
                    href={fbShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-ledger border border-vt-frame bg-vt-slate px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[1.2px] text-vt-white hover:border-vt-green"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>Share on Facebook</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => copyText(b.id, b.whatsappCopy)}
                    className="inline-flex items-center gap-1.5 rounded-ledger border border-vt-green/50 bg-vt-mint-tint/40 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[1.2px] text-vt-green hover:border-vt-green"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>
                      {copiedId === b.id
                        ? "Copied WhatsApp Message!"
                        : "Copy WhatsApp Channel Post"}
                    </span>
                  </button>

                  <a
                    href={cardSquareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-ledger border border-vt-frame bg-white px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[1.2px] text-vt-secondary hover:border-vt-green hover:text-vt-green"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>1080x1080 Alert Card PNG</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* LEGAL & NON-PARTISAN METHODOLOGY NOTE */}
      <div className="flex items-start gap-3 rounded-tile border border-vt-frame bg-vt-slate/50 p-5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-vt-green" />
        <p className="font-sans text-xs leading-relaxed text-vt-secondary">
          <strong className="text-vt-white">
            100% Lawful Passive Methodology &amp; Non-Partisan Charter:
          </strong>{" "}
          VoteTrace Watchtower conducts strictly passive, rate-limited, read-only observation of public webpages and public files, equivalent to standard web browsers and public uptime monitors. All reported alerts state verifiable technical metrics, cryptographic SHA-256 hashes, and statutory Electoral Act arithmetic rules without endorsing any candidate or political party.
        </p>
      </div>
    </div>
  );
}
