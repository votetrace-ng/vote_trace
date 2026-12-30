import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/seo";
import { watchtowerRepo } from "@/lib/watchtower-repo";

export const dynamic = "force-dynamic";

function escXml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET() {
  const data = await watchtowerRepo.getDashboardData();
  const itemsXml = [
    ...data.broadcasts.map((b) => ({
      guid: `broadcast:${b.broadcastCode}`,
      title: `[${b.severity}] ${b.headline}`,
      desc: b.factualSubhead,
      link: `${SITE_URL}/irev-monitor#${encodeURIComponent(b.broadcastCode)}`,
      pubDate: new Date(b.createdAt).toUTCString(),
    })),
    ...data.anomalies.map((a) => ({
      guid: `anomaly:${a.id}`,
      title: `[${a.severity}] ${a.title}`,
      desc: a.factualSummary,
      link: `${SITE_URL}/irev-monitor#anomaly-${encodeURIComponent(a.id)}`,
      pubDate: new Date(a.detectedAt).toUTCString(),
    })),
  ]
    .slice(0, 35)
    .map(
      (it) => `    <item>
      <guid isPermaLink="false">${escXml(it.guid)}</guid>
      <title>${escXml(it.title)}</title>
      <link>${escXml(it.link)}</link>
      <description>${escXml(it.desc)}</description>
      <pubDate>${escXml(it.pubDate)}</pubDate>
    </item>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>VoteTrace Nigeria | 24/7 INEC IReV &amp; Server Integrity Watchtower</title>
    <link>${SITE_URL}/irev-monitor</link>
    <description>Live public telemetry on INEC IReV uptime, server/DNS/SSL/JS-bundle changes, result-sheet EXIF metadata audits, silent file swaps, and mathematical over-voting flags.</description>
    <language>en-ng</language>
    <lastBuildDate>${new Date(data.generatedAt).toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    },
  });
}
