import { electoralRepo } from "@/lib/electoral-repo";
import { PuExplorerClient } from "@/components/pu-explorer-client";
import { InecAttributionBanner } from "@/components/inec-attribution-banner";
import { JsonLd } from "@/components/json-ld";
import { TranslatedPageHeader } from "@/components/translated-page-header";
import { buildDatasetJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "2027 Polling Stations & 176,846 Units Lookup",
  description:
    "Find your 2027 Nigerian election polling station across all 176,846 official INEC polling units by state, LGA, ward, or delimitation code.",
  path: "/polling-units",
  keywords: [
    "2027 nigerian general election polling stations",
    "how many polling units do we have in nigeria",
    "INEC polling unit lookup Nigeria",
    "check my voting center Nigeria 2027",
    "176846 polling units Nigeria register",
  ],
});

export default async function PollingUnitsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; state_id?: string }>;
}) {
  const sp = await searchParams;
  const states = await electoralRepo.getStatesLive();
  const meta = electoralRepo.getMetadata();

  const initialStateId = sp.state_id ? Number(sp.state_id) : undefined;
  const initialPollingUnits =
    initialStateId && !Number.isNaN(initialStateId)
      ? await electoralRepo.getPollingUnitsLive({ stateId: initialStateId, limit: 60 })
      : await electoralRepo.getPollingUnitsLive({ limit: 40 });

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-12 lg:py-12">
      <JsonLd
        data={buildDatasetJsonLd({
          name: "Nigeria 2027 INEC Polling Unit Register (176,846 Units)",
          description:
            "Complete post-expansion register of 176,846 polling units across 8,809 wards, 774 local governments, and 36 states plus FCT in Nigeria.",
          path: "/polling-units",
          keywords: [
            "Nigeria polling units",
            "INEC PU codes",
            "176846 polling units",
            "2027 Nigerian General Elections",
          ],
        })}
      />
      <TranslatedPageHeader
        eyebrowKey="pollingUnitsEyebrow"
        titleKey="pollingUnitsTitle"
        descriptionKey="pollingUnitsDescTemplate"
        descriptionVars={{
          lgas: meta.nationalSummary.totalLocalGovernments,
          wards: meta.nationalSummary.totalWards.toLocaleString(),
          pus: meta.nationalSummary.totalPollingUnits.toLocaleString(),
        }}
      />

      <div className="mt-6">
        <InecAttributionBanner
          datasetLabel="state, LGA, ward, and 176,846 polling-unit records"
          sourceUrl="https://cvr.inecnigeria.org/pu"
        />
      </div>

      <div className="mt-6">
        <PuExplorerClient
          states={states}
          lgas={[]}
          wards={[]}
          pollingUnits={initialPollingUnits}
          initialQuery={sp.q ?? ""}
          initialStateId={
            initialStateId && !Number.isNaN(initialStateId)
              ? initialStateId
              : undefined
          }
        />
      </div>

      {/* Complete 36 States + FCT Official Register Table */}
      <section className="mt-16 border-t border-vt-slate pt-12">
        <span className="vt-mono-label text-vt-green">
          COMPLETE FEDERATION DIRECTORY
        </span>
        <h2 className="mt-2 font-sans text-2xl font-bold text-vt-white sm:text-3xl">
          All 36 Nigerian States & FCT Official Delimitation Totals
        </h2>

        <div className="mt-6 overflow-x-auto rounded-tile border border-vt-frame">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-vt-frame bg-vt-slate font-mono text-[11px] uppercase tracking-[1.5px] text-vt-green">
                <th className="px-4 py-3.5">INEC CODE</th>
                <th className="px-4 py-3.5">STATE / TERRITORY</th>
                <th className="px-4 py-3.5">CAPITAL</th>
                <th className="px-4 py-3.5">GEOPOLITICAL ZONE</th>
                <th className="px-4 py-3.5 text-right">LGAS</th>
                <th className="px-4 py-3.5 text-right">WARDS / RAS</th>
                <th className="px-4 py-3.5 text-right">POLLING UNITS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-vt-frame font-sans text-sm">
              {states.map((st) => (
                <tr
                  key={st.id}
                  className="bg-vt-canvas transition-colors hover:bg-vt-slate/50"
                >
                  <td className="px-4 py-3 font-mono text-xs font-bold text-vt-green tabular-nums">
                    {st.inecCode}
                  </td>
                  <td className="px-4 py-3 font-bold text-vt-white">
                    {st.name}
                  </td>
                  <td className="px-4 py-3 text-vt-muted">{st.capital}</td>
                  <td className="px-4 py-3 font-mono text-[11px] uppercase tracking-[1.3px] text-vt-secondary">
                    {st.geopoliticalZone}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-vt-muted tabular-nums">
                    {st.officialLgaCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-vt-muted tabular-nums">
                    {st.officialWardCount.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-bold text-vt-white tabular-nums">
                    {st.officialPuCount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
