"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, UserCheck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/locale-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { VoteTraceLogo } from "@/components/votetrace-logo";

const PRIMARY_NAV_ITEMS = [
  { href: "/dashboard", key: "navDashboard" as const },
  { href: "/map", key: "navMap" as const },
  { href: "/discrepancies", key: "navDiscrepancies" as const },
];

type ExploreCivicItem = {
  href: string;
  key?: "navAssistant" | "navIntegrity" | "navPartners";
  descKey?: "navAssistantDesc" | "navIntegrityDesc" | "navPartnersDesc";
  label?: string;
  desc?: string;
};

const EXPLORE_CIVIC_ITEMS: ExploreCivicItem[] = [
  {
    href: "/irev-monitor",
    label: "24/7 IReV & Server Watchtower",
    desc: "Live INEC uptime, server switches, EXIF & over-voting alerts",
  },
  {
    href: "/elections",
    label: "2027 State Elections",
    desc: "All 36 States + FCT & 774 LGA tracking portals",
  },
  {
    href: "/guides",
    label: "2027 Civic Guides",
    desc: "INEC dates, PVC, BVAS & multi-language guides",
  },
  {
    href: "/blog",
    label: "2027 Civic Blog",
    desc: "Constitutional rules, tribunals & fake EC8A checks",
  },
  {
    href: "/assistant",
    key: "navAssistant" as const,
    descKey: "navAssistantDesc" as const,
  },
  {
    href: "/integrity",
    key: "navIntegrity" as const,
    descKey: "navIntegrityDesc" as const,
  },
  {
    href: "/partners",
    key: "navPartners" as const,
    descKey: "navPartnersDesc" as const,
  },
];

const EXPLORE_REGISTER_ITEMS = [
  {
    href: "/polling-units",
    key: "navPollingUnits" as const,
    descKey: "navPollingUnitsDesc" as const,
  },
  {
    href: "/parties",
    key: "navParties" as const,
    descKey: "navPartiesDesc" as const,
  },
  {
    href: "/candidates",
    key: "navCandidates" as const,
    descKey: "navCandidatesDesc" as const,
  },
];

interface HeaderUserSummary {
  displayName: string;
  role: string;
  savedPuCode: string | null;
}

