"use client";

import Link from "next/link";
import { FacebookIcon, WhatsAppIcon, XIcon } from "@/components/social-icons";
import { LanguageSwitcher } from "@/components/language-switcher";
import { VoteTraceLogo } from "@/components/votetrace-logo";
import { useLocale } from "@/lib/locale-context";
import { FACEBOOK_PAGE_URL, WHATSAPP_CHANNEL_URL, X_PROFILE_URL } from "@/lib/seo";

export function SiteFooter() {
  const { t } = useLocale();
  return (
    <footer className="mt-20 border-t border-vt-frame bg-vt-slate/60">
      <div className="mx-auto max-w-[1280px] px-4 py-12 pb-[max(3rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <Link href="/" className="inline-flex items-center group">
              <VoteTraceLogo variant="horizontal" size="sm" showBadge={false} />
            </Link>
            <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-vt-secondary">
              {t.footerSummary}
            </p>
            <p className="mt-4 rounded-ledger border border-vt-frame bg-white px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[1.3px] text-vt-muted">
              {t.footerMandate}
            </p>
            <p className="mt-3 font-sans text-xs leading-relaxed text-vt-secondary">
              {t.footerCreditPrefix}
              <a
                href="https://www.inecnigeria.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-vt-green underline hover:text-vt-hover"
              >
                {t.footerCreditOrg}
              </a>
              {t.footerCreditSuffix}
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="vt-mono-label text-vt-green">
              {t.footerPlatformHeading}
            </h2>
            <ul className="mt-4 space-y-2.5 font-mono text-xs uppercase tracking-[1.4px]">
              <li>
                <Link href="/dashboard" className="vt-link">
                  {t.navDashboard}
                </Link>
              </li>
              <li>
                <Link href="/map" className="vt-link">
                  {t.navMap}
                </Link>
              </li>
              <li>
                <Link href="/polling-units" className="vt-link">
                  {t.navPollingUnits}
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="vt-link text-vt-green">
                  Adopt Your Polling Unit
                </Link>
              </li>
              <li>
                <Link href="/parties" className="vt-link">
                  {t.navParties}
                </Link>
              </li>
              <li>
                <Link href="/candidates" className="vt-link">
                  {t.navCandidates}
                </Link>
              </li>
              <li>
                <Link href="/irev-monitor" className="vt-link text-vt-green font-bold">
                  24/7 IReV Watchtower
                </Link>
              </li>
              <li>
                <Link href="/integrity" className="vt-link text-vt-green">
                  {t.navIntegrity}
                </Link>
              </li>
              <li>
                <Link href="/elections" className="vt-link">
                  2027 Elections by State
                </Link>
              </li>
              <li>
                <Link href="/guides" className="vt-link">
                  2027 Civic Guides
                </Link>
              </li>
              <li>
                <Link href="/blog" className="vt-link">
                  2027 Civic Blog
                </Link>
              </li>
              <li>
                <Link href="/partners" className="vt-link">
                  {t.navPartners}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="vt-link">
                  {t.footerContact}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="vt-mono-label text-vt-green">
              {t.footerAccountHeading}
            </h2>
            <div className="mt-4 space-y-2 font-mono text-[11px] uppercase tracking-[1.3px] text-vt-secondary">
              <p className="text-vt-white">{t.footerSourceAuthority}</p>
              <p>{t.footerGeoStats}</p>
              <div className="flex flex-col gap-2 pt-2">
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-ledger border border-vt-green/50 bg-white px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-green hover:border-vt-green hover:bg-vt-mint-tint/40"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
                  <span>Join 2027 WhatsApp Channel</span>
                </a>
                <a
                  href={FACEBOOK_PAGE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-ledger border border-vt-frame bg-white px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-white hover:border-vt-green hover:text-vt-green"
                >
                  <FacebookIcon className="h-4 w-4 shrink-0 text-[#1877F2]" />
                  <span>Follow Facebook Page</span>
                </a>
                <a
                  href={X_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-ledger border border-vt-frame bg-white px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-white hover:border-vt-green hover:text-vt-green"
                >
                  <XIcon className="h-3.5 w-3.5 shrink-0 text-vt-white" />
                  <span>Follow @votetrace on X</span>
                </a>
              </div>
              <div className="pt-2">
                <LanguageSwitcher />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-vt-frame pt-6 font-mono text-[11px] uppercase tracking-[1.4px] text-vt-secondary sm:flex-row sm:items-center">
          <span>
            {t.heroHeadlinePart1} {t.heroHeadlineHighlight} {t.heroHeadlinePart2}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy" className="vt-link text-vt-white hover:text-vt-green">
              {t.footerPrivacyPolicy}
            </Link>
            <Link href="/terms" className="vt-link text-vt-white hover:text-vt-green">
              {t.footerTermsOfService}
            </Link>
            <span>{t.heroBadge}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-vt-frame/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://sentry.io/?utm_source=votetrace.ng&utm_medium=sponsor_footer&utm_campaign=sponsored_business"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Application monitoring sponsored by Sentry"
              className="inline-flex items-center gap-2.5 rounded-ledger border border-vt-frame bg-white px-3 py-1.5 transition-colors hover:border-vt-green"
            >
              <span className="font-mono text-[10px] font-bold uppercase tracking-[1.2px] text-vt-secondary">
                Monitored by
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/sponsors/sentry-logo-black.svg"
                alt="Sentry"
                width={82}
                height={28}
                className="h-5 w-auto"
              />
            </a>
            <span className="font-mono text-[10px] uppercase tracking-[1.2px] text-vt-secondary">
              Sponsored Business Plan &middot; Protected by Cloudflare Project Galileo
            </span>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[1.2px] text-vt-secondary">
            Independent of INEC and all political parties.
          </p>
        </div>
      </div>
    </footer>
  );
}
