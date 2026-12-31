export type BlogCategory =
  | "Electoral Law & Rules"
  | "Polling Unit Operations"
  | "Disinformation Defense"
  | "Constituencies & Ballots"
  | "Audit & Technology";

export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogRelatedLink {
  label: string;
  href: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: BlogCategory;
  author: string;
  publishedAt: string;
  updatedAt: string;
  readMinutes: number;
  keywords: string[];
  keyTakeaways: string[];
  sections: BlogSection[];
  faqs: BlogFaq[];
  relatedLinks: BlogRelatedLink[];
}

export const BLOG_CATEGORIES: BlogCategory[] = [
  "Electoral Law & Rules",
  "Polling Unit Operations",
  "Disinformation Defense",
  "Constituencies & Ballots",
  "Audit & Technology",
];

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-win-presidential-election-nigeria-25-percent-rule-2027",
    title: "How to Win the Nigerian Presidential Election: The 25% in Two-Thirds States Rule Explained",
    shortTitle: "Presidential 25% Two-Thirds Rule",
    description:
      "Plain-English constitutional guide to Section 134 of the 1999 Constitution: simple majority plus 25% of votes in at least two-thirds of the 36 states and FCT, run-off thresholds, and independent tracking.",
    category: "Electoral Law & Rules",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readMinutes: 7,
    keywords: [
      "how to win presidential election nigeria",
      "25 percent 24 states rule nigeria",
      "section 134 constitution nigeria election",
      "nigeria presidential runoff rules 2027",
      "fct 25 percent requirement nigeria",
      "inec presidential declaration rules",
    ],
    keyTakeaways: [
      "A presidential candidate needs the highest number of valid votes cast nationwide AND at least 25% (one-quarter) of votes in two-thirds of the 36 states and the FCT.",
      "Two-thirds of 36 states equals 24 states; constitutional jurisprudence around FCT Abuja makes every state spread metric critical for transparent verification.",
      "If no candidate meets both tests on the first ballot, Section 134(3) mandates a run-off election between the top two threshold qualifiers within 21 days.",
      "VoteTrace tracks verified Form EC8A polling unit submissions across all 36 states and the FCT without declaring winners or projecting outcomes.",
    ],
    sections: [
      {
        id: "constitutional-two-part-test",
        heading: "1. The Two-Part Constitutional Test (Section 134)",
        paragraphs: [
          "Under Section 134(1) and (2) of the Constitution of the Federal Republic of Nigeria 1999 (as amended), winning the presidency requires more than a raw national plurality. A candidate must satisfy two distinct mathematical thresholds at the same time.",
          "First, the candidate must score the highest number of valid votes cast across the entire federation. Second, the candidate must secure at least one-quarter (25%) of the valid votes cast in at least two-thirds of all states in the federation and the Federal Capital Territory, Abuja.",
        ],
        bullets: [
          "Test A (National Plurality): Score more total valid votes nationwide than every other candidate on the ballot.",
          "Test B (Geographic Spread): Achieve at least 25% of valid votes in at least 24 states (two-thirds of 36 states) and meet the constitutional FCT standing rule.",
          "Both totals depend exclusively on valid votes cast, excluding rejected or voided ballots recorded on INEC Form EC8A.",
        ],
      },
      {
        id: "how-percentages-are-calculated",
        heading: "2. How 25% State Spread Is Calculated From Polling Units",
        paragraphs: [
          "Every state's percentage begins at the polling unit level on Election Day (Saturday, January 16, 2027 for Presidential and National Assembly polls). Polling unit Form EC8A figures flow upward through Ward (EC8B), LGA (EC8C), and State (EC8D) collation before national collation on Form EC8E in Abuja.",
          "Because rejected ballots and cancelled polling units change the denominator (Total Valid Votes Cast), citizen observers and party agents must record both Total Accredited Voters and Rejected Votes alongside party scores.",
        ],
        bullets: [
          "State Party Share = (Candidate Valid Votes in State / Total Valid Votes Cast in State) x 100.",
          "Watch Total Valid Votes vs. Total Accredited Voters (BVAS count) on every EC8A sheet to ensure arithmetic integrity.",
          "Check state-by-state EC8A coverage directly on the VoteTrace Live Dashboard (/dashboard) and Elections Directory (/elections).",
        ],
      },
      {
        id: "runoff-and-inconclusive-rules",
        heading: "3. What Happens If Nobody Meets Both Thresholds (Run-Off Rules)",
        paragraphs: [
          "If no candidate satisfies both the highest-vote rule and the 25% geographic spread requirement on the first ballot, INEC is constitutionally required under Section 134(3) and (4) to arrange a second election (a run-off) within 21 days of the declaration.",
          "The run-off features only two candidates: the candidate with the highest national vote total and one remaining candidate among those who scored a majority of votes in the highest number of states.",
        ],
        bullets: [
          "Zero Winner Projection on VoteTrace: VoteTrace is an evidence archive, not an official returning body. Only INEC announces and returns winners.",
          "Where citizen EC8A uploads and official figures diverge, VoteTrace flags discrepancies publicly rather than overwriting minority evidence.",
        ],
      },
    ],
    faqs: [
      {
        question: "How many states are two-thirds of 36 states in Nigeria?",
        answer:
          "Two-thirds of 36 states equals 24 states. Under Section 134 of the 1999 Constitution, the requirement also references the Federal Capital Territory, Abuja alongside the states of the federation.",
      },
      {
        question: "Are rejected ballots counted when calculating the 25% threshold?",
        answer:
          "No. Percentages are calculated against Total Valid Votes Cast in each state, not total accredited voters or rejected ballots.",
      },
      {
        question: "Does VoteTrace calculate whether a candidate has met 25% in 24 states?",
        answer:
          "VoteTrace displays verified state and polling unit tallies per party alongside sample coverage rates, while leaving all constitutional declarations strictly to INEC and election petition tribunals.",
      },
    ],
    relatedLinks: [
      { label: "Live National & State Ledger", href: "/dashboard" },
      { label: "All 37 States Election Directory", href: "/elections" },
      { label: "Electoral Act & Evidence Guide", href: "/guides/evidence-act-section-84-electronic-evidence-nigeria" },
    ],
  },
  {
    slug: "nigeria-election-tribunal-process-electoral-act-deadlines-2027",
    title: "Nigeria Election Petition Tribunal Process: Deadlines, Evidence Act Rules, and BVAS Inspection",
    shortTitle: "Election Petition Tribunal Guide",
    description:
      "Understand how election petitions work in Nigeria: the 21-day filing deadline, 180-day tribunal trial window, BVAS inspection orders, and Evidence Act Section 84 admissibility.",
    category: "Electoral Law & Rules",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readMinutes: 8,
    keywords: [
      "nigeria election tribunal process",
      "how long does election petition take in nigeria",
      "21 days election petition filing deadline",
      "bvas inspection tribunal nigeria",
      "electoral act tribunal evidence",
      "evidence act section 84 election petition",
    ],
    keyTakeaways: [
      "Section 285(5) of the Constitution gives an aggrieved candidate or political party strictly 21 days from the date results are declared to file an election petition.",
      "The Election Petition Tribunal must deliver judgment in writing within 180 days from the date of filing, and appeals have a strict 60-day window.",
      "Original duplicate Form EC8A sheets, BVAS machine accreditation logs, and Section 84 certificates for electronic files form the backbone of credible post-election challenges.",
      "Every VoteTrace evidence package exports cryptographic SHA-256 hashes, RFC 3161 timestamps, and a printable Section 84 compliance affidavit.",
    ],
    sections: [
      {
        id: "constitutional-clock",
        heading: "1. The Strict Constitutional Clock (21 Days, 180 Days, 60 Days)",
        paragraphs: [
          "Election litigation in Nigeria operates under inflexible constitutional timelines codified in Section 285 of the 1999 Constitution and the Electoral Act. Unlike ordinary civil lawsuits, courts cannot extend the filing window once the statutory clock expires.",
          "Presidential petitions start at the Court of Appeal sitting as the Presidential Election Petition Court (PEPC) and appeal only to the Supreme Court. Governorship, National Assembly, and State Assembly petitions start at state-level tribunals.",
        ],
        bullets: [
          "21 Days to File: Calculated strictly from the date INEC formally declares the result.",
          "180 Days for Tribunal Judgment: The tribunal must hear all witnesses and deliver written judgment within 180 days of filing.",
          "60 Days for Appeals: Each appellate stage (Court of Appeal and Supreme Court) must deliver judgment within 60 days of the preceding judgment.",
        ],
      },
      {
        id: "primary-evidence-and-bvas",
        heading: "2. Form EC8A, BVAS Logs, and Burden of Proof",
        paragraphs: [
          "In Nigerian election jurisprudence, petitioners challenging polling unit tallies generally must tender polling-unit level documentation (Form EC8A) and demonstrate specifically how non-compliance or over-voting affected the outcome across disputed units.",
          "Following court orders after result declarations, parties routinely apply to inspect INEC materials including BVAS machines, Voters Registers, and certified IReV uploads.",
        ],
        bullets: [
          "Polling Unit Primacy: Collation totals (EC8B-EC8E) are only as valid as the signed polling unit EC8A forms beneath them.",
          "BVAS Accreditation Proof: Electronic accreditation records establish the ceiling of accredited voters at a unit.",
          "Timestamped Citizen Backups: Independent duplicate EC8A photos sealed with SHA-256 hashes on Election Day cannot be silently backdated.",
        ],
      },
      {
        id: "section-84-electronic-certificates",
        heading: "3. Preparing Electronic Evidence Under Evidence Act Section 84",
        paragraphs: [
          "Any digital photo, server export, or cryptographic audit log presented in a Nigerian court must satisfy Section 84 of the Evidence Act 2011 (as amended in 2023). Simply printing a phone screenshot without provenance metadata risks rejection as uncertified secondary evidence.",
          "VoteTrace automatically computes a SHA-256 digest in the user's browser before upload, anchors the batch into a public RFC 6962 Merkle Tree, and allows anyone to download an offline Verification Bundle.",
        ],
        bullets: [
          "Open any verified polling unit record on VoteTrace to inspect its Evidence Hash and RFC 3161 TSA timestamp.",
          "Use the Section 84 Affidavit Wizard inside VoteTrace Evidence Bundles to review device and chain-of-custody metadata.",
          "Verify any downloaded bundle offline using /integrity without trusting our live servers.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can an election petition be filed 22 days after results are declared?",
        answer:
          "No. Under Section 285(5) of the Constitution, the 21-day window is absolute and cannot be extended by any tribunal or court.",
      },
      {
        question: "Who can file an election petition in Nigeria?",
        answer:
          "Under the Electoral Act, an election petition may be presented by a candidate in the election or a political party that participated in the election.",
      },
      {
        question: "Does VoteTrace provide legal advice or represent petitioners?",
        answer:
          "No. VoteTrace is a non-partisan public civic archive providing verifiable evidence tools and open metadata for citizens, observers, journalists, and legal researchers.",
      },
    ],
    relatedLinks: [
      { label: "Offline Cryptographic Verifier", href: "/integrity" },
      { label: "Evidence Act Section 84 Guide", href: "/guides/evidence-act-section-84-electronic-evidence-nigeria" },
      { label: "Read Methodology & Trust Model", href: "/methodology" },
    ],
  },
  {
    slug: "over-voting-and-margin-of-lead-principle-inec-explained",
    title: "What Is Over-Voting and the Margin-of-Lead Principle in Nigerian Elections?",
    shortTitle: "Over-Voting & Margin of Lead",
    description:
      "Learn how INEC defines over-voting using BVAS accredited voter counts, when a polling unit result is cancelled under Electoral Act Section 51, and how the margin-of-lead rule works.",
    category: "Polling Unit Operations",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readMinutes: 6,
    keywords: [
      "what is overvoting in nigeria election",
      "margin of lead principle inec",
      "electoral act section 51 overvoting",
      "inconclusive election nigeria rules",
      "cancelled polling unit votes nigeria",
      "bvas total accredited voters check",
    ],
    keyTakeaways: [
      "Under Section 51(2) of the Electoral Act, over-voting occurs whenever Total Votes Cast at a polling unit exceed the Total Number of Accredited Voters recorded on BVAS.",
      "If over-voting is verified at a polling unit, the Presiding Officer or Collation Officer must cancel the election result for that unit (zero votes recorded).",
      "Under INEC's Margin-of-Lead principle, an election is declared inconclusive if the total Registered Voters in cancelled polling units exceeds the margin between the leading and runner-up candidates.",
      "Citizens can check for arithmetic mismatches on polling unit sheets directly on VoteTrace by comparing BVAS accreditation against Total Valid + Rejected Votes.",
    ],
    sections: [
      {
        id: "section-51-overvoting-formula",
        heading: "1. The Section 51 Over-Voting Formula",
        paragraphs: [
          "Historically, over-voting in Nigeria was measured only against total registered voters in the register. The Electoral Act tightened this standard significantly: accreditation via BVAS now determines the real-time ceiling of legitimate ballots for that specific election day.",
          "Whenever Total Votes Cast (Valid Votes + Rejected Votes) exceeds Total Accredited Voters recorded on BVAS and entered in Box 3 of Form EC8A, over-voting has occurred.",
        ],
        bullets: [
          "Total Votes Cast = Sum of all party valid votes + Rejected ballots.",
          "Accredited Ceiling = Total Voters Accredited via BVAS (entered by Presiding Officer before sorting).",
          "Over-Voting Trigger: If Total Votes Cast > Total Accredited Voters, Electoral Act Section 51(2) requires cancellation of that unit's tally.",
        ],
      },
      {
        id: "margin-of-lead-explained",
        heading: "2. How the Margin-of-Lead Principle Decides Supplementary Polls",
        paragraphs: [
          "When polling units are cancelled due to violence, BVAS disruption, or over-voting, returning officers cannot simply ignore the disenfranchised voters if their numbers could mathematically change the outcome.",
          "INEC's Regulations and Guidelines compare two figures: the Margin of Lead (Leading Candidate Votes minus Runner-Up Candidate Votes) versus the Total Number of Voters Who Collected PVCs (or registered voters, per prevailing guideline) in all cancelled polling units.",
        ],
        bullets: [
          "If Margin of Lead > Total Eligible Voters in Cancelled Units: A winner can be returned on the spot because supplementary votes could not bridge the gap.",
          "If Total Eligible Voters in Cancelled Units >= Margin of Lead: The election is declared Inconclusive and supplementary elections are scheduled in the affected units.",
        ],
      },
      {
        id: "citizen-checks-on-ec8a",
        heading: "3. Three Fast Checks Every Voter Can Run Before Leaving a Polling Unit",
        paragraphs: [
          "At close of polls and ballot counting, citizens remaining peacefully at the polling unit boundary can verify arithmetic alongside party agents before the Presiding Officer leaves for the ward collation centre.",
        ],
        bullets: [
          "Check 1: Does Total Accredited Voters match the count announced from the BVAS screen?",
          "Check 2: Does Sum of Party Scores + Rejected Ballots equal or fall below Total Accredited Voters?",
          "Check 3: Is Form EC8A signed and stamped by the Presiding Officer and countersigned by available party agents?",
        ],
      },
    ],
    faqs: [
      {
        question: "If one ballot extra is cast above accreditation, is the unit cancelled?",
        answer:
          "Under Section 51(2) of the Electoral Act, where total votes cast exceed the number of accredited voters at a polling unit, the result of that polling unit shall be declared null and void.",
      },
      {
        question: "Why does VoteTrace display Rejected Votes and Accredited Voters alongside party scores?",
        answer:
          "Recording both accreditation and rejected ballots allows citizens and automated integrity checks to flag suspected arithmetic mismatches transparently.",
      },
      {
        question: "Does VoteTrace mark an election as inconclusive?",
        answer:
          "No. VoteTrace flags polling unit anomalies and conflicting reports for public inspection while leaving all returning decisions strictly to INEC.",
      },
    ],
    relatedLinks: [
      { label: "Live Anomaly & Integrity Queue", href: "/dashboard" },
      { label: "Submit Verified EC8A & Incident", href: "/submit" },
      { label: "BVAS, IReV & Form EC8A Guide", href: "/guides/bvas-irev-form-ec8a-guide" },
    ],
  },
  {
    slug: "election-day-voter-rights-nigeria-what-to-do-if-bvas-fails",
    title: "Election Day Voter Rights in Nigeria: What to Do If BVAS Fails, Polling Starts Late, or Intimidation Occurs",
    shortTitle: "Election Day Voter Rights & BVAS Failure",
    description:
      "Know your legal rights at any of Nigeria's 176,846 polling units: the 8:30 AM to 2:30 PM voting window, what happens if you are in the queue at 2:30 PM, BVAS backup steps, and incident reporting.",
    category: "Polling Unit Operations",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readMinutes: 7,
    keywords: [
      "what to do if bvas fails election day",
      "nigeria election voting hours 2027",
      "voter rights nigeria polling unit",
      "in queue at 230pm nigeria election",
      "can you snap ec8a at polling unit",
      "report polling unit intimidation nigeria",
    ],
    keyTakeaways: [
      "Official INEC voting hours run from 8:30 AM to 2:30 PM WAT, and every voter already physically standing in the queue at 2:30 PM has the right to be accredited and vote.",
      "Voters must present a valid Permanent Voter Card (PVC); " +
        "No PVC, No Voting applies strictly under INEC rules (no temporary slip voting unless expressly authorized by INEC).",
      "When a BVAS device malfunctions and cannot be repaired within official time, INEC guidelines require replacement or scheduling extension rather than reverting to manual un-accredited voting.",
      "Citizens can log polling unit incidents (delay, BVAS failure, harassment by security personnel, party agents, or officials) with tamper-evident hashes via VoteTrace.",
    ],
    sections: [
      {
        id: "hours-and-queue-right",
        heading: "1. Official Hours (8:30 AM - 2:30 PM) and the 2:30 PM Queue Protection",
        paragraphs: [
          "Across Nigeria's 176,846 polling units, polls officially open at 8:30 AM WAT and close at 2:30 PM WAT on both January 16, 2027 (Presidential and National Assembly) and February 6, 2027 (Governorship and State Assembly).",
          "A crucial protection under INEC regulations is the queue rule: at 2:30 PM, a security officer or polling official stands behind the last voter in line. Every single person ahead of that cutoff point must still be accredited and allowed to cast their ballot.",
        ],
        bullets: [
          "Arrive early with your Permanent Voter Card (PVC) and verify your polling unit code beforehand.",
          "If election materials arrive late, document the actual opening time peacefully and report it on VoteTrace (/submit).",
          "Never surrender your PVC to any party agent, official, or stranger at or near the polling area.",
        ],
      },
      {
        id: "bvas-failure-protocols",
        heading: "2. What Happens If BVAS Fails Fingerprint or Facial Accreditation",
        paragraphs: [
          "BVAS supports two biometric checks: fingerprint scan first, and facial recognition fallback if fingerprints cannot be read cleanly. If your fingerprint fails due to dust, moisture, or worn ridges, calmly ask the Assistant Presiding Officer (APO) to switch to facial verification on the BVAS device.",
          "If the BVAS unit itself experiences a hardware crash or battery depletion across the polling unit, the Presiding Officer must contact the Ward Registration Area Technical Support (RATECH) officer or Supervisory Presiding Officer (SPO) for immediate repair or replacement.",
        ],
        bullets: [
          "No Manual Accreditation Bypass: Counting votes without BVAS accreditation renders a unit vulnerable to total cancellation under Electoral Act Section 51.",
          "Escalate Delays Immediately: Note the exact time BVAS went offline and whether RATECH responded.",
          "Verify Your Own Polling Unit: Keep your Polling Unit Code handy on VoteTrace (/polling-units) to speed up incident filing.",
        ],
      },
      {
        id: "intimidation-and-cameras",
        heading: "3. Filming Counting, Guarding Secrecy, and Reporting Misconduct",
        paragraphs: [
          "Secret balloting applies inside the voting cubicle: photographing your own marked ballot paper is prohibited because it enables vote-buying verification. However, once polling closes and public counting and pasting of Form EC8A begin at the polling unit, public transparency rules protect citizen observation from outside the marked perimeter.",
          "If party agents, security personnel, officials, or non-state actors disrupt counting, coerce voters, or praise-worthily defend voters against disruption, file a factual incident report on VoteTrace (/submit) attaching timestamped media.",
        ],
        bullets: [
          "Secret Cubicle Rule: Keep phones put away inside the voting booth.",
          "Public Counting Rule: Stand behind the perimeter tape and record the announced totals and posted Form EC8A clearly.",
          "Report Any Actor Objectively: VoteTrace incident logs accept misconduct and positive civic-duty reports covering party agents, security operatives, officials, and observers.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I vote without my PVC in the 2027 Nigerian general election?",
        answer:
          "No. Under INEC accreditation rules, only voters presenting a valid Permanent Voter Card (PVC) matched on the BVAS device can vote.",
      },
      {
        question: "Can security personnel force voters in the queue at 2:30 PM to go home?",
        answer:
          "No. Voters already standing in line at 2:30 PM are legally entitled to complete accreditation and cast their ballots before sorting begins.",
      },
      {
        question: "Where should I report late materials, BVAS failure, or polling unit intimidation?",
        answer:
          "Report official incidents to INEC situation channels (ICCC) and document independent SHA-256 timestamped proof on VoteTrace (/submit).",
      },
    ],
    relatedLinks: [
      { label: "Submit Incident or EC8A Proof", href: "/submit" },
      { label: "Search Your Polling Unit Code", href: "/polling-units" },
      { label: "PVC, BVAS & Queue Guide", href: "/guides/pvc-bvas-voting-hours-checklist-nigeria-2027" },
    ],
  },
  {
    slug: "how-to-spot-fake-form-ec8a-and-ai-election-disinformation",
    title: "How to Spot Fake Form EC8A Images and AI Election Disinformation on WhatsApp, X, and TikTok",
    shortTitle: "Spotting Fake EC8A & AI Misinfo",
    description:
      "Practical verification checklist for Nigerian voters and journalists: 6 forensic clues on fake Form EC8A sheets, synthetic audio/video deepfakes, and checking SHA-256 hashes before forwarding.",
    category: "Disinformation Defense",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readMinutes: 6,
    keywords: [
      "spot fake form ec8a nigeria",
      "nigeria election fake news whatsapp",
      "deepfake audio nigeria election 2027",
      "verify inec result sheet online",
      "verify form ec8a sha256",
      "election disinformation check nigeria",
    ],
    keyTakeaways: [
      "Viral WhatsApp screenshots frequently recycle old 2019 or 2023 Form EC8A sheets with cropped dates, altered digits, or mismatched Polling Unit delimitation codes.",
      "Generative AI voice clones and edited videos often feature unnatural breathing pauses, missing ambient crowd noise, or lip-sync jitter at word edges.",
      "Before forwarding any dramatic result claim, verify the 9-digit Polling Unit Delimitation Code (State-LGA-Ward-PU) and run arithmetic checks across every party row.",
      "Every authentic VoteTrace record links to an immutable SHA-256 digest and RFC 3161 timestamp verifiable offline at /integrity.",
    ],
    sections: [
      {
        id: "six-clues-fake-ec8a",
        heading: "1. Six Forensic Clues on Forged Form EC8A Sheets",
        paragraphs: [
          "During peak Election Day hours, fabricated Form EC8A result images circulate rapidly across WhatsApp broadcast lists and X threads to suppress turnout or claim premature victory. Real INEC Form EC8A sheets contain consistent structural anchors.",
        ],
        bullets: [
          "1. Delimitation Code Match: Verify the State / LGA / Ward / Polling Unit code against VoteTrace (/polling-units); forgers often leave an old LGA name paired with the wrong code.",
          "2. Election Type Header: Ensure the sheet explicitly reads 2027 and matches the right ballot (Presidential, Senate, House, Governorship, or State Assembly).",
          "3. Row-by-Row Sum Check: Add every party score plus Rejected Votes and check whether the sum equals Total Valid + Rejected Votes and remains <= Total Accredited Voters.",
          "4. Digit Font & Ink Consistency: Zoom in on high-vote numbers (e.g., an added leading '1' or '9') to spot uneven pen pressure, digital MS Paint blur, or mismatched background grain.",
          "5. Words vs. Figures Line: Real Presiding Officers write scores in both Figures AND Words; viral edits frequently alter digits while leaving the written words untouched.",
          "6. Signatures & Official Stamp: Check for the Presiding Officer signature, official stamp, and party agent countersignatures.",
        ],
      },
      {
        id: "ai-audio-and-recycled-video",
        heading: "2. Detecting AI Voice Clones and Recycled Election Videos",
        paragraphs: [
          "Ahead of 2027, synthetic voice clips impersonating election officials, candidates, and security commanders pose a rising verification hazard. Recycled 2015, 2019, or 2023 protest or ballot-snatching clips are also frequently reposted with breaking-news captions.",
        ],
        bullets: [
          "Pause Before Forwarding: Check whether credible independent verification desks or multiple local observers at the named LGA confirm the event.",
          "Inspect Audio Hygiene: Real phone recordings at Nigerian collation centers carry noisy ambient acoustics; unnaturally clean studio-like audio claiming to be a live leak warrants skepticism.",
          "Look Up Ground Truth First: Search the exact LGA and Polling Unit on VoteTrace (/elections) to see whether citizen uploads and incident reports exist for that unit.",
        ],
      },
      {
        id: "cryptographic-proof-vs-screenshots",
        heading: "3. Why Screenshots Are Weak and SHA-256 Bundles Are Strong",
        paragraphs: [
          "An ordinary social media screenshot loses EXIF metadata, upload timing, and file provenance the moment WhatsApp re-compresses it. By contrast, cryptographic sealing binds the exact file bytes to a provable timestamp.",
        ],
        bullets: [
          "When you upload a result on VoteTrace, your browser hashes the file locally (SHA-256) before sending.",
          "Anyone can download a Polling Unit Verification Bundle and inspect its Merkle inclusion proof in /integrity with zero internet dependency.",
        ],
      },
    ],
    faqs: [
      {
        question: "How do I know if a Form EC8A photo shared on WhatsApp is from 2023 instead of 2027?",
        answer:
          "Check the election date and header printed at the top of Form EC8A, verify the Ward/PU code in our polling unit lookup (/polling-units), and look for a matching 2027 timestamped submission on VoteTrace or INEC IReV.",
      },
      {
        question: "Does VoteTrace use AI to generate or guess missing election numbers?",
        answer:
          "Never. VoteTrace strictly bans generative AI and synthetic data. Every tally must come from human-submitted evidence and human-verified EC8A records.",
      },
      {
        question: "Can I verify a downloaded VoteTrace JSON evidence bundle offline?",
        answer:
          "Yes. Visit /integrity and load any downloaded bundle to recompute SHA-256 leaf hashes and RFC 6962 Merkle proofs completely inside your browser.",
      },
    ],
    relatedLinks: [
      { label: "Run Offline Evidence Verifier", href: "/integrity" },
      { label: "Search Official Polling Units", href: "/polling-units" },
      { label: "Track Misleading Claims in Real Time", href: "/dashboard" },
    ],
  },
  {
    slug: "diaspora-voting-and-first-time-voter-checklist-nigeria-2027",
    title: "Can Nigerians in the Diaspora Vote in 2027? Plus the Complete First-Time Voter & CVR Checklist",
    shortTitle: "Diaspora Voting & First-Time Voter Checklist",
    description:
      "Clear legal answer on diaspora voting in Nigeria's 2027 elections, plus how first-time voters check PVC status, transfer polling units, and support transparent monitoring from abroad.",
    category: "Polling Unit Operations",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readMinutes: 6,
    keywords: [
      "can diaspora vote in nigeria 2027",
      "nigeria diaspora voting update",
      "first time voter checklist nigeria 2027",
      "how to check voter registration status inec",
      "pvc transfer polling unit nigeria",
      "nigerians abroad monitor 2027 election",
    ],
    keyTakeaways: [
      "Absentee or embassy diaspora voting is NOT enacted for Nigeria's 2027 general elections unless a specific constitutional amendment and Electoral Act operational bill are signed and implemented well before polls.",
      "Citizens registered in Nigeria must appear in person at their assigned polling unit with their PVC to vote on January 16 and February 6, 2027.",
      "First-time voters should verify their registration status via INEC's voter verification portal early, confirm their exact Ward and Polling Unit code, and collect their PVC prior to INEC cutoff deadlines.",
      "Nigerians in the diaspora still play a decisive civic role: adopting home polling units on VoteTrace, verifying family EC8A uploads, and auditing Merkle evidence bundles.",
    ],
    sections: [
      {
        id: "diaspora-voting-legal-status",
        heading: "1. Legal Reality of Diaspora Voting Ahead of 2027",
        paragraphs: [
          "For years, Nigerian communities in the UK, US, Canada, Europe, and across Africa have advocated for out-of-country voting at embassies and consulates. However, enabling diaspora voting requires explicit constitutional amendments (modifying residency and polling-station registration provisions in Sections 77, 117, 132, and 178) as well as Electoral Act amendments.",
          "Unless both the National Assembly and required two-thirds of State Houses of Assembly complete constitutional amendment procedures in time, voting in 2027 remains strictly in-person inside Nigeria at your registered polling unit.",
        ],
        bullets: [
          "Avoid Scams: No legitimate INEC online ballot portal exists for overseas voting. Any website asking for NIN, BVN, or fees to register for 'online diaspora voting' is fraudulent.",
          "If Travelling Home to Vote: Ensure your PVC belongs to the polling unit where you will physically be on January 16 and February 6, 2027.",
        ],
      },
      {
        id: "first-time-voter-checklist",
        heading: "2. Step-by-Step First-Time Voter & CVR Checklist",
        paragraphs: [
          "Turning 18 or transferring your registration between Nigerian states? Follow this pre-election checklist well before INEC suspends Continuous Voter Registration (CVR) ahead of polls.",
        ],
        bullets: [
          "Verify Status Early: Confirm your name, VIN (Voter Identification Number), State, LGA, Ward, and Polling Unit on official INEC portals.",
          "Transfer Polling Unit If You Moved: Students, NYSC corps members, and relocated workers must apply for a polling unit transfer before the INEC statutory deadline rather than trying to vote at a new address with an old unit's PVC.",
          "Collect Your Physical PVC: Digital slips do not grant voting access on Election Day.",
          "Bookmark Your Polling Unit Page: Find your polling unit on VoteTrace (/polling-units) so your family and community can track submissions there.",
        ],
      },
      {
        id: "how-diaspora-can-participate-safely",
        heading: "3. Four Ways Nigerians Abroad Can Strengthen 2027 Transparency",
        paragraphs: [
          "Even without an overseas ballot box, Nigerians in the diaspora mobilize family turnout and provide independent technical scrutiny on Election Day.",
        ],
        bullets: [
          "Adopt Your Home Polling Unit: Use VoteTrace (/elections) to locate your hometown Ward and Polling Unit and track live EC8A submissions.",
          "Sponsor Fact-Checking Over Rumours: Share verified official guides instead of unverified WhatsApp chain messages.",
          "Audit Cryptographic Bundles: Download public JSON evidence packages and run /integrity from anywhere in the world.",
          "Support Open Civic Infrastructure: Partner or explore VoteTrace's open-source methodology at /partners.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I vote online or at the Nigerian High Commission in London or Washington DC?",
        answer:
          "No. Currently, Nigerian electoral law requires voters to be physically accredited via BVAS and vote in person at their registered polling unit inside Nigeria.",
      },
      {
        question: "What should an NYSC corps member or university student do if they relocated?",
        answer:
          "Apply to transfer your voter registration to a polling unit near your current residence during INEC's Continuous Voter Registration (CVR) window.",
      },
      {
        question: "How can Nigerians in the diaspora use VoteTrace?",
        answer:
          "Diaspora citizens can monitor polling units in real time on /elections and /dashboard, verify cryptographic proof bundles at /integrity, and share multi-language voter education guides.",
      },
    ],
    relatedLinks: [
      { label: "Find Your Polling Unit (176,846 Units)", href: "/polling-units" },
      { label: "Read in Hausa, Yoruba, Igbo & Pidgin", href: "/guides/nigeria-2027-election-guide-hausa-yoruba-igbo-pidgin" },
      { label: "2027 Official Timetable & Dates", href: "/guides/inec-2027-election-dates-schedule" },
    ],
  },
  {
    slug: "nigeria-national-assembly-109-senate-360-house-constituencies-explained",
    title: "Nigeria National Assembly & State Houses Explained: 109 Senate, 360 House of Reps, and 993 State Seats",
    shortTitle: "Senate, House & State Assembly Seats",
    description:
      "Complete guide to the five ballot races on Nigeria's 2027 Election Days: how the 109 Senatorial Districts, 360 Federal Constituencies, and 993 State Assembly seats work across all 36 states and FCT.",
    category: "Constituencies & Ballots",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readMinutes: 7,
    keywords: [
      "109 senatorial districts nigeria",
      "360 house of representatives nigeria",
      "state house of assembly constituencies nigeria",
      "how many ballots on election day nigeria",
      "presidential vs national assembly ballot nigeria",
      "senate districts per state nigeria",
    ],
    keyTakeaways: [
      "On Saturday, January 16, 2027, Nigerian voters receive up to three ballots (or two in most FCT areas for Presidential/Senate/House): Presidential, Senatorial, and House of Representatives.",
      "On Saturday, February 6, 2027, voters receive Governorship and State House of Assembly ballots in states conducting governorship elections (note off-cycle governorship states).",
      "The Senate consists of 109 Senators (3 per state across 36 states = 108, plus 1 for FCT); the House of Representatives has 360 members allocated by population; and 36 states elect 993 State Assembly lawmakers.",
      "Search all 15,128 2027 candidates across every tier on VoteTrace /candidates and inspect every LGA under /elections.",
    ],
    sections: [
      {
        id: "five-federal-and-state-races",
        heading: "1. Two Election Saturdays, Five Distinct Ballots",
        paragraphs: [
          "Confusion at polling units often happens when voters expect to vote for Governor on the same day as President. Under the INEC 2027 timetable, Nigeria splits national and sub-national races across two Saturdays three weeks apart.",
        ],
        bullets: [
          "Day 1 (Saturday, January 16, 2027): Presidential + 109 Senate seats + 360 House of Representatives seats.",
          "Day 2 (Saturday, February 6, 2027): Governorship (in eligible states) + 993 State House of Assembly seats.",
          "Off-Cycle Governorship States: Eight states (Anambra, Bayelsa, Edo, Ekiti, Imo, Kogi, Ondo, Osun) hold governorship elections on separate calendar cycles, though their voters still elect President, National Assembly, and State Assembly members on the general election dates.",
        ],
      },
      {
        id: "senate-vs-house-vs-state-assembly",
        heading: "2. How Constituencies Map to Your Polling Unit",
        paragraphs: [
          "Every one of Nigeria's 176,846 polling units belongs simultaneously to a Ward, an LGA, a State Constituency, a Federal Constituency, and a Senatorial District.",
          "While Senate districts give every state equal representation (3 Senators per state regardless of population, plus 1 Senator for the FCT), House of Representatives seats reflect population distribution across 360 federal constituencies.",
        ],
        bullets: [
          "Senate (109 Seats): Candidate wins by simple plurality of valid votes cast inside the Senatorial District (no 25% spread rule).",
          "House of Representatives (360 Seats): Simple plurality of valid votes cast within the Federal Constituency.",
          "Governorship: Highest valid votes PLUS at least 25% of valid votes in at least two-thirds of the LGAs in the state (Section 179 of the Constitution).",
          "State Assembly (993 Seats): Simple plurality inside each State Assembly constituency.",
        ],
      },
      {
        id: "avoiding-ballot-box-mixups",
        heading: "3. Avoiding Rejected Ballots and Checking Every Candidate on VoteTrace",
        paragraphs: [
          "During Day 1 elections, dropping a Senatorial ballot into the Presidential box or folding ink sideways across two party logos can result in a rejected ballot. Take 10 seconds to match the color-coded ballot paper with the labeled ballot box.",
        ],
        bullets: [
          "Fold ballots vertically down the center after thumbprinting so wet ink never smudges onto a neighboring party box.",
          "Inspect candidate rosters per state, constituency, and party on VoteTrace (/candidates) and /parties/apc, /parties/pdp, /parties/lp, /parties/nnpp, and all 22 INEC-registered parties.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does a Senatorial or House of Representatives winner need 25% in two-thirds of LGAs?",
        answer:
          "No. Only Presidential (25% in two-thirds of states + FCT rule) and Governorship (25% in two-thirds of LGAs in the state) require geographic spread thresholds. Legislative seats are decided by simple majority (plurality).",
      },
      {
        question: "Why do some states not vote for Governor on February 6, 2027?",
        answer:
          "Eight states hold off-cycle governorship elections due to past judicial annulments and tenure calculations, though they still participate in State House of Assembly, National Assembly, and Presidential elections.",
      },
      {
        question: "Can I look up all 22 INEC-registered political parties and their 2027 candidates on VoteTrace?",
        answer:
          "Yes. Visit /candidates to filter by race, state, or party, or visit any dedicated /parties/[acronym] directory page.",
      },
    ],
    relatedLinks: [
      { label: "Search All 2027 Candidates", href: "/candidates" },
      { label: "Browse All 37 States & 774 LGAs", href: "/elections" },
      { label: "Check Party Profiles (22 Parties)", href: "/parties/apc" },
    ],
  },
  {
    slug: "how-ec8a-flows-to-ec8e-nigerian-collation-audit-explained",
    title: "From Form EC8A to Form EC8E: How Nigerian Election Collation Works and Where Audits Catch Errors",
    shortTitle: "EC8A to EC8E Collation Audit",
    description:
      "Step-by-step trace of Nigeria's 5-tier collation chain (EC8A, EC8B, EC8C, EC8D, EC8E), why the polling unit sheet is the source of truth, and how mathematical reconciliation spots errors.",
    category: "Audit & Technology",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readMinutes: 7,
    keywords: [
      "ec8a ec8b ec8c ec8d ec8e nigeria",
      "how election collation works in nigeria",
      "inec collation process explained",
      "parallel vote tabulation pvt nigeria",
      "audit nigeria election results",
      "ward collation form ec8b",
    ],
    keyTakeaways: [
      "Form EC8A is the original polling unit record created where votes are physically counted; Forms EC8B (Ward), EC8C (LGA), EC8D (State), and EC8E (Final Declaration) are purely additive summaries.",
      "Under the Electoral Act, collation officers cannot arbitrarily invent figures: any discrepancy at Ward or LGA collation must be reconciled against original polling unit EC8A forms and BVAS accreditation data.",
      "Independent citizen monitoring compares aggregated Form EC8A uploads directly against higher-level Ward and LGA collation totals to expose transcription errors immediately.",
      "VoteTrace preserves every duplicate or conflicting EC8A upload transparently so audits never erase minority evidence.",
    ],
    sections: [
      {
        id: "five-form-ec8-ladder",
        heading: "1. The Five-Step Form EC8 Collation Ladder",
        paragraphs: [
          "Nigeria's paper-backed verification architecture is designed so that every number announced at national or state level traces cleanly back to a specific polling unit among the 176,846 units nationwide.",
        ],
        bullets: [
          "Form EC8A (Polling Unit): Filled, signed, announced aloud, and photographed at the polling unit immediately after counting.",
          "Form EC8B (Ward / Registration Area Collation): Sums all EC8A sheets across the polling units inside one of Nigeria's 8,809 Wards.",
          "Form EC8C (LGA Collation): Sums all Ward EC8B sheets across one of Nigeria's 774 Local Government Areas.",
          "Form EC8D (State Collation): Sums LGA EC8C results for State Governorship or State contribution to Presidential polls.",
          "Form EC8E (Final Return / Declaration): Summarizes total valid votes and states whether constitutional thresholds were met.",
        ],
      },
      {
        id: "why-errors-happen-between-tiers",
        heading: "2. Where Transposition and Alteration Risks Emerge",
        paragraphs: [
          "In manual paper collation overnight, errors occur either accidentally (fatigued staff swapping columns or misreading handwriting between EC8A and EC8B) or deliberately during transit from Ward to LGA collation centres.",
          "Because physical custody can be interrupted in transit, capturing a clear photograph of Form EC8A at the polling unit BEFORE officials depart for the Ward centre locks down baseline evidence.",
        ],
        bullets: [
          "Column Swap Checks: Ensure the party order on EC8A matches the Ward EC8B sheet exactly.",
          "Cancelled Unit Checks: Confirm whether a cancelled unit is properly excluded from both numerator and denominator, and recorded on Form EC40G.",
          "Arithmetic Reconciliation: Sum(EC8A in Ward) must strictly equal Ward Total on EC8B.",
        ],
      },
      {
        id: "parallel-verification-architecture",
        heading: "3. How VoteTrace Supports Open Independent Audits",
        paragraphs: [
          "Traditional observation missions deploy thousands of accredited observers on a statistical sample (Parallel Vote Tabulation). VoteTrace complements formal observation by giving ordinary voters at all 176,846 polling units cryptographic tools to capture and verify Form EC8A records openly.",
        ],
        bullets: [
          "Immutable Hashing: Browser computes SHA-256 over image bytes + metadata.",
          "RFC 6962 Merkle Tree: Public append-only log proves no submitted record was silently deleted or edited.",
          "Independent Public API & Verification: Any civic group, journalist, or citizen can audit state/LGA coverage via /elections, /dashboard, and /integrity.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the most important election result form in Nigeria?",
        answer:
          "Form EC8A is the foundational polling unit result sheet where physical ballots are counted publicly. Forms EC8B through EC8E are collation summaries built directly from EC8A.",
      },
      {
        question: "What happens if Ward EC8B figures do not match the sum of polling unit EC8A sheets?",
        answer:
          "Under Electoral Act collation review rules, accredited agents and observers can demand verification against the original Form EC8A copies, BVAS accreditation logs, and INEC IReV uploads.",
      },
      {
        question: "Can anyone audit VoteTrace polling unit logs?",
        answer:
          "Yes. VoteTrace publishes verifiable submission records, discrepancy flags, and offline verification bundles accessible via /dashboard and /integrity.",
      },
    ],
    relatedLinks: [
      { label: "Explore 37 States & 774 LGAs", href: "/elections" },
      { label: "Verify Evidence Bundles Offline", href: "/integrity" },
      { label: "Read Methodology & Trust Charter", href: "/methodology" },
    ],
  },
  {
    slug: "inec-pvc-collection-deadline-dec-31-2026-downloadable-pvc",
    title: "INEC PVC Collection Extended to Jan 7, 2027",
    shortTitle: "PVC Extended to Jan 7 & Downloadable PVC",
    description:
      "INEC extended physical PVC collection from Dec 31 to January 7, 2027 at LGA offices, with Downloadable PVCs open until Jan 15 on cvr.inecnigeria.org.",
    category: "Polling Unit Operations",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-31",
    readMinutes: 6,
    keywords: [
      "INEC PVC collection extended January 7 2027",
      "INEC PVC collection deadline December 31 2026",
      "how to collect PVC Nigeria 2027",
      "INEC downloadable PVC January 15 2027 cvr.inecnigeria.org",
      "can I vote without PVC Nigeria 2027",
      "INEC LGA office PVC collection",
      "check voter status VIN Nigeria 2027",
      "katin zabe PVC 2027 Najeriya",
    ],
    keyTakeaways: [
      "BREAKING UPDATE (Dec 31, 2026): INEC extended nationwide physical PVC collection from December 31, 2026 to Thursday, January 7, 2027 at all 774 LGA offices and FCT Area Council offices (excluding public holidays).",
      "Downloadable PVCs on cvr.inecnigeria.org remain available until January 15, 2027 for voters who applied for transfers or lost/damaged card replacements (brand-new registrants must collect physical cards by January 7).",
      "Proxy collection is strictly prohibited: you must collect your own PVC in person with your temporary voter slip or valid identification.",
      "Once your PVC is in hand, locate and adopt your exact polling unit on VoteTrace Nigeria so at least 5 citizens protect Form EC8A at your unit on January 16.",
    ],
    sections: [
      {
        id: "pvc-collection-timeline",
        heading: "1. Official INEC PVC Collection Extension: New January 7, 2027 Deadline",
        paragraphs: [
          "Ahead of Nigeria's January 16, 2027 General Elections, INEC officially extended physical Permanent Voter Card (PVC) collection from December 31, 2026 to Thursday, January 7, 2027 across all 774 Local Government Area (LGA) offices and FCT Area Council offices (excluding public holidays).",
          "Cards available for pickup include newly registered voters, voters who completed transfers, applicants for lost or damaged card replacements, and uncollected cards from earlier registration exercises. Visit your INEC LGA office in person with your registration slip or VIN.",
        ],
        bullets: [
          "Extended Physical PVC Collection Deadline: Thursday, January 7, 2027 (LGA & FCT Area Council offices).",
          "Downloadable PVC Portal Deadline (Transfers & Replacements): Friday, January 15, 2027 on cvr.inecnigeria.org.",
          "Presidential & National Assembly Election: Saturday, January 16, 2027.",
          "Governorship & State Houses of Assembly Election: Saturday, February 6, 2027.",
          "Proxy collection is strictly forbidden: no family member or agent can collect your PVC on your behalf.",
        ],
      },
      {
        id: "downloadable-pvc-option",
        heading: "2. Who Qualifies for INEC's Downloadable PVC Until January 15, 2027?",
        paragraphs: [
          "Eligible voters who transferred their registration or applied for replacement of a lost or damaged PVC and have not yet received a physical copy can print a Downloadable PVC from INEC's official portal (cvr.inecnigeria.org) through January 15, 2027, the eve of the Presidential election.",
          "Note that INEC clarified this downloadable option does not apply to brand-new registrants, who must pick up their physical cards in person by January 7, 2027. Never enter personal details on unofficial third-party websites.",
        ],
      },
      {
        id: "adopt-your-polling-unit",
        heading: "3. Next Step After Collecting Your PVC: Adopt Your Polling Unit",
        paragraphs: [
          "Your PVC lists your exact Polling Unit code (for example, 24/08/05/012). You can search that exact polling unit across all 176,846 Nigerian polling units on VoteTrace Nigeria in English, Hausa, Yoruba, Igbo, or Pidgin.",
          "By adopting your polling unit before January 16, you help put at least 5 independent citizens at every unit so publicly pasted Form EC8A sheets are photographed, sealed with SHA-256 cryptography, and verified against INEC IReV.",
        ],
      },
    ],
    faqs: [
      {
        question: "Did INEC extend the December 31, 2026 PVC collection deadline?",
        answer:
          "Yes. INEC extended nationwide physical PVC collection from December 31, 2026 to Thursday, January 7, 2027 at INEC LGA offices and FCT Area Council offices (excluding public holidays).",
      },
      {
        question: "Who can use INEC's Downloadable PVC option until January 15, 2027?",
        answer:
          "Voters who applied for a voter transfer or replacement of a lost or damaged PVC can print a Downloadable PVC on cvr.inecnigeria.org until January 15, 2027. Brand-new registrants must collect their physical card by January 7, 2027.",
      },
      {
        question: "Can someone else collect my PVC for me at the INEC office?",
        answer:
          "No. INEC strictly prohibits proxy PVC collection. Every registered voter must appear in person to collect their card.",
      },
    ],
    relatedLinks: [
      { label: "Search All 176,846 Polling Units", href: "/polling-units" },
      { label: "24/7 Live INEC & IReV Watchtower", href: "/irev-monitor" },
      { label: "Jan 16 Movement, Phone & BVAS Rules", href: "/blog/nigeria-2027-election-day-movement-restriction-bvas-850-rules" },
    ],
  },
  {
    slug: "nigeria-2027-presidential-candidates-final-inec-list-18-parties",
    title: "2027 Nigeria Presidential Candidates: Complete INEC Final List Across All 18 Political Parties",
    shortTitle: "2027 Presidential Candidates (18 Parties)",
    description:
      "Non-partisan reference guide to all 18 political parties and presidential/vice-presidential tickets published on INEC's final list for the Saturday, January 16, 2027 Nigerian Presidential Election.",
    category: "Constituencies & Ballots",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    readMinutes: 6,
    keywords: [
      "Nigeria 2027 presidential candidates final INEC list",
      "18 political parties 2027 Nigeria election",
      "who is running for president Nigeria 2027",
      "APC Tinubu Shettima 2027",
      "ADC Atiku Amaechi 2027",
      "NDC Peter Obi Kwankwaso 2027",
      "PDP LP SDP AAC APM PRP 2027 presidential candidates",
      "INEC final list of candidates January 16 2027",
    ],
    keyTakeaways: [
      "INEC published the final list of presidential and vice-presidential candidates across 18 political parties for Saturday, January 16, 2027.",
      "Under Nigerian electoral law, voters thumbprint beside their chosen political party logo on the ballot paper rather than writing a candidate's name.",
      "VoteTrace Nigeria is strictly non-partisan: we endorse no party or candidate and provide equal, open polling-unit Form EC8A verification for every party on the ballot.",
    ],
    sections: [
      {
        id: "final-presidential-tickets",
        heading: "1. Presidential & Vice-Presidential Tickets on INEC's 2027 Final List",
        paragraphs: [
          "Ahead of the January 16, 2027 Presidential and National Assembly elections, INEC released the final register of presidential candidates and running mates nominated by registered political parties. Voters should verify their preferred party's official logo before entering the voting cubicle.",
        ],
        bullets: [
          "APC (All Progressives Congress): Bola Ahmed Tinubu / Kashim Shettima",
          "ADC (African Democratic Congress): Atiku Abubakar / Chibuike Rotimi Amaechi",
          "NDC (Nigerian Democratic Congress): Peter Obi / Mohammed Rabiu Kwankwaso",
          "PDP (Peoples Democratic Party): Sandy Ojang Onor / Babangida Umaru",
          "LP (Labour Party): Sunday Chibuzo Okereke / Hajja Bintu Konto",
          "SDP (Social Democratic Party): Adewole Ebenezer Adebayo / Usman Muhammed Bugaje",
          "AAC (African Action Congress): Omoyele Sowore / Haruna Garba Magashi",
          "APM (Allied Peoples Movement): Oluseyi Abiodun Makinde / Lawal Daura Musa",
          "PRP (Peoples Redemption Party): Donald Duke / Sule Mohammed",
          "Additional Parties on Ballot: ADP (Abbas-Bin Aliyu / Chinazam Ike), APP (Kabirur Yusuf / Peace Egobia Ofordile), ARU (Rufai Adekunle Omo-Aje / Hussaini Shethu), BP (Sunday Adenuga / Usman Turaki Mustapha), DLA (Moses Olusoji Adebisi / Nafisat Usaku Abubakar), NDP (Ada Elizabeth Fredrick Okwori / Uchenna Anthony Chukwuemeka), NRM (Nkem Esther Okereke / Nasir Muhammed Sulaiman), YPP (Peter Ada Agada / Patience Ndidi Key), ZLP (Daniel Daberechukwu Nwanyawu / Khalid Hassan), plus AA status noted under court order.",
        ],
      },
      {
        id: "how-ballot-paper-works",
        heading: "2. Important Ballot Paper Reminder for January 16, 2027",
        paragraphs: [
          "Nigerian presidential ballot papers display political party acronyms and logos (not candidate photographs or names). Because several party acronyms look similar at a glance (such as ADC, ADP, APC, APM, APP, NDC, NDP, and PDP), inspect the party symbol carefully before placing a single clean thumbprint inside your chosen box.",
          "For full party profiles and candidate directory filters across federal and state races, visit the interactive Candidates and Political Parties pages on VoteTrace Nigeria.",
        ],
      },
    ],
    faqs: [
      {
        question: "How many political parties are contesting the 2027 Nigerian Presidential Election?",
        answer:
          "INEC's final presidential candidate list features 18 political parties with cleared presidential and vice-presidential tickets for the January 16, 2027 ballot (with AA remarks noted under court orders).",
      },
      {
        question: "Are candidate names or photos printed on Nigerian presidential ballot papers?",
        answer:
          "No. Nigerian ballot papers display political party logos and acronyms. Voters should confirm their chosen party's exact acronym and logo before voting.",
      },
      {
        question: "Does VoteTrace Nigeria endorse any candidate or declare election winners?",
        answer:
          "No. VoteTrace Nigeria is strictly non-partisan and independent of INEC and all political parties. Only INEC has legal authority to declare election winners.",
      },
    ],
    relatedLinks: [
      { label: "Explore 2027 Candidates Directory", href: "/candidates" },
      { label: "View All Registered Political Parties", href: "/parties" },
      { label: "Read the 25% in 24 States Constitutional Rule", href: "/blog/how-to-win-presidential-election-nigeria-25-percent-rule-2027" },
    ],
  },
  {
    slug: "nigeria-2027-election-day-voting-hours-queue-rule-step-by-step",
    title: "2027 Nigeria Election Voting Time, BVAS Accreditation & Step-by-Step Rules (8:30 AM to 2:30 PM)",
    shortTitle: "2027 Voting Hours & BVAS Rules",
    description:
      "Everything Nigerian voters need to know for Saturday, January 16 and February 6, 2027: official 8:30 AM to 2:30 PM voting hours, the 2:30 PM queue rule, BVAS fingerprint and facial accreditation, and lawful Form EC8A observation.",
    category: "Polling Unit Operations",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    readMinutes: 6,
    keywords: [
      "Nigeria 2027 election voting time 8:30 AM 2:30 PM",
      "INEC 2:30 PM queue rule Nigeria",
      "how to vote Nigeria 2027 step by step",
      "BVAS fingerprint and facial recognition rules",
      "can I take photo of Form EC8A at polling unit",
      "Nigeria election day rules dos and donts 2027",
    ],
    keyTakeaways: [
      "Polling units open at 8:30 AM and close at 2:30 PM on Saturday, January 16, 2027 and Saturday, February 6, 2027.",
      "Under INEC's 2:30 PM queue rule, every accredited voter already standing in the queue by 2:30 PM is legally entitled to vote even if clearing the queue continues past 2:30 PM.",
      "Accreditation and voting happen simultaneously using the BVAS (fingerprint scan first, with automatic facial recognition fallback).",
      "Phones are banned inside the private voting cubicle, but after votes are counted publicly and Form EC8A is pasted on the wall, citizens may lawfully document the public pasted sheet.",
    ],
    sections: [
      {
        id: "official-voting-hours",
        heading: "1. Official Voting Hours & The 2:30 PM Queue Rule",
        paragraphs: [
          "Across all 176,846 polling units nationwide, accreditation and voting run simultaneously from 8:30 AM to 2:30 PM. Arriving early (between 8:00 AM and 10:00 AM) helps avoid midday queues and gives you time to confirm your name on the posted voter register.",
          "If you join the queue before 2:30 PM, an INEC security officer or poll clerk stands behind the last voter in line at 2:30 PM. Everyone ahead of that point retains the legal right to be accredited and vote.",
        ],
      },
      {
        id: "bvas-accreditation-and-ballot-steps",
        heading: "2. Step-by-Step Guide From Queue to Ballot Box",
        paragraphs: [
          "Understanding the exact polling-unit flow prevents spoiled ballots and unnecessary delays.",
        ],
        bullets: [
          "Step 1 (BVAS Verification): Present your PVC to APO II for barcode/QR scan and biometric check (fingerprint first, facial recognition fallback if fingerprints fail).",
          "Step 2 (Register Check & Ballot): APO I checks your name on the printed voter register, applies indelible ink, and hands you stamped, signed ballot papers.",
          "Step 3 (Private Cubicle): Enter the voting booth alone (no phones or cameras inside the cubicle), thumbprint cleanly inside one party's box without smudging across lines, and fold vertically inward.",
          "Step 4 (Drop & Observe): Drop your folded ballot into the transparent ballot box. You may remain peacefully at a safe distance to observe open ballot counting and public announcement of Form EC8A.",
        ],
      },
      {
        id: "documenting-pasted-ec8a",
        heading: "3. Lawfully Documenting the Pasted Form EC8A Sheet",
        paragraphs: [
          "After counting finishes, the Presiding Officer announces the scores aloud, completes and signs Form EC8A with party agents, uploads it to INEC IReV via BVAS, and pastes a public copy on the polling-unit wall.",
          "Citizens who adopted their polling unit on VoteTrace Nigeria can photograph that publicly pasted Form EC8A sheet. VoteTrace automatically strips smartphone GPS/EXIF metadata on your device, seals the image with SHA-256 cryptography, and queues it safely offline if mobile networks are congested.",
        ],
      },
    ],
    faqs: [
      {
        question: "What time do polling units open and close in Nigeria's 2027 elections?",
        answer:
          "Polling units open at 8:30 AM and close at 2:30 PM. Anyone already in the queue by 2:30 PM is legally allowed to vote.",
      },
      {
        question: "What happens if the BVAS cannot read my fingerprint?",
        answer:
          "The BVAS automatically falls back to facial recognition. If both fingerprint and facial authentication fail, INEC guidelines do not permit manual accreditation.",
      },
      {
        question: "Is it legal to take a photo of the pasted Form EC8A result sheet?",
        answer:
          "Yes, photographing the publicly pasted Form EC8A sheet after counting is finished is lawful. However, taking phones or cameras inside the private voting cubicle while marking your ballot is strictly prohibited.",
      },
    ],
    relatedLinks: [
      { label: "Adopt Your Polling Unit Before Jan 16", href: "/polling-units" },
      { label: "Check PVC Collection Deadline (Dec 31)", href: "/blog/inec-pvc-collection-deadline-dec-31-2026-downloadable-pvc" },
      { label: "What to Do If BVAS Fails on Election Day", href: "/blog/election-day-voter-rights-nigeria-what-to-do-if-bvas-fails" },
    ],
  },
  {
    slug: "inec-voters-card-validation-pvc-verification-vin-2027",
    title: "INEC Voter Card Validation & PVC Verification",
    shortTitle: "Voter Card Validation & VIN Check",
    description:
      "How to run INEC voter card validation, verify your PVC status using your VIN or name, decode your delimitation code, and confirm your 2027 polling unit.",
    category: "Polling Unit Operations",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    readMinutes: 5,
    keywords: [
      "voters card validation",
      "voters card verification nigeria",
      "pvc verification",
      "pvc status",
      "voters card verification using vin",
      "how to check if my pvc is ready for collection",
      "delimitation in voters card",
      "vin number on voters card",
    ],
    keyTakeaways: [
      "You can verify your Nigerian voter registration and PVC status online in under 60 seconds on INEC's official portal (cvr.inecnigeria.org) using your State, Surname, First Name, Date of Birth, or 19-character VIN.",
      "Your Voter Identification Number (VIN) is the 19-character alphanumeric code printed at the top of your PVC or temporary voter slip.",
      "The Delimitation code (format SS/LL/WW/PPP) on your PVC identifies your exact State, Local Government Area, Ward, and Polling Unit.",
      "After validating your voter card, look up and adopt your exact polling unit on VoteTrace Nigeria ahead of January 16, 2027.",
    ],
    sections: [
      {
        id: "how-to-verify-pvc-online",
        heading: "1. Step-by-Step INEC Voter Card Validation & PVC Verification",
        paragraphs: [
          "Before heading to the polls on Saturday, January 16, 2027, every Nigerian voter should confirm that their record is active on the official INEC register and verify where their polling unit is located.",
        ],
        bullets: [
          "Visit INEC's official Continuous Voter Registration portal at cvr.inecnigeria.org or voters.inecnigeria.org.",
          "Choose verification by Name and Date of Birth, or enter the last digits of your 19-character Voter Identification Number (VIN).",
          "Confirm your registered State, Local Government Area (LGA), Registration Area (Ward), and exact Polling Unit name and code.",
          "If your PVC is awaiting pickup, visit your INEC LGA office in person before the extended January 7, 2027 collection deadline.",
        ],
      },
      {
        id: "what-delimitation-means",
        heading: "2. What Does Delimitation Mean on a Nigerian Voter Card?",
        paragraphs: [
          "Many voters ask what the Delimitation number printed on their PVC (such as 24/08/05/012) means. It is INEC's unique 4-part geographic address for your polling unit:",
        ],
        bullets: [
          "First 2 digits (SS): Your State code (01 to 37 across 36 states and FCT).",
          "Second 2 digits (LL): Your Local Government Area (LGA) code.",
          "Third 2 digits (WW): Your Registration Area (Ward) code.",
          "Last 3 digits (PPP): Your exact Polling Unit number inside that ward.",
        ],
      },
      {
        id: "confirm-and-adopt-unit",
        heading: "3. Adopt Your Verified Polling Unit on VoteTrace Nigeria",
        paragraphs: [
          "Once your voter card is validated, type your polling unit name or delimitation code into votetrace.ng/polling-units. Adopting your unit takes 30 seconds, works on any 2G/3G phone in English, Hausa, Yoruba, Igbo, or Pidgin, and helps protect your community's pasted Form EC8A record on Election Day.",
        ],
      },
    ],
    faqs: [
      {
        question: "How do I check my PVC status using my VIN number?",
        answer:
          "Open INEC's official voter verification portal (cvr.inecnigeria.org), select VIN verification, enter your State, Surname, and VIN digits, and submit to view your active polling unit and card status.",
      },
      {
        question: "What is the VIN number on a Nigerian voter card?",
        answer:
          "The VIN (Voter Identification Number) is the 19-character code printed near the top of your Permanent Voter Card (PVC) or temporary registration slip.",
      },
      {
        question: "What does Delimitation mean on my PVC?",
        answer:
          "Delimitation is the 4-part code (State / LGA / Ward / Polling Unit) that identifies your exact voting station among Nigeria's 176,846 polling units.",
      },
    ],
    relatedLinks: [
      { label: "Search All 176,846 Polling Stations", href: "/polling-units" },
      { label: "PVC Collection Extended to Jan 7, 2027", href: "/blog/inec-pvc-collection-deadline-dec-31-2026-downloadable-pvc" },
      { label: "Jan 16 & Feb 6, 2027 Election Timetable", href: "/guides/nigeria-2027-election-dates-timetable-voting-hours" },
    ],
  },
  {
    slug: "nigeria-2027-election-day-movement-restriction-bvas-850-rules",
    title: "Jan 16, 2027 Election: Movement, Phone & BVAS",
    shortTitle: "Jan 16 Movement, Phone & BVAS Rules",
    description:
      "Verified INEC rules for January 16, 2027: Election-Day movement restrictions, phone ban in voting cubicles, 850-voter BVAS cap, and IReV monitoring.",
    category: "Polling Unit Operations",
    author: "VoteTrace Civic Research Desk",
    publishedAt: "2026-12-31",
    updatedAt: "2026-12-31",
    readMinutes: 5,
    keywords: [
      "Nigeria January 16 2027 election movement restriction",
      "are phones allowed at polling unit Nigeria 2027",
      "INEC 850 voters per BVAS device 2027",
      "Nigeria 2027 election day rules dos and donts",
      "INEC November 28 2026 mock accreditation results",
      "INEC IReV live status monitor 2027",
    ],
    keyTakeaways: [
      "Nationwide vehicular movement restrictions apply on Saturday, January 16, 2027 and Saturday, February 6, 2027, with exemptions for essential workers, accredited observers, and journalists.",
      "Mobile phones and cameras are strictly banned inside the private voting cubicle, but citizens may lawfully photograph the publicly pasted Form EC8A sheet after counting concludes.",
      "Following the November 28, 2026 mock accreditation across 17,676 polling units, INEC reduced the maximum voter load per BVAS device from 1,250 to 850 registered voters to speed up queues.",
      "Track live 24/7 INEC and IReV portal uptime, server changes, and result-sheet SHA-256 verification on VoteTrace Watchtower (votetrace.ng/irev-monitor).",
    ],
    sections: [
      {
        id: "movement-restrictions",
        heading: "1. Election-Day Movement Restrictions & Official Exemptions",
        paragraphs: [
          "On Saturday, January 16, 2027 (Presidential and National Assembly elections) and Saturday, February 6, 2027 (Governorship and State Houses of Assembly elections), Nigerian security agencies enforce nationwide restrictions on vehicular movement from early morning until voting concludes.",
          "Plan to walk to your assigned polling unit early (between 8:00 AM and 10:00 AM). Exemptions apply strictly to essential service personnel, accredited domestic and international election observers, journalists carrying official accreditation tags, and INEC staff on election duty.",
        ],
      },
      {
        id: "phone-and-camera-rules",
        heading: "2. Phone & Camera Rules: Voting Cubicle vs. Pasted Form EC8A",
        paragraphs: [
          "Under INEC Election-Day guidelines and the Electoral Act, taking a mobile phone, camera, or recording device inside the private voting cubicle to photograph your marked ballot paper is strictly prohibited and constitutes an electoral offence.",
          "You may bring your phone to the polling unit premises, keep it pocketed while voting, and remain peacefully at a safe public distance to observe open ballot counting. Once counting ends and the Presiding Officer signs and pastes Form EC8A on the wall, photographing that public sheet is lawful.",
        ],
      },
      {
        id: "bvas-850-cap-and-irev",
        heading: "3. New 850-Voter BVAS Cap & 24/7 Public IReV Monitoring",
        paragraphs: [
          "Following INEC's nationwide mock accreditation and result-transmission test on November 28, 2026 across 17,676 polling units, INEC lowered the maximum voter threshold per BVAS device from 1,250 to 850 registered voters to reduce accreditation bottlenecks on Election Day.",
          "Because physical Form EC8A sheets remain the primary legal record from polling unit through Ward (EC8B) and LGA (EC8C) collation, VoteTrace Nigeria pairs 24/7 passive IReV and server monitoring (/irev-monitor) with citizen-corroborated Form EC8A uploads across all 176,846 polling units.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I drive my car on Election Day, January 16, 2027?",
        answer:
          "No, unless you are an accredited election observer, journalist, INEC official, or essential worker with valid clearance. Nationwide vehicular movement restrictions apply during voting hours.",
      },
      {
        question: "Can I carry my phone to my polling unit on January 16, 2027?",
        answer:
          "You may carry your phone to the polling unit premises, but phones and cameras are strictly prohibited inside the private voting cubicle while marking your ballot. After counting ends, you may lawfully photograph the publicly pasted Form EC8A sheet.",
      },
      {
        question: "What changed with BVAS devices for the 2027 elections?",
        answer:
          "After the November 28, 2026 mock exercise, INEC reduced the maximum load per BVAS machine from 1,250 to 850 registered voters to speed up fingerprint and facial accreditation.",
      },
    ],
    relatedLinks: [
      { label: "Live 24/7 INEC & IReV Watchtower", href: "/irev-monitor" },
      { label: "PVC Extended to Jan 7, 2027 Guide", href: "/blog/inec-pvc-collection-deadline-dec-31-2026-downloadable-pvc" },
      { label: "Adopt Your Polling Unit Free (30s)", href: "/onboarding" },
    ],
  },
];

export function getSortedBlogPosts(): BlogPost[] {
  return BLOG_POSTS.map((post, index) => ({ post, index }))
    .sort((a, b) => {
      const aDate = a.post.updatedAt || a.post.publishedAt;
      const bDate = b.post.updatedAt || b.post.publishedAt;
      const byUpdated = bDate.localeCompare(aDate);
      if (byUpdated !== 0) return byUpdated;
      const byPublished = b.post.publishedAt.localeCompare(a.post.publishedAt);
      if (byPublished !== 0) return byPublished;
      return b.index - a.index;
    })
    .map(({ post }) => post);
}

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
