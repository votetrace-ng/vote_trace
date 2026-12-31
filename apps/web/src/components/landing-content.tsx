"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  GitCompareArrows,
  Lock,
  Scale,
  Search,
} from "lucide-react";
import { tf, type CivicUiStrings } from "@votetrace/shared";
import { StatusPill, type CivicStatusVariant } from "@/components/status-pill";
import { SdgAlignmentSection } from "@/components/sdg-alignment-section";
import { useLocale } from "@/lib/locale-context";

const EVIDENCE_STREAM_SPECS: Array<{
  timeKey: keyof CivicUiStrings;
  kickerKey: keyof CivicUiStrings;
  headlineKey: keyof CivicUiStrings;
  deckKey: keyof CivicUiStrings;
  hashKey: keyof CivicUiStrings;
  status: CivicStatusVariant;
  accentTile: "flag" | "dark" | "slate";
}> = [
  {
    timeKey: "stream1Time",
    kickerKey: "stream1Kicker",
    headlineKey: "stream1Headline",
    deckKey: "stream1Deck",
    hashKey: "stream1Hash",
    status: "SUBMISSION_RECEIVED",
    accentTile: "dark",
  },
  {
    timeKey: "stream2Time",
    kickerKey: "stream2Kicker",
    headlineKey: "stream2Headline",
    deckKey: "stream2Deck",
    hashKey: "stream2Hash",
    status: "UNDER_VERIFICATION",
    accentTile: "slate",
  },
  {
    timeKey: "stream3Time",
    kickerKey: "stream3Kicker",
    headlineKey: "stream3Headline",
    deckKey: "stream3Deck",
    hashKey: "stream3Hash",
    status: "CORROBORATED_EVIDENCE",
    accentTile: "flag",
  },
  {
    timeKey: "stream4Time",
    kickerKey: "stream4Kicker",
    headlineKey: "stream4Headline",
    deckKey: "stream4Deck",
    hashKey: "stream4Hash",
    status: "CONFLICTING_SUBMISSIONS",
    accentTile: "dark",
  },
];

export interface LandingContentProps {
  totalPollingUnits: number;
  totalWards: number;
  totalLocalGovernments: number;
  registeredPoliticalParties: number;
  partyCount: number;
  categoryLabels: string;
  zoneRollups: Array<{
    zone: string;
    states: number;
    lgas: number;
    wards: number;
    pus: number;
  }>;
  publicPartners?: Array<{
    orgCode: string;
    name: string;
    shortName: string;
    orgType: string;
    countryCode: string;
    websiteUrl: string | null;
    logoUrl: string | null;
  }>;
}

