import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";
import {
  createSupabaseAdminClient,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase-server";

export type WatchtowerTargetKey =
  | "irev_home"
  | "irev_api"
  | "inec_main"
  | "inec_cvr";

export type WatchtowerVantage =
  | "OVH_DIRECT"
  | "NYM_MIXNET"
  | "NG_CITIZEN_PULSE";

export type WatchtowerProbeStatus =
  | "UP"
  | "SLOW"
  | "HTTP_ERROR"
  | "TIMEOUT"
  | "DOWN";

export interface WatchtowerTargetSummary {
  targetKey: WatchtowerTargetKey;
  label: string;
  url: string;
  latestStatus: WatchtowerProbeStatus | "PENDING";
  latestHttpStatus: number | null;
  latestLatencyMs: number | null;
  latestCheckedAt: string | null;
  hostingProvider: string | null;
  resolvedIp: string | null;
  tlsSha256: string | null;
  checks24h: number;
  upCount24h: number;
  slowCount24h: number;
  errorCount24h: number;
  timeoutCount24h: number;
  downCount24h: number;
  uptimePct24h: number | null;
  avgLatencyMs24h: number | null;
  vantageSplitWarning: boolean;
  ngPulseCount24h: number;
}

export interface WatchtowerInfraFingerprintItem {
  id: string;
  targetKey: string;
  domainName: string;
  dnsARecords: string[];
  dnsNsRecords: string[];
  asnNumber: string | null;
  hostingProvider: string | null;
  tlsCertSha256: string | null;
  tlsIssuer: string | null;
  tlsValidTo: string | null;
  htmlSha256: string | null;
  jsBundleUrls: string[];
  jsBundleSha256: string | null;
  extractedApiOrigins: string[];
  ctLogNewSubdomains: string[];
  changeType: string;
  factualSummary: string;
  observedAt: string;
}

export interface WatchtowerSchemaSnapshotItem {
  id: string;
  endpointKey: string;
  endpointUrl: string;
  schemaSha256: string;
  addedFields: string[];
  removedFields: string[];
  isChangeEvent: boolean;
  factualSummary: string;
  observedAt: string;
}

export interface WatchtowerFileObservationItem {
  id: string;
  sourceUrl: string;
  contentType: string | null;
  byteSize: number | null;
  firstSha256: string;
  latestSha256: string;
  swapDetected: boolean;
  swapCount: number;
  metadataStatus: "INTACT" | "PARTIAL" | "STRIPPED" | "UNKNOWN";
  exifSummary: Record<string, unknown>;
  documentCreatedAt: string | null;
  prePollTimestampFlag: boolean;
  firstSeenAt: string;
  lastCheckedAt: string;
}

export interface WatchtowerAnomalyItem {
  id: string;
  ruleCode: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "INFO";
  sourceModule: string;
  title: string;
  factualSummary: string;
  evidencePayload: Record<string, unknown>;
  merkleCheckpointId: string | null;
  detectedAt: string;
}

export interface WatchtowerBroadcastItem {
  id: string;
  broadcastCode: string;
  category: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "INFO";
  headline: string;
  factualSubhead: string;
  xCopy: string;
  facebookCopy: string;
  whatsappCopy: string;
  evidenceUrl: string;
  createdAt: string;
}

export interface WatchtowerRecentProbeItem {
  targetKey: string;
  vantage: "PRIMARY_CLOUD" | "NYM_MIXNET" | "NG_CITIZEN_PULSE";
  status: string;
  httpStatus: number | null;
  latencyMs: number | null;
  hostingProvider: string | null;
  checkedAt: string;
}

export interface WatchtowerIncidentItem {
  id: string;
  incidentCode: string;
  targetKey: string;
  incidentType: string;
  startedAt: string;
  resolvedAt: string | null;
  failedProbeCount: number;
  factualSummary: string;
  isActive: boolean;
}

export interface WatchtowerDashboardData {
  generatedAt: string;
  targets: WatchtowerTargetSummary[];
  totals24h: {
    totalProbes: number;
    problems24h: number;
    timeouts24h: number;
    slowSpells24h: number;
    httpErrors24h: number;
    downChecks24h: number;
    activeIncidents: number;
    schemaChanges: number;
    infraSwitches: number;
    filesAudited: number;
    filesMetadataStripped: number;
    silentSwapsDetected: number;
  };
  recentProbes: WatchtowerRecentProbeItem[];
  incidents: WatchtowerIncidentItem[];
  infraFingerprints: WatchtowerInfraFingerprintItem[];
  schemaSnapshots: WatchtowerSchemaSnapshotItem[];
  fileObservations: WatchtowerFileObservationItem[];
  anomalies: WatchtowerAnomalyItem[];
  broadcasts: WatchtowerBroadcastItem[];
}

const TARGET_CATALOG: ReadonlyArray<{
  key: WatchtowerTargetKey;
  label: string;
  url: string;
  slowThresholdMs: number;
}> = [
  {
    key: "irev_home",
    label: "INEC IReV Result Viewing Portal",
    url: "https://www.inecelectionresults.ng",
    slowThresholdMs: 3500,
  },
  {
    key: "inec_main",
    label: "INEC Official Main Portal",
    url: "https://www.inecnigeria.org",
    slowThresholdMs: 7500,
  },
  {
    key: "inec_cvr",
    label: "INEC CVR & Voter Verification Portal",
    url: "https://cvr.inecnigeria.org",
    slowThresholdMs: 7500,
  },
];

// Hard SSRF Allowlist for public IReV / INEC file verification
const ALLOWED_INEC_SUFFIXES = [
  "inecelectionresults.ng",
  "inecnigeria.org",
] as const;

function isPrivateOrReservedIp(ip: string): boolean {
  if (!net.isIP(ip)) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  return (
    lower === "::1" ||
    lower === "::" ||
    lower.startsWith("fc") ||
    lower.startsWith("fd") ||
    lower.startsWith("fe80") ||
    lower.startsWith("::ffff:127.") ||
    lower.startsWith("::ffff:10.") ||
    lower.startsWith("::ffff:192.168.") ||
    lower.startsWith("::ffff:172.")
  );
}

export async function validatePublicInecAssetUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Enter a valid https:// URL from inecelectionresults.ng or inecnigeria.org.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Only https:// public INEC or IReV URLs are permitted.");
  }
  if (parsed.username || parsed.password || (parsed.port && parsed.port !== "443")) {
    throw new Error("Non-standard ports or embedded credentials are blocked.");
  }

  const host = parsed.hostname.toLowerCase();
  const allowed = ALLOWED_INEC_SUFFIXES.some(
    (s) => host === s || host.endsWith(`.${s}`)
  );
  if (!allowed) {
    throw new Error(
      "URL host must belong to inecelectionresults.ng or inecnigeria.org."
    );
  }

  // DNS rebinding guard: verify all resolved A/AAAA records are public global IPs
  const [v4, v6] = await Promise.all([
    dns.resolve4(host).catch(() => [] as string[]),
    dns.resolve6(host).catch(() => [] as string[]),
  ]);
  const ips = [...v4, ...v6];
  if (ips.length === 0) {
    throw new Error("Target INEC hostname could not be resolved in public DNS.");
  }
  for (const ip of ips) {
    if (isPrivateOrReservedIp(ip)) {
      throw new Error("Target hostname resolved to a non-public IP address and was blocked.");
    }
  }
  return parsed;
}

