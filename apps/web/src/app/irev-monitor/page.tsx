import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { WatchtowerClient } from "@/components/watchtower-client";
import {
  buildBreadcrumbJsonLd,
  buildDatasetJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { watchtowerRepo } from "@/lib/watchtower-repo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Live INEC IReV Status, Server & Over-Voting Monitor",
  description:
    "24/7 public monitor for INEC IReV uptime, server/DNS/SSL/JS-bundle changes, result-sheet EXIF metadata audits, silent file swaps, and 2027 over-voting alerts.",
  path: "/irev-monitor",
  ogImage: "/api/v1/watchtower/card/live",
  ogAlt: "VoteTrace Nigeria 24/7 Live INEC IReV & Server Integrity Watchtower",
  keywords: [
    "INEC IReV status monitor live",
    "is INEC IReV down today",
    "INEC server change monitor Nigeria 2027",
    "IReV EXIF metadata and result swap checker",
    "Nigeria 2027 over-voting tracker",
  ],
});

export default async function IrevMonitorPage() {
  const initialData = await watchtowerRepo.getDashboardData();

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-12">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "24/7 IReV & Server Watchtower", path: "/irev-monitor" },
        ])}
      />
      <JsonLd
        data={buildDatasetJsonLd({
          name: "VoteTrace Nigeria 24/7 INEC IReV & Server Integrity Watchtower",
          description:
            "Real-time passive public telemetry tracking INEC IReV uptime, DNS/ASN/TLS/JS-bundle fingerprints, public result-sheet SHA-256 hashes, EXIF metadata status, and statutory over-voting anomalies.",
          path: "/irev-monitor",
          keywords: [
            "INEC IReV status",
            "Nigeria 2027 election server monitor",
            "Form EC8A SHA-256 verification",
          ],
        })}
      />

      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[1.3px] text-vt-secondary"
      >
        <Link href="/" className="hover:text-vt-green">
          Home
        </Link>
        <span>/</span>
        <span className="font-bold text-vt-white">
          24/7 IReV &amp; Server Watchtower
        </span>
      </nav>

      <header className="mb-8 border-b border-vt-frame pb-6">
        <span className="vt-mono-label text-vt-green">
          LIVE 24/7 PUBLIC INFRASTRUCTURE &amp; INTEGRITY RADAR
        </span>
        <h1 className="mt-2 font-display text-3xl tracking-wide text-vt-white sm:text-5xl">
          INEC IREV, SERVER &amp; OVER-VOTING WATCHTOWER
        </h1>
        <p className="mt-3 max-w-3xl font-sans text-base leading-relaxed text-vt-muted">
          Continuous passive monitoring of public INEC and IReV servers for downtime, backend server or code switches, stripped EXIF metadata, silent result-sheet replacements, and statutory over-voting ahead of January 16 and February 6, 2027.
        </p>
      </header>

      <WatchtowerClient initialData={initialData} />
    </div>
  );
}