export function LandingContent({
  totalPollingUnits,
  totalWards,
  totalLocalGovernments,
  registeredPoliticalParties,
  partyCount,
  categoryLabels,
  zoneRollups,
  publicPartners = [],
}: LandingContentProps) {
  const { t } = useLocale();

  return (
    <div className="bg-vt-canvas text-vt-white">
      {/* 1. MONUMENTAL EDITORIAL HERO */}
      <section className="border-b border-vt-frame">
        <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-12 lg:py-20">
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill
              variant="CORROBORATED_EVIDENCE"
              customLabel={t.heroBadge}
            />
            <span className="font-mono text-[11px] font-bold uppercase tracking-[1.6px] text-vt-secondary">
              {t.heroSubBadge}
            </span>
          </div>

          <p className="vt-whisper-eyebrow mt-6">{t.heroEyebrow}</p>

          <h1 className="mt-3 font-display text-[42px] uppercase leading-[0.95] tracking-[1px] text-vt-white sm:text-[68px] lg:text-[96px] xl:text-[104px]">
            {t.heroHeadlinePart1}{" "}
            <span className="text-vt-green">{t.heroHeadlineHighlight}</span>{" "}
            {t.heroHeadlinePart2}
          </h1>

          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-serif text-xl leading-relaxed text-vt-muted sm:text-[22px]">
                {t.heroDescription}
              </p>

              <div className="mt-5 rounded-tile border border-vt-frame bg-vt-slate/45 px-4 py-3.5 text-sm leading-relaxed text-vt-white">
                <p>
                  <strong>VoteTrace Nigeria</strong> (<code>votetrace.ng</code>) is an
                  independent, non-partisan, non-AI civic transparency web application for
                  documenting Nigerian polling-unit Form EC8A election results, verifying
                  SHA-256 and Merkle proofs, and comparing citizen evidence against official
                  INEC collation records.
                </p>
                <p className="mt-2 text-xs text-vt-muted">
                  <strong>No login required to explore:</strong> All public dashboards,
                  maps, polling-unit directories, candidate registers, and discrepancy reports
                  are freely accessible without an account. Optional Google Sign-In is used
                  strictly to authenticate citizen reporters who choose to submit Form EC8A
                  evidence.{" "}
                  <Link href="/privacy" className="text-vt-green underline hover:text-vt-hover">
                    Privacy Policy
                  </Link>{" "}
                  |{" "}
                  <Link href="/terms" className="text-vt-green underline hover:text-vt-hover">
                    Terms of Service
                  </Link>
                </p>
              </div>

              <form
                action="/polling-units"
                method="GET"
                className="mt-7 flex flex-col gap-3 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-vt-secondary" />
                  <input
                    type="text"
                    name="q"
                    placeholder={t.heroSearchPlaceholder}
                    aria-label={t.heroSearchPlaceholder}
                    className="vt-input w-full pl-10 font-mono text-base sm:text-xs"
                  />
                </div>
                <button type="submit" className="vt-btn-primary gap-2 shrink-0">
                  <span>{t.heroSearchButton}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/polling-units" className="vt-btn-outline">
                  {t.heroBrowseStates}
                </Link>
                <Link href="/parties" className="vt-btn-flag-outline">
                  {partyCount} {t.heroPartiesLink}
                </Link>
                <Link href="/candidates" className="vt-btn-secondary">
                  {t.heroCandidatesLink}
                </Link>
              </div>
            </div>

            {/* Spotlight Neutrality Charter Card */}
            <div className="rounded-feature border-2 border-vt-flag bg-vt-slate p-5 text-vt-white sm:p-6 lg:col-span-5 lg:p-7">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[1.8px] text-vt-flag">
                  {t.charterEyebrow}
                </span>
                <Scale className="h-5 w-5 text-vt-flag" />
              </div>
              <h2 className="mt-2 font-sans text-2xl font-bold leading-tight text-vt-white">
                {t.charterTitle}
              </h2>
              <ul className="mt-4 space-y-2.5 font-sans text-[15px] font-medium leading-snug text-vt-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-vt-flag" />
                  <span>{t.charterBullet1}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-vt-flag" />
                  <span>{t.charterBullet2}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-vt-flag" />
                  <span>{t.charterBullet3}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* National Electoral Scale Bento Strip */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-tile bg-vt-green p-6 text-white">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[1.6px] text-emerald-100">
                {t.bentoPuLabel}
              </span>
              <p className="mt-2 font-display text-[46px] leading-[0.92] tabular-nums sm:text-[54px] lg:text-[60px]">
                {totalPollingUnits.toLocaleString()}
              </p>
              <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-emerald-100">
                {t.bentoPuSub}
              </p>
            </div>

            <div className="rounded-tile bg-vt-rail p-6 text-white">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[1.6px] text-emerald-100">
                {t.bentoWardsLabel}
              </span>
              <p className="mt-2 font-display text-[46px] leading-[0.92] tabular-nums sm:text-[54px] lg:text-[60px]">
                {totalWards.toLocaleString()}
              </p>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[1.3px] text-emerald-100">
                {tf(t.bentoWardsSub, { count: totalLocalGovernments })}
              </p>
            </div>

            <div className="rounded-tile border border-vt-frame bg-white p-6 text-vt-white shadow-sm">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[1.6px] text-vt-green">
                {t.bentoFederationLabel}
              </span>
              <p className="mt-2 font-display text-[46px] leading-[0.92] tabular-nums sm:text-[54px] lg:text-[60px]">
                36 + FCT
              </p>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[1.3px] text-vt-secondary">
                {t.bentoFederationSub}
              </p>
            </div>

            <div className="rounded-tile border border-vt-frame bg-vt-slate p-6 text-vt-white">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[1.6px] text-vt-green">
                {t.bentoPartiesLabel}
              </span>
              <p className="mt-2 font-display text-[46px] leading-[0.92] tabular-nums sm:text-[54px] lg:text-[60px]">
                {registeredPoliticalParties}
              </p>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[1.3px] text-vt-muted">
                {t.bentoPartiesSub}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EVIDENCESTREAM TIMELINE */}
      <section id="evidence-stream" className="border-b border-vt-frame">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-12 lg:py-20">
          <div className="max-w-3xl">
            <span className="vt-mono-label text-vt-green">
              {t.streamEyebrow}
            </span>
            <h2 className="mt-2 font-sans text-3xl font-bold leading-tight text-vt-white sm:text-[34px]">
              {t.streamTitle}
            </h2>
            <p className="mt-3 font-sans text-base leading-relaxed text-vt-secondary">
              {t.streamDesc}
            </p>
          </div>

          <ol className="mt-10 space-y-4">
            {EVIDENCE_STREAM_SPECS.map((step) => {
              const cardSurface =
                step.accentTile === "flag"
                  ? "bg-vt-flag text-white border border-vt-flag"
                  : step.accentTile === "slate"
                  ? "bg-vt-slate text-vt-white border border-vt-frame"
                  : "bg-white text-vt-white border border-vt-frame shadow-sm";

              return (
                <li
                  key={step.kickerKey}
                  className="grid gap-3 md:grid-cols-12 md:gap-6"
                >
                  <div className="flex items-center gap-3 md:col-span-3 md:flex-col md:items-start md:border-l md:border-dashed md:border-vt-rail md:pl-4 md:pt-5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-[1.4px] text-vt-green tabular-nums">
                      {t[step.timeKey]}
                    </span>
                    <span className="hidden font-mono text-[10px] uppercase tracking-[1.2px] text-vt-secondary md:block">
                      {t[step.hashKey]}
                    </span>
                  </div>

                  <div
                    className={`rounded-tile p-5 sm:p-6 md:col-span-9 lg:p-7 ${cardSurface}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-bold uppercase tracking-[1.8px] ${
                          step.accentTile === "flag"
                            ? "text-emerald-100"
                            : "text-vt-green"
                        }`}
                      >
                        {t[step.kickerKey]}
                      </span>
                      <StatusPill variant={step.status} />
                    </div>

                    <h3 className="mt-3 font-sans text-xl font-bold leading-snug sm:text-2xl">
                      {t[step.headlineKey]}
                    </h3>

                    <p
                      className={`mt-2.5 font-sans text-[15px] leading-relaxed ${
                        step.accentTile === "flag"
                          ? "text-white/95"
                          : "text-vt-muted"
                      }`}
                    >
                      {t[step.deckKey]}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 3. CORE CAPABILITIES */}
      <section className="border-b border-vt-frame">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-12 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="vt-mono-label text-vt-green">
                {t.capabilitiesEyebrow}
              </span>
              <h2 className="mt-2 font-sans text-3xl font-bold text-vt-white sm:text-[34px]">
                {t.capabilitiesTitle}
              </h2>
            </div>
            <Link href="/candidates" className="vt-link vt-mono-label text-vt-green">
              {t.capabilitiesLink} →
            </Link>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            <div className="rounded-feature border border-vt-emerald bg-vt-canvas p-6 sm:p-7">
              <FileCheck2 className="h-6 w-6 text-vt-green" />
              <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[1.8px] text-vt-green">
                {t.cap1Kicker}
              </p>
              <h3 className="mt-2 font-sans text-2xl font-bold text-vt-white">
                {t.cap1Title}
              </h3>
              <p className="mt-3 font-sans text-[15px] leading-relaxed text-vt-muted">
                {t.cap1Desc}
              </p>
            </div>

            <div className="rounded-feature bg-vt-flag p-6 sm:p-7 text-white">
              <Lock className="h-6 w-6 text-emerald-100" />
              <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[1.8px] text-emerald-100">
                {t.cap2Kicker}
              </p>
              <h3 className="mt-2 font-sans text-2xl font-bold text-white">
                {t.cap2Title}
              </h3>
              <p className="mt-3 font-sans text-[15px] leading-relaxed text-white/95">
                {t.cap2Desc}
              </p>
            </div>

            <div className="rounded-feature border border-vt-frame bg-vt-slate p-6 sm:p-7">
              <GitCompareArrows className="h-6 w-6 text-vt-green" />
              <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[1.8px] text-vt-green">
                {t.cap3Kicker}
              </p>
              <h3 className="mt-2 font-sans text-2xl font-bold text-vt-white">
                {t.cap3Title}
              </h3>
              <p className="mt-3 font-sans text-[15px] leading-relaxed text-vt-muted">
                {tf(t.cap3DescTemplate, { categories: categoryLabels })}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. GEOPOLITICAL ZONES */}
      <section id="phase-roadmap" className="border-b border-vt-frame">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-12 lg:py-20">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="vt-mono-label text-vt-green">
                {t.zonesEyebrow}
              </span>
              <h2 className="mt-2 font-sans text-3xl font-bold text-vt-white sm:text-[34px]">
                {t.zonesTitle}
              </h2>
            </div>
            <Link href="/polling-units" className="vt-btn-primary">
              {t.zonesButton}
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {zoneRollups.map((z) => (
              <Link
                key={z.zone}
                href="/polling-units"
                className="group rounded-tile border border-vt-frame bg-white p-6 shadow-sm transition-colors duration-150 hover:border-vt-green"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase tracking-[1.6px] text-vt-green">
                    {z.zone}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[1.4px] text-vt-secondary tabular-nums">
                    {tf(t.zoneStatesLabel, { count: z.states })}
                  </span>
                </div>
                <p className="mt-3 font-display text-[44px] sm:text-[48px] leading-[0.95] text-vt-white transition-colors duration-150 group-hover:text-vt-hover tabular-nums">
                  {z.pus.toLocaleString()}
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[1.4px] text-vt-secondary tabular-nums">
                  {tf(t.zoneSubStatsTemplate, {
                    lgas: z.lgas,
                    wards: z.wards.toLocaleString(),
                  })}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. UN SDG IMPACT ALIGNMENT */}
      <SdgAlignmentSection />

      {/* 5B. ACCREDITED CIVIC & OBSERVER PARTNERS LOGO SHOWCASE */}
      <section
        aria-labelledby="accredited-partners-heading"
        className="border-t border-vt-frame bg-white"
      >
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="vt-mono-label text-vt-green">
                Accredited Civic &amp; Observer Network
              </span>
              <h2
                id="accredited-partners-heading"
                className="mt-2 font-sans text-2xl font-bold text-vt-white sm:text-3xl"
              >
                Partner Organizations Protecting 2027 Election Integrity
              </h2>
            </div>
            <Link
              href="/partners"
              className="vt-link vt-mono-label text-vt-green"
            >
              Onboard Your Organization &rarr;
            </Link>
          </div>

          {publicPartners.length > 0 ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {publicPartners.map((partner) => {
                const initials = partner.shortName
                  .split(/\s+/)
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 3)
                  .toUpperCase();
                const cardInner = (
                  <div className="flex h-full flex-col justify-between rounded-tile border border-vt-frame bg-vt-slate/30 p-5 transition-colors duration-150 hover:border-vt-green hover:bg-white">
                    <div className="flex items-center gap-3.5">
                      {partner.logoUrl ? (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-ledger border border-vt-frame bg-white p-1.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={partner.logoUrl}
                            alt={`${partner.name} logo`}
                            width={48}
                            height={48}
                            className="max-h-10 max-w-10 object-contain"
                          />
                        </div>
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-ledger border border-vt-green/30 bg-vt-mint-tint/60 font-mono text-xs font-bold text-vt-green">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-sans text-sm font-bold text-vt-white">
                          {partner.shortName}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[1.1px] text-vt-secondary">
                          {partner.orgType.replaceAll("_", " ")}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-2 font-sans text-xs text-vt-muted">
                      {partner.name}
                    </p>
                  </div>
                );

                return partner.websiteUrl ? (
                  <a
                    key={partner.orgCode}
                    href={partner.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    {cardInner}
                  </a>
                ) : (
                  <div key={partner.orgCode}>{cardInner}</div>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 rounded-tile border border-vt-frame bg-vt-slate/30 p-6">
              <p className="font-sans text-sm text-vt-muted">
                Accredited Nigerian civil society organizations, community networks, and observer missions appear here automatically the moment they activate their Partner Portal.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 6. INFRASTRUCTURE & RELIABILITY SPONSORS */}
      <section
        aria-labelledby="infrastructure-sponsors-heading"
        className="border-t border-vt-frame bg-vt-slate/40"
      >
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="vt-mono-label text-vt-green">
                Infrastructure &amp; Reliability Sponsors
              </span>
              <h2
                id="infrastructure-sponsors-heading"
                className="mt-2 font-sans text-2xl font-bold text-vt-white sm:text-3xl"
              >
                Backed for Election-Day Uptime Across 176,846 Polling Units
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[1.3px] text-vt-secondary">
              100% Non-Partisan Civic Infrastructure
            </span>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <a
              href="https://sentry.io/?utm_source=votetrace.ng&utm_medium=sponsor_home&utm_campaign=sponsored_business"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-tile border border-vt-frame bg-white p-6 shadow-sm transition-colors duration-150 hover:border-vt-green"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/sponsors/sentry-logo-black.svg"
                    alt="Sentry"
                    width={118}
                    height={40}
                    className="h-8 w-auto"
                  />
                  <span className="rounded-pill border border-vt-green/30 bg-vt-mint-tint/60 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[1.2px] text-vt-green">
                    Sponsored Business Plan
                  </span>
                </div>
                <p className="mt-4 font-sans text-sm leading-relaxed text-vt-muted">
                  Real-time error monitoring, crash diagnostics, and performance tracing keeping VoteTrace fast and reliable for citizens on every mobile network across Nigeria.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-green group-hover:text-vt-hover">
                Visit sentry.io &rarr;
              </span>
            </a>

            <div className="flex flex-col justify-between rounded-tile border border-vt-frame bg-white p-6 shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-sans text-lg font-bold text-vt-white">
                    Cloudflare Project Galileo
                  </span>
                  <span className="rounded-pill border border-vt-frame bg-vt-slate px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[1.2px] text-vt-secondary">
                    DDoS &amp; Edge Security
                  </span>
                </div>
                <p className="mt-4 font-sans text-sm leading-relaxed text-vt-muted">
                  Enterprise-grade DDoS mitigation, WAF protection, and global edge caching protecting VoteTrace Nigeria against election-day traffic surges and cyberattacks.
                </p>
              </div>
              <span className="mt-4 font-mono text-[10px] uppercase tracking-[1.2px] text-vt-secondary">
                Infrastructure support only. Independent of INEC and all political parties.
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
