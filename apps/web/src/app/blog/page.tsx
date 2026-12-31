import Link from "next/link";
import { ArrowRight, BookOpen, MapPin, MessageCircle, Rss, ShieldCheck } from "lucide-react";
import { getSortedBlogPosts } from "@/data/blog-posts";
import { CIVIC_GUIDES } from "@/data/civic-guides";
import { BlogIndexClient } from "@/components/blog-index-client";
import { JsonLd } from "@/components/json-ld";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  SITE_NAME,
  SITE_URL,
  WHATSAPP_CHANNEL_URL,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "VoteTrace Civic Blog: Nigeria 2027 Election Law, BVAS & Fact Checks",
  description:
    "Strictly non-partisan, evidence-driven briefings on Nigeria's 2027 General Elections: 25% two-thirds rule, tribunals, over-voting, Election Day rights, fake EC8A detection, and collation audits.",
  path: "/blog",
  keywords: [
    "nigeria 2027 election blog",
    "electoral act 2027 explained",
    "how to win presidential election nigeria 25 percent",
    "bvas failure election day nigeria",
    "spot fake form ec8a",
    "nigeria election tribunal process",
  ],
});

export default function CivicBlogIndexPage() {
  const sortedPosts = getSortedBlogPosts();
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "VoteTrace Nigeria Civic Blog",
    description:
      "Non-partisan 2027 Nigerian election explainers, electoral law briefings, and disinformation verification guides.",
    url: `${SITE_URL}/blog`,
    inLanguage: "en-NG",
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    hasPart: sortedPosts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: `${SITE_URL}/blog/${post.slug}`,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
    })),
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-12 lg:py-12">
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "2027 Civic Blog", path: "/blog" },
          ]),
          collectionJsonLd,
        ]}
      />

      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[1.3px] text-vt-secondary"
      >
        <Link href="/" className="hover:text-vt-green">
          Home
        </Link>
        <span>/</span>
        <span className="font-bold text-vt-white">2027 Civic Blog</span>
      </nav>

      <header className="border-b border-vt-frame pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="vt-mono-label text-vt-green">
            NON-PARTISAN 2027 ELECTION JOURNAL &amp; EVIDENCE BRIEFINGS
          </span>
          <a
            href="/blog/rss.xml"
            className="inline-flex items-center gap-1.5 rounded-ledger border border-vt-frame bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[1.2px] text-vt-green hover:border-vt-green"
          >
            <Rss className="h-3.5 w-3.5" />
            <span>RSS Feed</span>
          </a>
        </div>
        <h1 className="mt-2 font-display text-4xl tracking-wide text-vt-white sm:text-5xl">
          VOTETRACE 2027 CIVIC BLOG
        </h1>
        <p className="mt-3 max-w-3xl font-sans text-base leading-relaxed text-vt-muted">
          Deep-dive explainers on Nigerian constitutional election thresholds, Electoral Act rules,
          polling unit BVAS procedures, disinformation defense, and Form EC8A-to-EC8E collation
          audits across all 176,846 polling units.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/polling-units" className="vt-btn-primary inline-flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            <span>Adopt Your Polling Unit</span>
          </Link>
          <Link href="/guides" className="vt-btn-secondary inline-flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            <span>View {CIVIC_GUIDES.length} Reference Guides</span>
          </Link>
          <Link href="/integrity" className="vt-btn-outline inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            <span>Offline SHA-256 Verifier</span>
          </Link>
          <a
            href={WHATSAPP_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="vt-btn-outline inline-flex items-center gap-2"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Join 2027 WhatsApp Channel</span>
          </a>
        </div>
      </header>

      <BlogIndexClient posts={sortedPosts} />

      <section className="mt-12 rounded-feature border border-vt-frame bg-vt-mint-tint/40 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="vt-mono-label text-vt-green">ALSO IN THE KNOWLEDGE HUB</p>
            <h2 className="mt-1 font-sans text-2xl font-bold text-vt-white">
              Looking for Quick Checklists, Language Guides, or State Directories?
            </h2>
            <p className="mt-1 text-sm text-vt-muted">
              Browse our 9 step-by-step Civic Guides (including Hausa, Yoruba, Igbo, and Pidgin)
              and full 36 States + FCT &amp; 774 LGA tracking pages.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/guides" className="vt-btn-primary inline-flex items-center gap-1.5">
              <span>2027 Civic Guides</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/elections" className="vt-btn-secondary inline-flex items-center gap-1.5">
              <span>All 37 States</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
