"use client";

import Link from "next/link";
import type {
  Election,
  ElectionCategory,
  HydratedCandidacy,
  PoliticalParty,
} from "@votetrace/shared";
import { tf } from "@votetrace/shared";
import { StatusPill } from "@/components/status-pill";
import { PartyLogoBadge } from "@/components/party-logo-badge";
import { InecAttributionBanner } from "@/components/inec-attribution-banner";
import { TranslatedPageHeader } from "@/components/translated-page-header";
import { useLocale } from "@/lib/locale-context";
import { FileText, History } from "lucide-react";

const CATEGORIES: Array<{ label: string; value?: ElectionCategory | "ALL" }> = [
  { label: "PRESIDENTIAL", value: "PRESIDENTIAL" },
  { label: "GOVERNORSHIP", value: "GOVERNORSHIP" },
  { label: "SENATORIAL", value: "SENATORIAL" },
  { label: "HOUSE OF REPS", value: "HOUSE_OF_REPS" },
  { label: "STATE ASSEMBLY", value: "STATE_HOUSE_OF_ASSEMBLY" },
  { label: "ALL CONTESTS", value: "ALL" },
];

export function CandidatesView({
  elections,
  candidacies,
  partiesByElection,
  activeCategory,
  includeHistory,
}: {
  elections: Election[];
  candidacies: HydratedCandidacy[];
  partiesByElection: Record<string, PoliticalParty[]>;
  activeCategory?: ElectionCategory;
  includeHistory: boolean;
}) {
  const { t } = useLocale();

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-12 lg:py-12">
      <TranslatedPageHeader
        eyebrowKey="candidatesEyebrow"
        titleKey="candidatesTitle"
        descriptionKey="candidatesDesc"
      >
        <div className="mt-5">
          <InecAttributionBanner
            datasetLabel="2023 and 2027 published candidate lists"
            sourceUrl="https://www.inecnigeria.org/press"
            compact
          />
        </div>

        {/* Category Filter Pills + Audit History Toggle */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const selected =
                cat.value === "ALL"
                  ? activeCategory === undefined
                  : activeCategory === cat.value;
              const href =
                cat.value === "PRESIDENTIAL"
                  ? `/candidates${includeHistory ? "?history=true" : ""}`
                  : `/candidates?category=${cat.value}${
                      includeHistory ? "&history=true" : ""
                    }`;
              return (
                <Link
                  key={cat.label}
                  href={href}
                  className={
                    selected
                      ? "vt-btn-primary"
                      : "vt-btn-secondary font-mono text-xs uppercase tracking-[1.4px]"
                  }
                >
                  {cat.label}
                </Link>
              );
            })}
          </div>

          <Link
            href={`/candidates?${
              activeCategory ? `category=${activeCategory}&` : "category=ALL&"
            }history=${includeHistory ? "false" : "true"}`}
            className="vt-btn-outline gap-2"
          >
            <History className="h-4 w-4" />
            <span>
              {includeHistory
                ? "HIDE SUPERSEDED VERSIONS"
                : "SHOW SUBSTITUTION HISTORY (V1 → V2)"}
            </span>
          </Link>
        </div>
      </TranslatedPageHeader>

      {/* Election-Specific Form EC8A Template Schemas */}
      <section className="mt-8">
        <h2 className="vt-mono-label text-vt-green">
          {t.candTemplatesHeading} ({elections.length})
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {elections.map((elec) => {
            const participatingParties = partiesByElection[elec.id] ?? [];
            return (
              <div
                key={elec.id}
                className="rounded-tile border border-vt-frame bg-vt-slate p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-ledger bg-vt-flag px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[1.5px] text-white">
                    FORM {elec.officialFormCode}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[1.3px] text-vt-secondary tabular-nums">
                    {elec.electionDate}
                  </span>
                </div>
                <h3 className="mt-3 font-sans text-lg font-bold text-vt-white">
                  {elec.title}
                </h3>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[1.2px] text-vt-hover">
                  {t.candPartiesInContest}{" "}
                  {participatingParties.map((p) => p.acronym).join(", ")} (
                  {participatingParties.length})
                </p>
                <p className="mt-2 font-sans text-xs text-vt-secondary">
                  {tf(t.candSheetBandTemplate, {
                    band: elec.formTemplateSchema.paperColorBand,
                    count: elec.formTemplateSchema.summaryFields.length,
                  })}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Versioned Candidacy Cards */}
      <section className="mt-12">
        <h2 className="vt-mono-label text-vt-green">
          {t.candRecordsHeading} ({candidacies.length})
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {candidacies.map((cy) => (
            <article
              key={cy.id}
              className={`rounded-tile border p-6 ${
                cy.isCurrent
                  ? "border-vt-white bg-vt-canvas"
                  : "border-vt-amber bg-vt-slate/50"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PartyLogoBadge
                    acronym={cy.party.acronym}
                    name={cy.party.name}
                    logoUrl={cy.party.logoUrl}
                    size="sm"
                  />
                  <span className="rounded-ledger bg-[#111827] px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-[1.5px] text-white">
                    {cy.party.acronym}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[1.4px] text-vt-secondary">
                    {t.candVersionPrefix}
                    {cy.versionNumber}
                  </span>
                </div>

                <StatusPill
                  variant={
                    !cy.isCurrent
                      ? "UNDER_VERIFICATION"
                      : cy.candidacyStatus === "COURT_ORDERED"
                      ? "CONFLICTING_SUBMISSIONS"
                      : "CORROBORATED_EVIDENCE"
                  }
                  customLabel={
                    !cy.isCurrent
                      ? `SUPERSEDED (V${cy.versionNumber})`
                      : `${cy.candidacyStatus} · V${cy.versionNumber}`
                  }
                />
              </div>

              <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[1.5px] text-vt-green">
                {cy.electionTitle} · {cy.stateName}
              </p>

              <h3 className="mt-1.5 font-sans text-xl font-bold text-vt-white">
                {cy.candidate.fullName}
              </h3>

              {cy.runningMate && (
                <p className="mt-1 font-sans text-sm text-vt-muted">
                  {t.candRunningMate} <strong>{cy.runningMate.fullName}</strong>
                </p>
              )}

              {cy.changeReason && (
                <p className="mt-3 rounded-ledger border border-vt-emerald bg-vt-mint-tint px-3 py-2 font-sans text-xs text-vt-rail">
                  {t.candAuditNote} {cy.changeReason}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-vt-frame pt-4 font-mono text-[11px] uppercase tracking-[1.3px] text-vt-secondary">
                <span>
                  {t.candPublishedPrefix} {cy.publicationDate}
                </span>
                <a
                  href={cy.sourceDocumentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="vt-link inline-flex items-center gap-1 text-vt-green"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{t.candOfficialSource} ↗</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
