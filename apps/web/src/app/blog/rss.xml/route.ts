import { getSortedBlogPosts } from "@/data/blog-posts";
import { CIVIC_GUIDES } from "@/data/civic-guides";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const blogItems = getSortedBlogPosts().map((post) => ({
    title: post.title,
    link: `${SITE_URL}/blog/${post.slug}`,
    description: post.description,
    category: post.category,
    sortTs: Date.parse(post.updatedAt || post.publishedAt) || 0,
    pubDate: new Date(post.updatedAt || post.publishedAt).toUTCString(),
  }));

  const guideItems = CIVIC_GUIDES.map((guide) => ({
    title: guide.title,
    link: `${SITE_URL}/guides/${guide.slug}`,
    description: guide.description,
    category: guide.category,
    sortTs: Date.parse(guide.updatedAt || guide.publishedAt) || 0,
    pubDate: new Date(guide.updatedAt || guide.publishedAt).toUTCString(),
  }));

  const itemsXml = [...blogItems, ...guideItems]
    .sort((a, b) => b.sortTs - a.sortTs)
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
      <description>${escapeXml(item.description)}</description>
      <category>${escapeXml(item.category)}</category>
      <pubDate>${item.pubDate}</pubDate>
    </item>`
    )
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE_NAME} | 2027 Election Civic Blog & Guides`)}</title>
    <link>${escapeXml(`${SITE_URL}/blog`)}</link>
    <description>${escapeXml(
      "Strictly non-partisan Nigerian 2027 election guides, electoral law briefings, BVAS operations, and SHA-256 verification insights across 176,846 polling units."
    )}</description>
    <language>en-NG</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${SITE_URL}/blog/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(rssXml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