/**
 * Passive binary metadata inspector for JPEG EXIF and PDF Info/XMP dictionaries.
 * Zero external binary dependencies; safe on untrusted byte buffers.
 */
export function inspectDocumentMetadata(
  buf: Buffer,
  contentType: string | null
): {
  metadataStatus: "INTACT" | "PARTIAL" | "STRIPPED" | "UNKNOWN";
  exifSummary: Record<string, unknown>;
  documentCreatedAt: string | null;
} {
  const ct = (contentType || "").toLowerCase();
  const isPdf =
    ct.includes("pdf") ||
    (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-");
  const isJpeg =
    ct.includes("jpeg") ||
    ct.includes("jpg") ||
    (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff);
  const isPng =
    ct.includes("png") ||
    (buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47);

  if (isJpeg) {
    // Scan JPEG APP1 (0xFFE1) markers for Exif\0\0 and GPS/DateTime/Make tags
    const headLatin = buf.subarray(0, Math.min(buf.length, 131072)).toString("latin1");
    const hasExifHeader = headLatin.includes("Exif\0\0");
    const hasXmp = headLatin.includes("http://ns.adobe.com/xap/1.0/");
    const dateMatch = headLatin.match(
      /(20[12]\d):([01]\d):([0-3]\d) ([0-2]\d):([0-5]\d):([0-5]\d)/
    );
    const hasGps = headLatin.includes("GPS") || headLatin.includes("exif:GPS");
    let createdIso: string | null = null;
    if (dateMatch) {
      const isoTry = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}T${dateMatch[4]}:${dateMatch[5]}:${dateMatch[6]}Z`;
      const d = new Date(isoTry);
      if (!Number.isNaN(d.getTime())) createdIso = d.toISOString();
    }

    const status =
      hasExifHeader && createdIso && hasGps
        ? "INTACT"
        : hasExifHeader || hasXmp || createdIso
        ? "PARTIAL"
        : "STRIPPED";

    return {
      metadataStatus: status,
      exifSummary: {
        format: "JPEG",
        hasExifApp1: hasExifHeader,
        hasXmpPacket: hasXmp,
        hasTimestampTag: Boolean(createdIso),
        hasGpsIndicator: hasGps,
      },
      documentCreatedAt: createdIso,
    };
  }

  if (isPdf) {
    const sample =
      buf.subarray(0, Math.min(buf.length, 262144)).toString("latin1") +
      (buf.length > 262144
        ? buf.subarray(Math.max(0, buf.length - 131072)).toString("latin1")
        : "");
    const creationMatch = sample.match(
      /\/CreationDate\s*\(D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/
    );
    const producerMatch = sample.match(/\/Producer\s*\(([^)]{1,120})\)/);
    const creatorMatch = sample.match(/\/Creator\s*\(([^)]{1,120})\)/);
    const hasXmp = sample.includes("x:xmpmeta") || sample.includes("xmp:CreateDate");

    let createdIso: string | null = null;
    if (creationMatch) {
      const isoTry = `${creationMatch[1]}-${creationMatch[2]}-${creationMatch[3]}T${creationMatch[4]}:${creationMatch[5]}:${creationMatch[6]}Z`;
      const d = new Date(isoTry);
      if (!Number.isNaN(d.getTime())) createdIso = d.toISOString();
    }

    const status =
      createdIso && (producerMatch || creatorMatch)
        ? "INTACT"
        : createdIso || producerMatch || creatorMatch || hasXmp
        ? "PARTIAL"
        : "STRIPPED";

    return {
      metadataStatus: status,
      exifSummary: {
        format: "PDF",
        hasCreationDate: Boolean(createdIso),
        producer: producerMatch ? producerMatch[1] : null,
        creator: creatorMatch ? creatorMatch[1] : null,
        hasXmpMetadata: hasXmp,
      },
      documentCreatedAt: createdIso,
    };
  }

  if (isPng) {
    const head = buf.subarray(0, Math.min(buf.length, 65536)).toString("latin1");
    const hasExif = head.includes("eXIf") || head.includes("tIME") || head.includes("iTXt");
    return {
      metadataStatus: hasExif ? "PARTIAL" : "STRIPPED",
      exifSummary: { format: "PNG", hasChunkMetadata: hasExif },
      documentCreatedAt: null,
    };
  }

  return {
    metadataStatus: "UNKNOWN",
    exifSummary: { format: contentType || "binary" },
    documentCreatedAt: null,
  };
}

export const watchtowerRepo = {
  async getDashboardData(): Promise<WatchtowerDashboardData> {
    const nowIso = new Date().toISOString();
    if (!isSupabaseServiceRoleConfigured()) {
      return {
        generatedAt: nowIso,
        targets: TARGET_CATALOG.map((t) => ({
          targetKey: t.key,
          label: t.label,
          url: t.url,
          latestStatus: "PENDING",
          latestHttpStatus: null,
          latestLatencyMs: null,
          latestCheckedAt: null,
          hostingProvider: null,
          resolvedIp: null,
          tlsSha256: null,
          checks24h: 0,
          upCount24h: 0,
          slowCount24h: 0,
          errorCount24h: 0,
          timeoutCount24h: 0,
          downCount24h: 0,
          uptimePct24h: null,
          avgLatencyMs24h: null,
          vantageSplitWarning: false,
          ngPulseCount24h: 0,
        })),
        totals24h: {
          totalProbes: 0,
          problems24h: 0,
          timeouts24h: 0,
          slowSpells24h: 0,
          httpErrors24h: 0,
          downChecks24h: 0,
          activeIncidents: 0,
          schemaChanges: 0,
          infraSwitches: 0,
          filesAudited: 0,
          filesMetadataStripped: 0,
          silentSwapsDetected: 0,
        },
        recentProbes: [],
        incidents: [],
        infraFingerprints: [],
        schemaSnapshots: [],
        fileObservations: [],
        anomalies: [],
        broadcasts: [],
      };
    }

    const admin = createSupabaseAdminClient();
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    async function fetchProbes24h() {
      const all: Array<{
        target_key: string;
        vantage: string;
        status: string;
        http_status: number | null;
        latency_ms: number | null;
        resolved_ip: string | null;
        asn_label: string | null;
        tls_sha256: string | null;
        checked_at: string;
      }> = [];
      const pageSize = 1000;
      for (let offset = 0; offset < 6000; offset += pageSize) {
        const { data: chunk, error } = await admin
          .from("irev_uptime_probes")
          .select(
            "target_key, vantage, status, http_status, latency_ms, resolved_ip, asn_label, tls_sha256, checked_at"
          )
          .gte("checked_at", since24h)
          .order("checked_at", { ascending: false })
          .range(offset, offset + pageSize - 1);
        if (error || !chunk || chunk.length === 0) break;
        all.push(...chunk);
        if (chunk.length < pageSize) break;
      }
      return all;
    }

    const [
      probes,
      incidentsRes,
      infraRes,
      schemaRes,
      filesRes,
      anomaliesRes,
      broadcastsRes,
    ] = await Promise.all([
      fetchProbes24h(),
      admin
        .from("irev_incidents")
        .select(
          "id, incident_code, target_key, incident_type, started_at, resolved_at, failed_probe_count, factual_summary, is_active"
        )
        .order("started_at", { ascending: false })
        .limit(25),
      admin
        .from("irev_infra_fingerprints")
        .select("*")
        .order("observed_at", { ascending: false })
        .limit(20),
      admin
        .from("irev_schema_snapshots")
        .select("*")
        .order("observed_at", { ascending: false })
        .limit(20),
      admin
        .from("irev_file_observations")
        .select("*")
        .order("last_checked_at", { ascending: false })
        .limit(30),
      admin
        .from("integrity_anomalies")
        .select("*")
        .eq("is_public", true)
        .order("detected_at", { ascending: false })
        .limit(30),
      admin
        .from("watchtower_broadcasts")
        .select("*")
        .in("approval_status", ["APPROVED", "PUBLISHED"])
        .order("created_at", { ascending: false })
        .limit(15),
    ]);

    let totalProbes = 0;
    let timeouts24h = 0;
    let slowSpells24h = 0;
    let httpErrors24h = 0;
    let downChecks24h = 0;

    const targets: WatchtowerTargetSummary[] = TARGET_CATALOG.map((cat) => {
      const rows = probes.filter((p) => p.target_key === cat.key);
      // Use ONLY signed server probes (OVH_DIRECT + NYM_MIXNET) for official uptime/problem totals so crowdsourced pulses cannot spoof an outage
      const serverRows = rows.filter((p) => p.vantage !== "NG_CITIZEN_PULSE");
      const directRows = rows.filter((p) => p.vantage === "OVH_DIRECT");
      const ngPulses = rows.filter((p) => p.vantage === "NG_CITIZEN_PULSE");
      // Prefer direct vantage for raw HTTP latency display (Nym adds 3-hop mix delay)
      const latest = directRows[0] ?? serverRows[0] ?? null;

      let up = 0;
      let slow = 0;
      let err = 0;
      let to = 0;
      let down = 0;
      let latSum = 0;
      let latCnt = 0;

      for (const r of serverRows) {
        totalProbes += 1;
        if (r.status === "UP") up += 1;
        else if (r.status === "SLOW") {
          slow += 1;
          slowSpells24h += 1;
        } else if (r.status === "HTTP_ERROR") {
          err += 1;
          httpErrors24h += 1;
        } else if (r.status === "TIMEOUT") {
          to += 1;
          timeouts24h += 1;
        } else if (r.status === "DOWN") {
          down += 1;
          downChecks24h += 1;
        }
        if (typeof r.latency_ms === "number" && r.latency_ms >= 0) {
          latSum += r.latency_ms;
          latCnt += 1;
        }
      }

      const latestDirect = rows.find((r) => r.vantage === "OVH_DIRECT");
      const latestNym = rows.find((r) => r.vantage === "NYM_MIXNET");
      const vantageSplit =
        Boolean(latestDirect && latestNym) &&
        (latestDirect!.status === "UP" || latestDirect!.status === "SLOW") !==
          (latestNym!.status === "UP" || latestNym!.status === "SLOW");

      const checks = serverRows.length;
      const reachable = up + slow;
      const uptimePct =
        checks > 0 ? Math.round((reachable / checks) * 1000) / 10 : null;

      return {
        targetKey: cat.key,
        label: cat.label,
        url: cat.url,
        latestStatus: (latest?.status as WatchtowerProbeStatus) ?? "PENDING",
        latestHttpStatus: latest?.http_status ?? null,
        latestLatencyMs: latest?.latency_ms ?? null,
        latestCheckedAt: latest?.checked_at ?? null,
        hostingProvider: latest?.asn_label ?? null,
        resolvedIp: latest?.resolved_ip ?? null,
        tlsSha256: latest?.tls_sha256 ?? null,
        checks24h: checks,
        upCount24h: up,
        slowCount24h: slow,
        errorCount24h: err,
        timeoutCount24h: to,
        downCount24h: down,
        uptimePct24h: uptimePct,
        avgLatencyMs24h: latCnt > 0 ? Math.round(latSum / latCnt) : null,
        vantageSplitWarning: vantageSplit,
        ngPulseCount24h: ngPulses.length,
      };
    });

    const infraRows = infraRes.data ?? [];
    const schemaRows = schemaRes.data ?? [];
    const fileRows = filesRes.data ?? [];
    const anomalyRows = anomaliesRes.data ?? [];
    const broadcastRows = broadcastsRes.data ?? [];

    const infraSwitches = infraRows.filter(
      (r) =>
        r.change_type !== "BASELINE" &&
        r.change_type !== "UNCHANGED" &&
        r.change_type !== "ROUTINE_CDN_ROTATION"
    ).length;

    const schemaChanges = schemaRows.filter((r) => r.is_change_event).length;
    const filesMetadataStripped = fileRows.filter(
      (r) => r.metadata_status === "STRIPPED"
    ).length;
    const silentSwapsDetected = fileRows.filter((r) => r.swap_detected).length;

    const incidentRows = incidentsRes.data ?? [];
    const activeIncidentsCount = incidentRows.filter((i) => i.is_active).length;

    const recentProbes: WatchtowerRecentProbeItem[] = probes
      .slice(0, 60)
      .map((p) => ({
        targetKey: String(p.target_key),
        vantage:
          p.vantage === "NYM_MIXNET"
            ? "NYM_MIXNET"
            : p.vantage === "NG_CITIZEN_PULSE"
            ? "NG_CITIZEN_PULSE"
            : "PRIMARY_CLOUD",
        status: String(p.status),
        httpStatus: typeof p.http_status === "number" ? p.http_status : null,
        latencyMs: typeof p.latency_ms === "number" ? p.latency_ms : null,
        hostingProvider: p.asn_label ? String(p.asn_label) : null,
        checkedAt: String(p.checked_at),
      }));

    return {
      generatedAt: nowIso,
      targets,
      totals24h: {
        totalProbes,
        problems24h: timeouts24h + slowSpells24h + httpErrors24h + downChecks24h,
        timeouts24h,
        slowSpells24h,
        httpErrors24h,
        downChecks24h,
        activeIncidents: activeIncidentsCount,
        schemaChanges,
        infraSwitches,
        filesAudited: fileRows.length,
        filesMetadataStripped,
        silentSwapsDetected,
      },
      recentProbes,
      incidents: incidentRows.map((i) => ({
        id: String(i.id),
        incidentCode: String(i.incident_code),
        targetKey: String(i.target_key),
        incidentType: String(i.incident_type),
        startedAt: String(i.started_at),
        resolvedAt: i.resolved_at ? String(i.resolved_at) : null,
        failedProbeCount: Number(i.failed_probe_count ?? 0),
        factualSummary: String(i.factual_summary),
        isActive: Boolean(i.is_active),
      })),
      infraFingerprints: infraRows.map((r) => ({
        id: String(r.id),
        targetKey: String(r.target_key),
        domainName: String(r.domain_name),
        dnsARecords: Array.isArray(r.dns_a_records) ? r.dns_a_records : [],
        dnsNsRecords: Array.isArray(r.dns_ns_records) ? r.dns_ns_records : [],
        asnNumber: r.asn_number ? String(r.asn_number) : null,
        hostingProvider: r.hosting_provider ? String(r.hosting_provider) : null,
        tlsCertSha256: r.tls_cert_sha256 ? String(r.tls_cert_sha256) : null,
        tlsIssuer: r.tls_issuer ? String(r.tls_issuer) : null,
        tlsValidTo: r.tls_valid_to ? String(r.tls_valid_to) : null,
        htmlSha256: r.html_sha256 ? String(r.html_sha256) : null,
        jsBundleUrls: Array.isArray(r.js_bundle_urls) ? r.js_bundle_urls : [],
        jsBundleSha256: r.js_bundle_sha256 ? String(r.js_bundle_sha256) : null,
        extractedApiOrigins: Array.isArray(r.extracted_api_origins)
          ? r.extracted_api_origins
          : [],
        ctLogNewSubdomains: Array.isArray(r.ct_log_new_subdomains)
          ? r.ct_log_new_subdomains
          : [],
        changeType: String(r.change_type),
        factualSummary: String(r.factual_summary),
        observedAt: String(r.observed_at),
      })),
      schemaSnapshots: schemaRows.map((r) => ({
        id: String(r.id),
        endpointKey: String(r.endpoint_key),
        endpointUrl: String(r.endpoint_url),
        schemaSha256: String(r.schema_sha256),
        addedFields: Array.isArray(r.added_fields) ? r.added_fields : [],
        removedFields: Array.isArray(r.removed_fields) ? r.removed_fields : [],
        isChangeEvent: Boolean(r.is_change_event),
        factualSummary: String(r.factual_summary),
        observedAt: String(r.observed_at),
      })),
      fileObservations: fileRows.map((r) => ({
        id: String(r.id),
        sourceUrl: String(r.source_url),
        contentType: r.content_type ? String(r.content_type) : null,
        byteSize: typeof r.byte_size === "number" ? r.byte_size : null,
        firstSha256: String(r.first_sha256),
        latestSha256: String(r.latest_sha256),
        swapDetected: Boolean(r.swap_detected),
        swapCount: Number(r.swap_count ?? 0),
        metadataStatus: r.metadata_status,
        exifSummary:
          r.exif_summary && typeof r.exif_summary === "object"
            ? (r.exif_summary as Record<string, unknown>)
            : {},
        documentCreatedAt: r.document_created_at
          ? String(r.document_created_at)
          : null,
        prePollTimestampFlag: Boolean(r.pre_poll_timestamp_flag),
        firstSeenAt: String(r.first_seen_at),
        lastCheckedAt: String(r.last_checked_at),
      })),
      anomalies: anomalyRows.map((r) => ({
        id: String(r.id),
        ruleCode: String(r.rule_code),
        severity: r.severity,
        sourceModule: String(r.source_module),
        title: String(r.title),
        factualSummary: String(r.factual_summary),
        evidencePayload:
          r.evidence_payload && typeof r.evidence_payload === "object"
            ? (r.evidence_payload as Record<string, unknown>)
            : {},
        merkleCheckpointId: r.merkle_checkpoint_id
          ? String(r.merkle_checkpoint_id)
          : null,
        detectedAt: String(r.detected_at),
      })),
      broadcasts: broadcastRows.map((r) => ({
        id: String(r.id),
        broadcastCode: String(r.broadcast_code),
        category: String(r.category),
        severity: r.severity,
        headline: String(r.headline),
        factualSubhead: String(r.factual_subhead),
        xCopy: String(r.x_copy),
        facebookCopy: String(r.facebook_copy),
        whatsappCopy: String(r.whatsapp_copy),
        evidenceUrl: String(r.evidence_url),
        createdAt: String(r.created_at),
      })),
    };
  },

  async recordCitizenNetworkPulse(input: {
    targetKey: WatchtowerTargetKey;
    reachable: boolean;
    latencyMs: number | null;
    countryCode: string | null;
  }) {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Watchtower storage unavailable.");
    }
    const cat = TARGET_CATALOG.find((t) => t.key === input.targetKey);
    if (!cat) throw new Error("Unknown Watchtower target.");

    const safeLat =
      typeof input.latencyMs === "number" &&
      Number.isFinite(input.latencyMs) &&
      input.latencyMs >= 0 &&
      input.latencyMs <= 30000
        ? Math.round(input.latencyMs)
        : null;

    const status: WatchtowerProbeStatus = !input.reachable
      ? "TIMEOUT"
      : safeLat !== null && safeLat >= cat.slowThresholdMs
      ? "SLOW"
      : "UP";

    const admin = createSupabaseAdminClient();
    const { error } = await admin.from("irev_uptime_probes").insert({
      target_key: cat.key,
      target_label: cat.label,
      target_url: cat.url,
      vantage: "NG_CITIZEN_PULSE",
      country_code: (input.countryCode || "UNK").slice(0, 4).toUpperCase(),
      status,
      latency_ms: safeLat,
      response_headers: { pulse: "browser_head_timing" },
    });
    if (error) throw new Error(error.message);
    return { status, latencyMs: safeLat };
  },

  async verifyAndTrackPublicInecFile(rawUrl: string): Promise<{
    cached: boolean;
    observation: WatchtowerFileObservationItem;
  }> {
    if (!isSupabaseServiceRoleConfigured()) {
      throw new Error("Watchtower storage unavailable.");
    }
    const parsed = await validatePublicInecAssetUrl(rawUrl);
    const normalizedUrl = parsed.toString();
    const admin = createSupabaseAdminClient();

    const { data: existing } = await admin
      .from("irev_file_observations")
      .select("*")
      .eq("source_url", normalizedUrl)
      .maybeSingle();

    // 30-minute fetch deduplication guard so public users can never hammer INEC via VoteTrace
    if (
      existing &&
      Date.now() - new Date(String(existing.last_checked_at)).getTime() <
        30 * 60 * 1000
    ) {
      return {
        cached: true,
        observation: {
          id: String(existing.id),
          sourceUrl: String(existing.source_url),
          contentType: existing.content_type ? String(existing.content_type) : null,
          byteSize: typeof existing.byte_size === "number" ? existing.byte_size : null,
          firstSha256: String(existing.first_sha256),
          latestSha256: String(existing.latest_sha256),
          swapDetected: Boolean(existing.swap_detected),
          swapCount: Number(existing.swap_count ?? 0),
          metadataStatus: existing.metadata_status,
          exifSummary: (existing.exif_summary as Record<string, unknown>) ?? {},
          documentCreatedAt: existing.document_created_at
            ? String(existing.document_created_at)
            : null,
          prePollTimestampFlag: Boolean(existing.pre_poll_timestamp_flag),
          firstSeenAt: String(existing.first_seen_at),
          lastCheckedAt: String(existing.last_checked_at),
        },
      };
    }

    // Fetch strictly without automatic cross-host redirects (redirect: "manual")
    const res = await fetch(normalizedUrl, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
      headers: {
        "User-Agent":
          "VoteTraceWatchtower/1.0 (+https://votetrace.ng/irev-monitor)",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error("Redirect without Location header blocked.");
      const nextUrl = new URL(loc, normalizedUrl);
      await validatePublicInecAssetUrl(nextUrl.toString());
      throw new Error(
        `Target redirected to ${nextUrl.toString()}. Paste the final public file URL directly to verify.`
      );
    }

    if (!res.ok) {
      throw new Error(
        `Public INEC endpoint returned HTTP ${res.status} for that file.`
      );
    }

    const contentType = res.headers.get("content-type");
    const ctLower = (contentType || "").toLowerCase();
    if (ctLower.includes("text/html")) {
      throw new Error(
        "That URL returned an HTML webpage rather than a PDF or image result sheet. Paste the direct PDF or image file URL."
      );
    }

    // Stream with hard 15 MB cap against zip/memory bombs
    const MAX_BYTES = 15 * 1024 * 1024;
    const reader = res.body?.getReader();
    if (!reader) throw new Error("Empty response body from public endpoint.");
    const chunks: Buffer[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) {
        await reader.cancel();
        throw new Error("File exceeds the 15 MB forensic verification limit.");
      }
      chunks.push(Buffer.from(value));
    }

    const buf = Buffer.concat(chunks);
    const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
    const meta = inspectDocumentMetadata(buf, contentType);
    const nowIso = new Date().toISOString();

    if (!existing) {
      const { data: inserted, error } = await admin
        .from("irev_file_observations")
        .insert({
          source_url: normalizedUrl,
          content_type: contentType,
          byte_size: buf.length,
          first_sha256: sha256,
          latest_sha256: sha256,
          swap_detected: false,
          swap_count: 0,
          metadata_status: meta.metadataStatus,
          exif_summary: meta.exifSummary,
          document_created_at: meta.documentCreatedAt,
          pre_poll_timestamp_flag: false,
          first_seen_at: nowIso,
          last_checked_at: nowIso,
        })
        .select("*")
        .single();
      if (error) throw new Error(error.message);

      return {
        cached: false,
        observation: {
          id: String(inserted.id),
          sourceUrl: String(inserted.source_url),
          contentType: inserted.content_type ? String(inserted.content_type) : null,
          byteSize: typeof inserted.byte_size === "number" ? inserted.byte_size : null,
          firstSha256: String(inserted.first_sha256),
          latestSha256: String(inserted.latest_sha256),
          swapDetected: Boolean(inserted.swap_detected),
          swapCount: Number(inserted.swap_count ?? 0),
          metadataStatus: inserted.metadata_status,
          exifSummary: (inserted.exif_summary as Record<string, unknown>) ?? {},
          documentCreatedAt: inserted.document_created_at
            ? String(inserted.document_created_at)
            : null,
          prePollTimestampFlag: Boolean(inserted.pre_poll_timestamp_flag),
          firstSeenAt: String(inserted.first_seen_at),
          lastCheckedAt: String(inserted.last_checked_at),
        },
      };
    }

    const prevLatest = String(existing.latest_sha256);
    const swappedNow = prevLatest !== sha256;
    const swapHistory = Array.isArray(existing.swap_history)
      ? [...existing.swap_history]
      : [];
    if (swappedNow) {
      swapHistory.push({
        detectedAt: nowIso,
        previousSha256: prevLatest,
        newSha256: sha256,
        newByteSize: buf.length,
      });
    }

    const newSwapDetected = Boolean(existing.swap_detected) || swappedNow;
    const newSwapCount = Number(existing.swap_count ?? 0) + (swappedNow ? 1 : 0);

    const { data: updated, error: upErr } = await admin
      .from("irev_file_observations")
      .update({
        content_type: contentType,
        byte_size: buf.length,
        latest_sha256: sha256,
        swap_detected: newSwapDetected,
        swap_count: newSwapCount,
        swap_history: swapHistory,
        metadata_status: meta.metadataStatus,
        exif_summary: meta.exifSummary,
        document_created_at: meta.documentCreatedAt,
        last_checked_at: nowIso,
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (upErr) throw new Error(upErr.message);

    if (swappedNow) {
      await admin.from("integrity_anomalies").upsert(
        {
          dedupe_key: `swap:${existing.id}:${sha256.slice(0, 24)}`,
          rule_code: "SILENT_FILE_SWAP",
          severity: "CRITICAL",
          source_module: "MODULE_C_FILE_WATCHER",
          title: "Public IReV File Hash Changed After First Observation",
          factual_summary: `Public file at ${normalizedUrl} changed SHA-256 from ${prevLatest.slice(
            0,
            16
          )}... to ${sha256.slice(0, 16)}... after initial snapshot on ${existing.first_seen_at}.`,
          evidence_payload: {
            sourceUrl: normalizedUrl,
            firstSha256: existing.first_sha256,
            previousSha256: prevLatest,
            newSha256: sha256,
            firstSeenAt: existing.first_seen_at,
            swapDetectedAt: nowIso,
          },
          is_public: true,
        },
        { onConflict: "dedupe_key" }
      );
    }

    return {
      cached: false,
      observation: {
        id: String(updated.id),
        sourceUrl: String(updated.source_url),
        contentType: updated.content_type ? String(updated.content_type) : null,
        byteSize: typeof updated.byte_size === "number" ? updated.byte_size : null,
        firstSha256: String(updated.first_sha256),
        latestSha256: String(updated.latest_sha256),
        swapDetected: Boolean(updated.swap_detected),
        swapCount: Number(updated.swap_count ?? 0),
        metadataStatus: updated.metadata_status,
        exifSummary: (updated.exif_summary as Record<string, unknown>) ?? {},
        documentCreatedAt: updated.document_created_at
          ? String(updated.document_created_at)
          : null,
        prePollTimestampFlag: Boolean(updated.pre_poll_timestamp_flag),
        firstSeenAt: String(updated.first_seen_at),
        lastCheckedAt: String(updated.last_checked_at),
      },
    };
  },
};
