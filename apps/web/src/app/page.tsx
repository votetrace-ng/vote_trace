import { electoralRepo } from "@/lib/electoral-repo";
import { governanceRepo } from "@/lib/governance-repo";
import { LandingContent } from "@/components/landing-content";

export default async function LandingPage() {
  const meta = electoralRepo.getMetadata();
  const [states, parties, elections, publicPartners] = await Promise.all([
    electoralRepo.getStatesLive(),
    electoralRepo.getPoliticalPartiesLive(),
    electoralRepo.getElectionsLive(),
    governanceRepo.listPublicAccreditedPartners().catch(() => []),
  ]);

  const zoneRollups = Array.from(
    states.reduce((acc, st) => {
      const curr = acc.get(st.geopoliticalZone) ?? {
        zone: st.geopoliticalZone,
        states: 0,
        lgas: 0,
        wards: 0,
        pus: 0,
      };
      curr.states += 1;
      curr.lgas += st.officialLgaCount;
      curr.wards += st.officialWardCount;
      curr.pus += st.officialPuCount;
      acc.set(st.geopoliticalZone, curr);
      return acc;
    }, new Map<string, { zone: string; states: number; lgas: number; wards: number; pus: number }>())
  ).map(([, v]) => v);

  const categoryLabels = [
    "PRESIDENTIAL",
    "GOVERNORSHIP",
    "SENATORIAL",
    "HOUSE_OF_REPS",
    "STATE_HOUSE_OF_ASSEMBLY",
  ]
    .filter((cat) =>
      elections.length === 0 ? true : elections.some((e) => e.category === cat)
    )
    .map((cat) =>
      cat
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
    )
    .join(", ");

  return (
    <LandingContent
      totalPollingUnits={meta.nationalSummary.totalPollingUnits}
      totalWards={meta.nationalSummary.totalWards}
      totalLocalGovernments={meta.nationalSummary.totalLocalGovernments}
      registeredPoliticalParties={
        parties.length > 0
          ? parties.length
          : meta.nationalSummary.registeredPoliticalParties
      }
      partyCount={parties.length}
      categoryLabels={categoryLabels}
      zoneRollups={zoneRollups}
      publicPartners={publicPartners}
    />
  );
}