export function SiteHeader() {
  const pathname = usePathname();
  const { t } = useLocale();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [userSummary, setUserSummary] = useState<HeaderUserSummary | null>(
    null
  );
  const exploreRef = useRef<HTMLDivElement | null>(null);

  const canReview =
    userSummary !== null &&
    ["INDEPENDENT_REVIEWER", "AUDITOR", "ADMIN"].includes(userSummary.role);
  const canOps =
    userSummary !== null && ["AUDITOR", "ADMIN"].includes(userSummary.role);

  const exploreChildActive =
    [...EXPLORE_CIVIC_ITEMS, ...EXPLORE_REGISTER_ITEMS].some((item) =>
      pathname.startsWith(item.href)
    ) ||
    pathname.startsWith("/review") ||
    pathname.startsWith("/ops") ||
    pathname.startsWith("/admin");

  useEffect(() => {
    setMobileOpen(false);
    setExploreOpen(false);
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/users/me?optional=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        if (json?.data?.profile) {
          setUserSummary({
            displayName: json.data.profile.displayName,
            role: json.data.user?.role ?? "CITIZEN",
            savedPuCode:
              json.data.primaryPollingUnit?.pollingUnit?.puCode ?? null,
          });
        } else {
          setUserSummary(null);
        }
      })
      .catch(() => {
        if (!cancelled) setUserSummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setExploreOpen(false);
        setMobileOpen(false);
      }
    }
    function handleClickOutside(e: MouseEvent) {
      if (
        exploreRef.current &&
        !exploreRef.current.contains(e.target as Node)
      ) {
        setExploreOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-vt-frame bg-white/95 backdrop-blur-sm">
      <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
        <div className="bg-vt-flag" />
        <div className="bg-white" />
        <div className="bg-vt-flag" />
      </div>

      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-12">
        <div className="flex items-center gap-6 xl:gap-8">
          <Link
            href="/"
            className="vt-link flex shrink-0 items-center group"
            aria-label="VoteTrace Nigeria Home"
          >
            <VoteTraceLogo variant="horizontal" size="sm" showBadge={false} />
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-5 xl:gap-7 lg:flex"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap py-2 font-mono text-xs font-bold uppercase tracking-[1.4px] transition-colors duration-150 hover:text-vt-hover ${
                    active
                      ? "text-vt-green shadow-[inset_0_-2px_0_0_#008751]"
                      : "text-vt-white"
                  }`}
                >
                  {t[item.key]}
                </Link>
              );
            })}

            {/* Accessible Explore Dropdown */}
            <div ref={exploreRef} className="relative">
              <button
                type="button"
                onClick={() => setExploreOpen((prev) => !prev)}
                aria-expanded={exploreOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 whitespace-nowrap py-2 font-mono text-xs font-bold uppercase tracking-[1.4px] transition-colors duration-150 hover:text-vt-hover ${
                  exploreChildActive || exploreOpen
                    ? "text-vt-green shadow-[inset_0_-2px_0_0_#008751]"
                    : "text-vt-white"
                }`}
              >
                <span>{t.navExplore}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    exploreOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {exploreOpen && (
                <div
                  role="menu"
                  aria-label="Explore VoteTrace Registers and Tools"
                  className="absolute left-0 top-full mt-2 w-[340px] rounded-tile border border-vt-frame bg-white p-3 shadow-xl"
                >
                  <div className="px-2.5 pb-1.5 pt-1 font-mono text-[10px] font-bold uppercase tracking-[1.5px] text-vt-secondary">
                    {t.menuCivicTools}
                  </div>
                  <div className="space-y-1">
                    {EXPLORE_CIVIC_ITEMS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setExploreOpen(false)}
                        className={`block rounded-ledger px-2.5 py-2 transition-colors hover:bg-vt-slate ${
                          pathname.startsWith(item.href)
                            ? "bg-vt-mint-tint text-vt-green"
                            : "text-vt-white"
                        }`}
                      >
                        <span className="block font-mono text-xs font-bold uppercase tracking-[1.3px]">
                          {item.label ?? (item.key ? t[item.key] : "")}
                        </span>
                        <span className="mt-0.5 block font-sans text-xs text-vt-secondary">
                          {item.desc ?? (item.descKey ? t[item.descKey] : "")}
                        </span>
                      </Link>
                    ))}
                  </div>

                  <div className="mt-2.5 border-t border-vt-frame px-2.5 pb-1.5 pt-2.5 font-mono text-[10px] font-bold uppercase tracking-[1.5px] text-vt-secondary">
                    {t.menuInecRegisters}
                  </div>
                  <div className="space-y-1">
                    {EXPLORE_REGISTER_ITEMS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setExploreOpen(false)}
                        className={`block rounded-ledger px-2.5 py-2 transition-colors hover:bg-vt-slate ${
                          pathname.startsWith(item.href)
                            ? "bg-vt-mint-tint text-vt-green"
                            : "text-vt-white"
                        }`}
                      >
                        <span className="block font-mono text-xs font-bold uppercase tracking-[1.3px]">
                          {t[item.key]}
                        </span>
                        <span className="mt-0.5 block font-sans text-xs text-vt-secondary">
                          {t[item.descKey]}
                        </span>
                      </Link>
                    ))}
                  </div>

                  {(canReview || canOps) && (
                    <>
                      <div className="mt-2.5 border-t border-vt-frame px-2.5 pb-1.5 pt-2.5 font-mono text-[10px] font-bold uppercase tracking-[1.5px] text-vt-secondary">
                        {t.menuStaffPortals}
                      </div>
                      <div className="space-y-1">
                        {canReview && (
                          <Link
                            href="/review"
                            role="menuitem"
                            onClick={() => setExploreOpen(false)}
                            className="block rounded-ledger px-2.5 py-2 text-vt-green transition-colors hover:bg-vt-mint-tint"
                          >
                            <span className="block font-mono text-xs font-bold uppercase tracking-[1.3px]">
                              {t.navReview}
                            </span>
                            <span className="mt-0.5 block font-sans text-xs text-vt-secondary">
                              {t.navReviewDesc}
                            </span>
                          </Link>
                        )}
                        {canOps && (
                          <>
                            <Link
                              href="/ops"
                              role="menuitem"
                              onClick={() => setExploreOpen(false)}
                              className="block rounded-ledger px-2.5 py-2 text-vt-amber transition-colors hover:bg-[#FEF3C7]/60"
                            >
                              <span className="block font-mono text-xs font-bold uppercase tracking-[1.3px]">
                                {t.navOps}
                              </span>
                              <span className="mt-0.5 block font-sans text-xs text-vt-secondary">
                                {t.navOpsDesc}
                              </span>
                            </Link>
                            <Link
                              href="/admin"
                              role="menuitem"
                              onClick={() => setExploreOpen(false)}
                              className="block rounded-ledger px-2.5 py-2 text-vt-green transition-colors hover:bg-vt-mint-tint"
                            >
                              <span className="block font-mono text-xs font-bold uppercase tracking-[1.3px]">
                                {t.navAdmin}
                              </span>
                              <span className="mt-0.5 block font-sans text-xs text-vt-secondary">
                                {t.navAdminDesc}
                              </span>
                            </Link>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Desktop Action Cluster */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageSwitcher compact />

          {userSummary ? (
            <>
              <Link href="/submit" className="vt-btn-primary whitespace-nowrap">
                {t.ctaSubmitResult}
              </Link>
              <Link
                href="/profile"
                className="vt-btn-outline max-w-[160px] gap-1.5 px-3.5"
                title={
                  userSummary.savedPuCode
                    ? `PU ${userSummary.savedPuCode}`
                    : userSummary.displayName
                }
              >
                <UserCheck className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {userSummary.savedPuCode
                    ? `PU ${userSummary.savedPuCode}`
                    : userSummary.displayName}
                </span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-feature px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[1.4px] text-vt-white transition-colors hover:bg-vt-slate hover:text-vt-green"
              >
                {t.ctaSignIn}
              </Link>
              <Link href="/register" className="vt-btn-primary whitespace-nowrap">
                {t.ctaSignUp}
              </Link>
            </>
          )}
        </div>

        {/* Mobile / Tablet Quick Action + Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          {userSummary ? (
            <Link
              href="/submit"
              className="hidden min-h-[40px] items-center justify-center rounded-feature bg-vt-green px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-white sm:inline-flex"
            >
              {t.ctaSubmitResult}
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden min-h-[40px] items-center justify-center rounded-feature border border-vt-frame bg-vt-slate px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[1.3px] text-vt-white sm:inline-flex"
            >
              {t.ctaSignIn}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-vt-frame bg-vt-slate text-vt-white transition-colors hover:border-vt-green hover:text-vt-green"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Scrollable Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="max-h-[calc(100dvh-4.25rem)] overflow-y-auto overscroll-contain border-t border-vt-frame bg-white px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-lg sm:px-6 lg:hidden">
          <nav className="mx-auto flex max-w-xl flex-col gap-5" aria-label="Mobile Navigation">
            {/* Primary Actions */}
            {userSummary ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Link
                  href="/submit"
                  onClick={() => setMobileOpen(false)}
                  className="vt-btn-primary w-full"
                >
                  {t.ctaSubmitResult}
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="vt-btn-outline w-full gap-2"
                >
                  <UserCheck className="h-4 w-4 shrink-0" />
                  <span className="truncate">{userSummary.displayName}</span>
                </Link>
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="vt-btn-secondary w-full font-mono text-xs font-bold uppercase tracking-[1.4px]"
                >
                  {t.ctaSignIn}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="vt-btn-primary w-full"
                >
                  {t.ctaSignUp}
                </Link>
              </div>
            )}

            {/* Live Election Tools */}
            <div>
              <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[1.5px] text-vt-secondary">
                {t.menuLiveTools}
              </p>
              <div className="grid gap-1">
                {[...PRIMARY_NAV_ITEMS, ...EXPLORE_CIVIC_ITEMS].map((item) => {
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex min-h-[44px] items-center rounded-ledger px-3 font-mono text-xs font-bold uppercase tracking-[1.5px] transition-colors ${
                        active
                          ? "bg-vt-mint-tint text-vt-green"
                          : "text-vt-white hover:bg-vt-slate"
                      }`}
                    >
                      {"label" in item && item.label
                        ? item.label
                        : item.key
                          ? t[item.key]
                          : ""}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Official INEC Reference Registers */}
            <div className="border-t border-vt-frame pt-4">
              <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[1.5px] text-vt-secondary">
                {t.menuInecRegisters}
              </p>
              <div className="grid gap-1">
                {EXPLORE_REGISTER_ITEMS.map((item) => {
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex min-h-[44px] items-center rounded-ledger px-3 font-mono text-xs font-bold uppercase tracking-[1.5px] transition-colors ${
                        active
                          ? "bg-vt-mint-tint text-vt-green"
                          : "text-vt-white hover:bg-vt-slate"
                      }`}
                    >
                      {t[item.key]}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Staff Portals (Role-Gated) */}
            {(canReview || canOps) && (
              <div className="border-t border-vt-frame pt-4">
                <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[1.5px] text-vt-secondary">
                  {t.menuStaffPortals}
                </p>
                <div className="grid gap-1">
                  {canReview && (
                    <Link
                      href="/review"
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[44px] items-center rounded-ledger px-3 font-mono text-xs font-bold uppercase tracking-[1.5px] text-vt-green hover:bg-vt-mint-tint"
                    >
                      {t.navReview}
                    </Link>
                  )}
                  {canOps && (
                    <>
                      <Link
                        href="/ops"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-[44px] items-center rounded-ledger px-3 font-mono text-xs font-bold uppercase tracking-[1.5px] text-vt-amber hover:bg-[#FEF3C7]/60"
                      >
                        {t.navOps}
                      </Link>
                      <Link
                        href="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-[44px] items-center rounded-ledger px-3 font-mono text-xs font-bold uppercase tracking-[1.5px] text-vt-green hover:bg-vt-mint-tint"
                      >
                        {t.navAdmin}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Language Selector */}
            <div className="border-t border-vt-frame pt-4">
              <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[1.5px] text-vt-secondary">
                {t.menuLanguage}
              </p>
              <LanguageSwitcher />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
