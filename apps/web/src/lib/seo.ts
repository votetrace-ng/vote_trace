import type { Metadata } from "next";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://votetrace.ng"
).replace(/\/+$/, "");

export const SITE_NAME = "VoteTrace Nigeria";
export const WHATSAPP_CHANNEL_URL =
  "https://whatsapp.com/channel/0029Vb9VvfZKAwEc4T3ed30y";
export const GITHUB_REPO_URL = "https://github.com/votetrace-ng/vote_trace";
export const X_PROFILE_URL =
  process.env.NEXT_PUBLIC_X_URL?.trim() || "https://x.com/votetrace";
export const FACEBOOK_PAGE_URL =
  process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() ||
  "https://www.facebook.com/votetrace";
export const FACEBOOK_GROUP_URL =
  process.env.NEXT_PUBLIC_FACEBOOK_GROUP_URL?.trim() ||
  "https://www.facebook.com/groups/votetrace";
export const DEFAULT_OG_IMAGE = "/og/votetrace-default.jpg?v=4";

export const CORE_SEO_KEYWORDS = [
  "VoteTrace Nigeria",
  "2027 Nigerian general election results",
  "INEC polling unit lookup Nigeria",
  "Form EC8A verification",
  "Nigeria 176846 polling units",
  "2027 Nigeria presidential candidates list INEC",
  "INEC registered political parties 2027",
  "Nigeria election transparency platform",
  "citizen polling unit result verification",
  "INEC IReV comparison",
  "Nigeria election discrepancies tracker",
  "Evidence Act Section 84 digital election proof",
  "NDPA 2023 citizen observer privacy",
  "Nigeria 2027 election results live",
  "how to check polling unit Nigeria",
  "APC PDP LP NNPP 2027 candidates",
  "sakamakon zaben Najeriya 2027",
  "rumfar zabe INEC",
  "esi idibo Naijiria 2027",
  "ibudo idibo INEC",
  "nsonaazu ntuli aka Naijiria 2027",
  "ebe ntuli aka INEC",
  "Nigeria 2027 election date January 16 February 6",
  "INEC IReV result viewing portal 2027",
  "BVAS accreditation and PVC collection Nigeria",
  "INEC polling unit locator and VIN check",
  "Nigeria election results tracker live",
  "Zaben Nigeria 2027 sakamakon zabe",
  "Katin zabe PVC da wurin zabe",
  "Eto idibo Naijiria 2027 esi idibo",
  "Bawo ni mo se le wa ile idibo mi",
  "Ntuli aka Naijiria 2027 nsonaazu",
  "Otu esi acho ebe vootu gi",
  "How to find my polling unit Nigeria Pidgin",
  "INEC PVC collection deadline December 31 2026",
  "INEC downloadable PVC cvr.inecnigeria.org",
  "Nigeria 2027 presidential candidates final INEC list 18 parties",
  "Nigeria 2027 election voting time 8:30 AM 2:30 PM",
  "INEC 2:30 PM queue rule Nigeria 2027",
  "APC ADC NDC PDP LP SDP AAC APM 2027 presidential election",
  "how to vote Nigeria 2027 step by step BVAS",
  "can I take photo of Form EC8A Nigeria election",
];

function clampSeoText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > Math.floor(maxLen * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[,:;.\-]+$/, "").trim()}.`;
}

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
  ogImage?: string;
  ogAlt?: string;
}): Metadata {
  const canonicalPath = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const ogImg = input.ogImage || DEFAULT_OG_IMAGE;
  const ogAlt =
    input.ogAlt ||
    "VoteTrace Nigeria Index Fingerprint Logo and 2027 Citizen Election Evidence Ledger";
  // Root layout template appends " | VoteTrace Nigeria" (20 chars); keep total <= 69 chars for Bing/Google.
  const safeTitle = clampSeoText(input.title, 49).replace(/\.$/, "");
  const safeDescription = clampSeoText(input.description, 156);

  return {
    title: safeTitle,
    description: safeDescription,
    keywords: input.keywords
      ? [...input.keywords, "VoteTrace Nigeria", "2027 Nigerian General Elections"]
      : undefined,
    alternates: {
      canonical: canonicalPath,
    },
    robots: input.noIndex
      ? { index: false, follow: false, nocache: true }
      : { index: true, follow: true },
    openGraph: {
      title: `${safeTitle} | ${SITE_NAME}`,
      description: safeDescription,
      url: canonicalPath,
      siteName: SITE_NAME,
      locale: "en_NG",
      type: "website",
      images: [
        {
          url: ogImg,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@votetrace",
      creator: "@votetrace",
      title: `${input.title} | ${SITE_NAME}`,
      description: input.description,
      images: [ogImg],
    },
  };
}

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon-512.png`,
    email: "admin@votetrace.ng",
    sameAs: [
      GITHUB_REPO_URL,
      WHATSAPP_CHANNEL_URL,
      X_PROFILE_URL,
      FACEBOOK_PAGE_URL,
    ],
    description:
      "Independent, non-partisan citizen election result documentation, cryptographic evidence preservation, and official INEC collation reconciliation platform for Nigeria.",
    areaServed: {
      "@type": "Country",
      name: "Nigeria",
    },
  };
}

export function buildWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: ["en-NG", "ha", "yo", "ig", "pcm"],
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/polling-units?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildDatasetJsonLd(input: {
  name: string;
  description: string;
  path: string;
  keywords: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: input.name,
    description: input.description,
    url: `${SITE_URL}${input.path}`,
    keywords: input.keywords,
    spatialCoverage: {
      "@type": "Place",
      name: "Federal Republic of Nigeria (36 States and FCT)",
    },
    creator: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    isBasedOn: "https://www.inecnigeria.org",
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
    })),
  };
}

export function buildFaqJsonLd(
  faqs: Array<{ question: string; answer: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildArticleJsonLd(input: {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified: string;
  keywords: string[];
}) {
  const canonicalPath = input.path.startsWith("/") ? input.path : `/${input.path}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.headline,
    description: input.description,
    url: `${SITE_URL}${canonicalPath}`,
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    keywords: input.keywords,
    inLanguage: "en-NG",
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icons/icon-512.png`,
      },
    },
  };
}

export function buildBlogPostingJsonLd(input: {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified: string;
  authorName: string;
  articleSection: string;
  keywords: string[];
}) {
  const canonicalPath = input.path.startsWith("/") ? input.path : `/${input.path}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.headline,
    description: input.description,
    url: `${SITE_URL}${canonicalPath}`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}${canonicalPath}`,
    },
    image: DEFAULT_OG_IMAGE,
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    articleSection: input.articleSection,
    keywords: input.keywords,
    inLanguage: "en-NG",
    author: {
      "@type": "Organization",
      name: input.authorName,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icons/icon-512.png`,
      },
    },
  };
}
