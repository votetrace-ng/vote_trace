import type { Metadata } from "next";
import Link from "next/link";
import { authRepo } from "@/lib/auth-repo";
import { ContactFormClient } from "@/components/contact-form-client";
import { TranslatedPageHeader } from "@/components/translated-page-header";
import { FACEBOOK_PAGE_URL, WHATSAPP_CHANNEL_URL, X_PROFILE_URL } from "@/lib/seo";
import { FacebookIcon, WhatsAppIcon, XIcon } from "@/components/social-icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Governance Support",
  description:
    "Contact VoteTrace Nigeria for citizen support, international observer accreditation inquiries, NDPA 2023 privacy requests, media questions, or legal-hold notices.",
};

export default async function ContactPage() {
  const citizen = await authRepo.getCurrentCitizen();
  return (
    <div className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6 lg:px-12">
      <div className="space-y-8">
        <TranslatedPageHeader
          eyebrowKey="contactEyebrow"
          titleKey="contactTitle"
          descriptionKey="contactDesc"
        />

        <div className="grid gap-3 rounded-tile border border-vt-frame bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[1.3px] text-vt-secondary">
              <XIcon className="h-3.5 w-3.5 text-vt-white" />
              <span>Official X (Twitter)</span>
            </p>
            <a
              href={X_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block font-mono text-xs font-bold text-vt-green hover:underline"
            >
              x.com/votetrace &rarr;
            </a>
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[1.3px] text-vt-secondary">
              <FacebookIcon className="h-3.5 w-3.5 text-[#1877F2]" />
              <span>Official Facebook Page</span>
            </p>
            <a
              href={FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block font-mono text-xs font-bold text-vt-green hover:underline"
            >
              facebook.com/votetrace &rarr;
            </a>
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[1.3px] text-vt-secondary">
              <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
              <span>2027 WhatsApp Channel</span>
            </p>
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block font-mono text-xs font-bold text-vt-green hover:underline"
            >
              Join Live Readiness Channel &rarr;
            </a>
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[1.3px] text-vt-secondary">
              24/7 INEC &amp; IReV Radar
            </p>
            <Link
              href="/irev-monitor"
              className="mt-1 inline-block font-mono text-xs font-bold text-vt-green hover:underline"
            >
              votetrace.ng/irev-monitor &rarr;
            </Link>
          </div>
        </div>

        <ContactFormClient
          defaultEmail={citizen?.user.email ?? null}
          defaultName={citizen?.profile.displayName ?? null}
        />
      </div>
    </div>
  );
}
