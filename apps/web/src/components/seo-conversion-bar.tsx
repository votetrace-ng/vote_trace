"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ShieldCheck, X } from "lucide-react";
import { FacebookIcon, WhatsAppIcon, XIcon } from "@/components/social-icons";
import { FACEBOOK_PAGE_URL, WHATSAPP_CHANNEL_URL, X_PROFILE_URL } from "@/lib/seo";

const STORAGE_KEY = "vt_seo_cta_dismissed_v1";
const ELECTION_DAY_MS = Date.parse("2027-01-16T08:30:00+01:00");

const TARGET_PREFIXES = [
  "/elections",
  "/results/polling-unit",
  "/candidates",
  "/parties",
  "/polling-units",
  "/guides",
  "/blog",
  "/map",
  "/dashboard",
  "/discrepancies",
  "/irev-monitor",
];

function isSeoLandingRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return TARGET_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function SeoConversionBar() {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(true);
  const [daysLeft, setDaysLeft] = useState<number>(22);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        setDismissed(true);
        return;
      }
    } catch {
      // Ignore storage access errors in private browsing modes
    }
    const diffDays = Math.max(
      0,
      Math.ceil((ELECTION_DAY_MS - Date.now()) / 86_400_000)
    );
    setDaysLeft(diffDays);
    setDismissed(false);
  }, []);

  if (dismissed || !isSeoLandingRoute(pathname)) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  const countdownLabel =
    daysLeft > 1
      ? `${daysLeft} Days to Jan 16`
      : daysLeft === 1
        ? "1 Day to Jan 16"
        : "2027 Election Live";

  return (
    <aside
      aria-label="Adopt your polling unit or join VoteTrace WhatsApp channel"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-vt-green bg-white/95 shadow-[0_-8px_28px_rgba(6,78,59,0.14)] backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-[1200px] flex-col gap-2.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-left">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.8px] text-emerald-950">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {countdownLabel}
            </span>
            <p className="font-sans text-xs font-semibold leading-snug text-vt-white sm:text-sm">
              Protect your polling unit before Election Day (Free, 30s).
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss banner"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-vt-secondary transition hover:bg-vt-canvas hover:text-vt-white sm:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/register"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-feature bg-vt-green px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.8px] text-white transition hover:bg-emerald-800 sm:flex-none"
          >
            Adopt Your Unit
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <a
            href={WHATSAPP_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-feature border border-vt-green bg-emerald-50 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.8px] text-vt-green transition hover:bg-emerald-100 sm:flex-none"
          >
            <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
            WhatsApp
          </a>

          <a
            href={FACEBOOK_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-feature border border-vt-frame bg-white px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.8px] text-vt-white transition hover:border-vt-green hover:text-vt-green"
          >
            <FacebookIcon className="h-3.5 w-3.5 text-[#1877F2]" />
            Facebook
          </a>

          <a
            href={X_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow @votetrace on X"
            className="inline-flex items-center justify-center gap-1.5 rounded-feature border border-vt-frame bg-white px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.8px] text-vt-white transition hover:border-vt-green hover:text-vt-green"
          >
            <XIcon className="h-3.5 w-3.5 text-vt-white" />
            <span className="hidden md:inline">@votetrace</span>
          </a>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss banner"
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-vt-secondary transition hover:bg-vt-canvas hover:text-vt-white sm:inline-flex"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
