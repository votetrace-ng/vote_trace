import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/data/blog-posts";
import { CIVIC_GUIDES } from "@/data/civic-guides";
import { electoralRepo } from "@/lib/electoral-repo";
import { SITE_URL } from "@/lib/seo";
import { getStateSlug, slugifySegment } from "@/lib/seo-slugs";
import {
  createSupabaseAdminClient,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase-server";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "hourly", priority: 1.0 },
    { url: `${SITE_URL}/irev-monitor`, lastModified: now, changeFrequency: "hourly", priority: 0.96 },
    { url: `${SITE_URL}/elections`, lastModified: now, changeFrequency: "hourly", priority: 0.95 },
    { url: `${SITE_URL}/dashboard`, lastModified: now, changeFrequency: "hourly", priority: 0.95 },
    { url: `${SITE_URL}/polling-units`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/candidates`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/guides`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.92 },
    { url: `${SITE_URL}/parties`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/map`, lastModified: now, changeFrequency: "hourly", priority: 0.85 },
    { url: `${SITE_URL}/discrepancies`, lastModified: now, changeFrequency: "hourly", priority: 0.85 },
    { url: `${SITE_URL}/assistant`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/integrity`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE_URL}/partners`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/partners/briefing`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  // Evergreen 2027 Election & Evidence Civic Guides
  const guideRoutes: MetadataRoute.Sitemap = CIVIC_GUIDES.map((guide) => ({
    url: `${SITE_URL}/guides/${guide.slug}`,
    lastModified: new Date(guide.updatedAt || now),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  // Non-partisan 2027 Election Civic Blog briefings
  const blogRoutes: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt || post.publishedAt || now),
    changeFrequency: "weekly",
    priority: 0.88,
  }));

  // Programmatic State, LGA (774), and Political Party (22) SEO pages
  const programmaticRoutes: MetadataRoute.Sitemap = [];
  try {
    const [states, parties, lgas] = await Promise.all([
      electoralRepo.getStatesLive(),
      electoralRepo.getPoliticalPartiesLive(),
      electoralRepo.getLocalGovernmentsLive(),
    ]);

    const stateSlugById = new Map<number, string>();
    for (const s of states) {
      const sSlug = getStateSlug(s.name);
      stateSlugById.set(s.id, sSlug);
      programmaticRoutes.push({
        url: `${SITE_URL}/elections/${sSlug}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.85,
      });
    }

    for (const lga of lgas) {
      const sSlug = stateSlugById.get(lga.stateId);
      if (!sSlug) continue;
      programmaticRoutes.push({
        url: `${SITE_URL}/elections/${sSlug}/${slugifySegment(lga.name)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }

    for (const party of parties) {
      programmaticRoutes.push({
        url: `${SITE_URL}/parties/${slugifySegment(party.acronym)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.85,
      });
    }
  } catch {
    // Gracefully keep static + guide routes during offline build
  }

  const dynamicRoutes: MetadataRoute.Sitemap = [];
  if (isSupabaseServiceRoleConfigured()) {
    try {
      const admin = createSupabaseAdminClient();
      const { data: discrepancies } = await admin
        .from("discrepancy_reports")
        .select("id, updated_at, created_at")
        .order("created_at", { ascending: false })
        .limit(200);

      for (const row of discrepancies ?? []) {
        dynamicRoutes.push({
          url: `${SITE_URL}/discrepancies/${encodeURIComponent(row.id)}`,
          lastModified: new Date(row.updated_at || row.created_at || now),
          changeFrequency: "daily",
          priority: 0.7,
        });
      }
    } catch {
      // Gracefully keep static + programmatic routes during offline build
    }
  }

  return [
    ...staticRoutes,
    ...guideRoutes,
    ...blogRoutes,
    ...programmaticRoutes,
    ...dynamicRoutes,
  ];
}
