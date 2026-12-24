"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Play,
  Printer,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  PARTNER_BRIEFING_TRACKS,
  type PartnerBriefingSector,
} from "@/data/partner-briefing-tracks";
import { WHATSAPP_CHANNEL_URL } from "@/lib/seo";

interface PartnerBriefingWizardProps {
  initialSector: PartnerBriefingSector;
}

const WALKTHROUGH_CHAPTERS = [
  { label: "01. Overview & SDGs", seconds: 0 },
  { label: "02. Polling Units", seconds: 16 },
  { label: "03. 37 States Hub", seconds: 28 },
  { label: "04. Live Ledger", seconds: 42 },
  { label: "05. SHA-256 Verifier", seconds: 52 },
  { label: "06. Civic Guides & Blog", seconds: 62 },
];

export function PartnerBriefingWizard({
  initialSector,
}: PartnerBriefingWizardProps) {
  const [sector, setSector] = useState<PartnerBriefingSector>(initialSector);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  function seekToChapter(seconds: number) {
    if (!videoRef.current) return;
    videoRef.current.currentTime = seconds;
    void videoRef.current.play().catch(() => {});
  }

  // Async inquiry form state (Step 4)
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [ticketCode, setTicketCode] = useState<string | null>(null);

  const track =
    PARTNER_BRIEFING_TRACKS.find((item) => item.id === sector) ??
    PARTNER_BRIEFING_TRACKS[0];

  async function handleAsyncSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/v1/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "OBSERVER_PARTNER_INQUIRY",
          senderName,
          senderEmail,
          organizationName,
          subject: `[Briefing: ${track.shortLabel}] ${organizationName || track.defaultSubject}`,
          messageBody,
          websiteHoneypot: honeypot,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json?.error ?? "Unable to submit inquiry. Please retry.");
        setSubmitting(false);
        return;
      }
      setTicketCode(json?.data?.ticketCode ?? "TKT-RECEIVED");
      setSubmitting(false);
    } catch {
      setSubmitError("Network error while sending message. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Interactive 4-Step Progress Bar (Hidden when printing PDF) */}
      <nav
        aria-label="Briefing wizard steps"
        className="grid gap-2 sm:grid-cols-4 print:hidden"
      >
        {[
          { num: 1 as const, label: "01. Select Sector" },
          { num: 2 as const, label: "02. Capabilities" },
          { num: 3 as const, label: "03. Safeguards" },
          { num: 4 as const, label: "04. Brief & Action" },
        ].map((item) => {
          const active = step === item.num;
          const completed = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => setStep(item.num)}
              aria-current={active ? "step" : undefined}
              className={`rounded-ledger border px-3 py-2.5 text-left font-mono text-xs font-bold uppercase tracking-[1.2px] transition-colors ${
                active
                  ? "border-vt-green bg-vt-green text-white"
                  : completed
                    ? "border-vt-green/40 bg-vt-mint-tint text-vt-green"
                    : "border-vt-frame bg-white text-vt-white hover:border-vt-green"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* STEP 1: Sector Selector & Baseline Live Scale */}
      {step === 1 && (
        <section className="space-y-6 rounded-feature border border-vt-frame bg-white p-6 shadow-sm sm:p-8 print:hidden">
          <div>
            <span className="vt-mono-label text-vt-green">
              STEP 1 OF 4 | SELF-GUIDED INSTITUTIONAL TOUR
            </span>
            <h2 className="mt-1.5 font-sans text-2xl font-bold text-vt-white">
              Choose Your Organization Type for a Tailored 3-Minute Briefing
            </h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-vt-muted">
              No live scheduling required. Inspect live 2027 capabilities, download a 1-page
              board summary PDF, or send questions asynchronously straight to our engineering desk.
            </p>
          </div>

          {/* Typographic Live Platform Numbers */}
          <div className="grid grid-cols-2 gap-3 border-y border-vt-frame py-4 sm:grid-cols-5">
            <div>
              <div className="font-mono text-xl font-bold text-vt-green">176,846</div>
              <div className="font-mono text-[11px] uppercase text-vt-secondary">
                Polling Units
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-vt-green">36 + FCT</div>
              <div className="font-mono text-[11px] uppercase text-vt-secondary">
                States &amp; 774 LGAs
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-vt-green">5</div>
              <div className="font-mono text-[11px] uppercase text-vt-secondary">
                Nigerian Languages
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-vt-green">22</div>
              <div className="font-mono text-[11px] uppercase text-vt-secondary">
                INEC Parties
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-vt-green">15,128</div>
              <div className="font-mono text-[11px] uppercase text-vt-secondary">
                2027 Candidates
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {PARTNER_BRIEFING_TRACKS.map((option) => {
              const selected = option.id === sector;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSector(option.id)}
                  aria-pressed={selected}
                  className={`rounded-tile border p-4 text-left transition-colors ${
                    selected
                      ? "border-vt-green bg-vt-mint-tint/40"
                      : "border-vt-frame bg-white hover:border-vt-green"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-[1.2px] text-vt-green">
                      {option.shortLabel}
                    </span>
                    {selected && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-vt-green" />
                    )}
                  </div>
                  <p className="mt-1.5 font-sans text-base font-bold text-vt-white">
                    {option.label}
                  </p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-vt-muted">
                    {option.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-vt-frame pt-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="vt-btn-secondary inline-flex items-center gap-2 font-mono text-xs uppercase"
            >
              <Play className="h-4 w-4" />
              <span>Watch 78s Citizen App Walkthrough</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="vt-btn-primary inline-flex items-center gap-2"
            >
              <span>Continue to {track.shortLabel} Capabilities</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: Capabilities & Live Evidence Chain */}
      {step === 2 && (
        <section className="space-y-6 rounded-feature border border-vt-frame bg-white p-6 shadow-sm sm:p-8 print:hidden">
          <div className="border-b border-vt-frame pb-4">
            <span className="vt-mono-label text-vt-green">
              STEP 2 OF 4 | {track.shortLabel.toUpperCase()}
            </span>
            <h2 className="mt-1.5 font-sans text-2xl font-bold text-vt-white">
              {track.headline}
            </h2>
            <p className="mt-2 font-sans text-sm leading-relaxed text-vt-muted">
              {track.subtitle}
            </p>
          </div>

          <div className="divide-y divide-vt-frame">
            {track.keyDeliverables.map((item, idx) => (
              <div key={item.title} className="flex items-start gap-4 py-4">
                <span className="font-mono text-sm font-bold text-vt-green">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-sans text-base font-bold text-vt-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 font-sans text-sm leading-relaxed text-vt-muted">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Citizen App Walkthrough Video */}
          <div className="space-y-3 rounded-tile border border-vt-frame bg-vt-slate/40 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="vt-mono-label text-vt-green">
                  CITIZEN PRODUCT WALKTHROUGH (78 SECONDS)
                </p>
                <p className="mt-0.5 font-sans text-xs text-vt-muted">
                  Watch how citizens look up official polling units, browse all 37 state directories,
                  verify SHA-256 Merkle proofs offline, and read 5-language 2027 election guides.
                </p>
              </div>
              <span className="font-mono text-[11px] uppercase text-vt-secondary">
                1280x720 MP4 (1.3 MB)
              </span>
            </div>

            <div className="overflow-hidden rounded-ledger border border-vt-frame bg-white">
              <video
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                poster="/videos/votetrace-citizen-walkthrough-poster.jpg"
                className="aspect-video w-full bg-white"
              >
                <source src="/videos/votetrace-citizen-walkthrough.mp4" type="video/mp4" />
                Your browser does not support embedded MP4 playback.
              </video>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Video chapters">
              {WALKTHROUGH_CHAPTERS.map((chapter) => (
                <button
                  key={chapter.label}
                  type="button"
                  onClick={() => seekToChapter(chapter.seconds)}
                  className="inline-flex items-center gap-1.5 rounded-ledger border border-vt-frame bg-white px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase text-vt-white transition-colors hover:border-vt-green hover:text-vt-green"
                >
                  <Play className="h-3 w-3 text-vt-green" />
                  <span>{chapter.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-tile border border-vt-frame bg-vt-slate/50 p-4">
            <p className="vt-mono-label text-vt-secondary">
              DETERMINISTIC ZERO-AI EVIDENCE CHAIN
            </p>
            <p className="mt-1.5 font-mono text-xs leading-relaxed text-vt-white">
              Browser WebCrypto SHA-256 -&gt; EXIF Strip -&gt; DCT pHash Cluster -&gt; Hourly RFC
              6962 Merkle Tree -&gt; FreeTSA RFC 3161 Timestamp -&gt; Offline Section 84 JSON
              Bundle (/integrity)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {track.recommendedLinks.map((rl) => (
              <Link
                key={rl.href}
                href={rl.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-ledger border border-vt-frame bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase text-vt-green hover:border-vt-green"
              >
                <span>{rl.label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-vt-frame pt-4">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="vt-btn-secondary inline-flex items-center gap-2 font-mono text-xs uppercase"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Change Sector</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="vt-btn-primary inline-flex items-center gap-2"
            >
              <span>Inspect Safeguards &amp; Governance</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: Non-Partisan Charter, NDPA 2023 & Governance */}
      {step === 3 && (
        <section className="space-y-6 rounded-feature border border-vt-frame bg-white p-6 shadow-sm sm:p-8 print:hidden">
          <div className="border-b border-vt-frame pb-4">
            <span className="vt-mono-label text-vt-green">
              STEP 3 OF 4 | NON-PARTISAN &amp; PRIVACY SAFEGUARDS
            </span>
            <h2 className="mt-1.5 font-sans text-2xl font-bold text-vt-white">
              Governance, Data Protection &amp; Open Verification Guarantees
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {track.safeguards.map((sg) => (
              <div
                key={sg.title}
                className="rounded-tile border border-vt-frame bg-vt-slate/40 p-4"
              >
                <div className="flex items-center gap-2 text-vt-green">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <h3 className="font-sans text-sm font-bold text-vt-white">
                    {sg.title}
                  </h3>
                </div>
                <p className="mt-2 font-sans text-xs leading-relaxed text-vt-muted">
                  {sg.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-tile border border-vt-frame">
            <table className="w-full text-left font-sans text-sm">
              <thead className="border-b border-vt-frame bg-vt-slate/60 font-mono text-[11px] uppercase text-vt-secondary">
                <tr>
                  <th className="px-4 py-3">Governance Principle</th>
                  <th className="px-4 py-3">Enforced Technical Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-vt-frame text-xs text-vt-muted sm:text-sm">
                <tr>
                  <td className="px-4 py-3 font-semibold text-vt-white">
                    Equal Non-Partisan Treatment
                  </td>
                  <td className="px-4 py-3">
                    Conflicting polling-unit sheets are preserved side by side; database triggers
                    isolate POLITICAL_PARTY accounts from moderation.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-vt-white">
                    NDPA 2023 Reporter Safety
                  </td>
                  <td className="px-4 py-3">
                    EXIF camera metadata scrubbed pre-archive; zero reporter PII exported; GPS
                    coordinates automatically purged after 90 days.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-vt-white">
                    Apache-2.0 Open Auditability
                  </td>
                  <td className="px-4 py-3">
                    Full public repository (votetrace-ng/vote_trace) plus independent client
                    verification at /integrity with zero black-box AI scoring.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-vt-frame pt-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="vt-btn-secondary inline-flex items-center gap-2 font-mono text-xs uppercase"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="vt-btn-primary inline-flex items-center gap-2"
            >
              <span>Open Printable Brief &amp; Next Steps</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: Printable 1-Page Executive Brief + Async Inquiry Form */}
      {step === 4 && (
        <div className="space-y-8">
          {/* Printable 1-Page Executive Brief (Visible on screen AND when printing PDF) */}
          <section className="rounded-feature border border-vt-frame bg-white p-6 shadow-sm sm:p-8 print:border-0 print:p-0 print:shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-vt-white pb-4">
              <div>
                <p className="vt-mono-label text-vt-green">
                  VOTETRACE NIGERIA | 1-PAGE EXECUTIVE BRIEF
                </p>
                <h2 className="mt-1 font-sans text-2xl font-bold text-vt-white">
                  {track.label}
                </h2>
                <p className="mt-1 font-mono text-xs text-vt-secondary">
                  Live Platform: https://votetrace.ng | Codebase:
                  github.com/votetrace-ng/vote_trace (Apache-2.0) | Contact: agboola@votetrace.ng
                </p>
                <p className="mt-1 font-mono text-[11px] text-vt-secondary">
                  Security &amp; Reliability: Protected under Cloudflare Project Galileo and monitored via Sentry Open Source.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="vt-btn-secondary inline-flex items-center gap-2 font-mono text-xs uppercase print:hidden"
              >
                <Printer className="h-4 w-4" />
                <span>Print / Save Brief PDF</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-b border-vt-frame pb-4 sm:grid-cols-4">
              <div>
                <span className="block font-mono text-base font-bold text-vt-white">
                  176,846 Units
                </span>
                <span className="font-mono text-[10px] uppercase text-vt-secondary">
                  36 States + FCT &amp; 774 LGAs
                </span>
              </div>
              <div>
                <span className="block font-mono text-base font-bold text-vt-white">
                  Zero AI Policy
                </span>
                <span className="font-mono text-[10px] uppercase text-vt-secondary">
                  SHA-256 + RFC 6962 + RFC 3161
                </span>
              </div>
              <div>
                <span className="block font-mono text-base font-bold text-vt-white">
                  5 Languages
                </span>
                <span className="font-mono text-[10px] uppercase text-vt-secondary">
                  EN, HA, YO, IG, Pidgin
                </span>
              </div>
              <div>
                <span className="block font-mono text-base font-bold text-vt-white">
                  UN SDG 16 Anchor
                </span>
                <span className="font-mono text-[10px] uppercase text-vt-secondary">
                  + SDGs 10, 17, 9 &amp; 5
                </span>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5">
              {track.executiveSummaryBullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 font-sans text-sm leading-relaxed text-vt-white"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-vt-green" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <p className="mt-5 border-t border-vt-frame pt-3 font-sans text-xs text-vt-secondary">
              Independence Statement: VoteTrace Nigeria is strictly non-partisan and independent of
              INEC. The platform excludes reporter PII from public datasets and never projects or
              declares election winners.
            </p>
          </section>

          {/* Activation & Async Inbox Form (Hidden in print PDF) */}
          <div className="grid gap-6 lg:grid-cols-5 print:hidden">
            <section className="space-y-4 rounded-feature border border-vt-frame bg-vt-mint-tint/35 p-6 lg:col-span-2">
              <span className="vt-mono-label text-vt-green">
                ALREADY RECEIVED A PRIVATE EMAIL INVITE?
              </span>
              <h3 className="font-sans text-xl font-bold text-vt-white">
                1-Step Institutional Magic-Link Activation
              </h3>
              <p className="font-sans text-sm leading-relaxed text-vt-muted">
                Every invited CSO, international mission, faith peace desk, media house, and
                political party secretariat received a private 30-day onboarding link in their
                invitation email. Click that link directly from your inbox (or forward it internally
                to any verified colleague on the same domain) to activate immediately.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href="/partners"
                  className="vt-btn-primary inline-flex items-center gap-2 text-xs"
                >
                  <span>Open Partners &amp; Observers Portal</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="vt-btn-secondary inline-flex items-center gap-2 text-xs"
                >
                  <MapPin className="h-4 w-4" />
                  <span>Adopt a Polling Unit</span>
                </Link>
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vt-btn-outline inline-flex items-center gap-2 text-xs"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Official 2027 WhatsApp Channel</span>
                </a>
              </div>
            </section>

            <section className="rounded-feature border border-vt-frame bg-white p-6 shadow-sm lg:col-span-3">
              <span className="vt-mono-label text-vt-green">
                ASYNC CONSORTIUM, GRANT OR TECHNICAL QUESTION
              </span>
              <h3 className="mt-1 font-sans text-xl font-bold text-vt-white">
                Message Our Engineering &amp; Governance Desk Directly
              </h3>
              <p className="mt-1 font-sans text-xs text-vt-muted">
                Questions sent here route straight into our verified team inbox (
                <strong>agboola@votetrace.ng</strong>) for prompt written follow-up without needing
                a scheduled meeting.
              </p>

              {ticketCode ? (
                <div className="mt-5 rounded-tile border border-vt-green bg-vt-mint-tint/40 p-5">
                  <p className="font-mono text-xs font-bold uppercase text-vt-green">
                    INQUIRY LOGGED: {ticketCode}
                  </p>
                  <p className="mt-1 font-sans text-sm text-vt-white">
                    Thank you. Your institutional message has been queued for written response
                    from <strong>agboola@votetrace.ng</strong>.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleAsyncSubmit} className="mt-4 space-y-3">
                  <input
                    id="brief-website-hp"
                    name="websiteHoneypot"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="brief-name"
                        className="vt-mono-label mb-1 block text-vt-secondary"
                      >
                        YOUR NAME *
                      </label>
                      <input
                        id="brief-name"
                        type="text"
                        required
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Dr. Musa Abdullahi"
                        className="vt-input w-full"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="brief-email"
                        className="vt-mono-label mb-1 block text-vt-secondary"
                      >
                        WORK EMAIL *
                      </label>
                      <input
                        id="brief-email"
                        type="email"
                        required
                        value={senderEmail}
                        onChange={(e) => setSenderEmail(e.target.value)}
                        placeholder="coordinator@organization.org"
                        className="vt-input w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="brief-org"
                      className="vt-mono-label mb-1 block text-vt-secondary"
                    >
                      ORGANIZATION *
                    </label>
                    <input
                      id="brief-org"
                      type="text"
                      required
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="Organization or Mission Name"
                      className="vt-input w-full"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="brief-msg"
                      className="vt-mono-label mb-1 block text-vt-secondary"
                    >
                      QUESTION / COLLABORATION SCOPE *
                    </label>
                    <textarea
                      id="brief-msg"
                      rows={3}
                      required
                      value={messageBody}
                      onChange={(e) => setMessageBody(e.target.value)}
                      placeholder="Share your questions regarding observer access, consortium grants, API feeds, or MOU onboarding..."
                      className="vt-input w-full"
                    />
                  </div>

                  {submitError && (
                    <p className="font-sans text-xs text-vt-error" role="alert">
                      {submitError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="vt-btn-secondary inline-flex items-center gap-2 font-mono text-xs uppercase"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="vt-btn-primary inline-flex items-center gap-2 text-xs"
                    >
                      <Send className="h-4 w-4" />
                      <span>{submitting ? "SENDING..." : "SEND WRITTEN INQUIRY"}</span>
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
