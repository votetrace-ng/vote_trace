export interface CivicGuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface CivicGuideFaq {
  question: string;
  answer: string;
}

export interface CivicGuide {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: string;
  publishedAt: string;
  updatedAt: string;
  readMinutes: number;
  keywords: string[];
  sections: CivicGuideSection[];
  faqs: CivicGuideFaq[];
  relatedLinks: Array<{ label: string; href: string }>;
}

export const CIVIC_GUIDES: CivicGuide[] = [
  {
    slug: "how-to-check-your-polling-unit-nigeria-2027",
    title: "How to Check Your Polling Unit in Nigeria for the 2027 General Elections",
    shortTitle: "How to Check Your Polling Unit (2027)",
    description:
      "Step-by-step guide to finding your INEC polling unit code (SS-LL-WW-PPP), verifying ward delimitation across 176,846 polling units, and adopting your polling unit before Election Day.",
    category: "VOTER PREPARATION",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readMinutes: 4,
    keywords: [
      "how to check my polling unit Nigeria 2027",
      "INEC polling unit code lookup SS-LL-WW-PPP",
      "find my polling unit Nigeria",
      "check rumfar zabe INEC",
      "ibudo idibo Nigeria 2027",
    ],
    sections: [
      {
        heading: "Understanding Your INEC Polling-Unit Delimitation Code (SS-LL-WW-PPP)",
        paragraphs: [
          "Every official polling unit across Nigeria's 36 States and the Federal Capital Territory (FCT Abuja) is identified by an official 4-part INEC code formatted as State (SS), Local Government Area (LL), Registration Area or Ward (WW), and Polling Unit number (PPP).",
          "Following INEC's nationwide expansion from voting points to full polling units, Nigeria now maintains 176,846 active polling units across 8,809 wards and 774 Local Government Areas.",
        ],
        bullets: [
          "SS (2 digits): State code from 01 (Abia) through 37 (FCT Abuja).",
          "LL (2 digits): Local Government Area within that State.",
          "WW (2 digits): Registration Area (Ward) inside the LGA.",
          "PPP (3 digits): Specific polling station (primary school, civic hall, or public square).",
        ],
      },
      {
        heading: "3 Ways to Look Up Your Polling Unit on VoteTrace Nigeria",
        paragraphs: [
          "You do not need an account to browse VoteTrace's complete 176,846 polling-unit register. Public search works cleanly on low-bandwidth 2G and 3G mobile connections.",
        ],
        bullets: [
          "Search by Exact Code: Type your code such as 24-08-05-012 directly on /polling-units or the homepage lookup bar.",
          "Search by Landmark or Community Name: Enter your school, market, street, or village name (for example Falomo, Wuse, or Jakara).",
          "Browse State and LGA Directories: Open /elections to drill down from State to LGA to Ward and click directly into any polling unit ledger.",
        ],
      },
      {
        heading: "Why Adopting Your Polling Unit Before Election Day Matters",
        paragraphs: [
          "When citizens save or adopt their polling unit in their VoteTrace profile ahead of Election Day, coverage gaps become visible across all 774 LGAs, ensuring remote rural units have independent citizen witnesses present when the Presiding Officer announces counts publicly.",
        ],
      },
    ],
    faqs: [
      {
        question: "How many official INEC polling units are in Nigeria for 2027?",
        answer:
          "There are 176,846 official INEC polling units across 8,809 Registration Areas/Wards, 774 Local Government Areas, and 36 States plus FCT Abuja.",
      },
      {
        question: "Can I look up my polling unit in Hausa, Yorùbá, Igbo, or Pidgin?",
        answer:
          "Yes. Switch languages at any time using the header or footer selector on VoteTrace Nigeria to read instructions and polling-unit pages in English, Hausa, Yorùbá, Igbo, or Nigerian Pidgin.",
      },
      {
        question: "Do I need to create an account just to check polling units?",
        answer:
          "No. Searching polling units, wards, registered political parties, and 2027 candidacies is completely open without login.",
      },
    ],
    relatedLinks: [
      { label: "Open Polling Unit Finder (176,846 Units)", href: "/polling-units" },
      { label: "Browse All 36 States + FCT & 774 LGAs", href: "/elections" },
      { label: "Explore Interactive Nigeria Map", href: "/map" },
    ],
  },
  {
    slug: "inec-form-ec8a-explained",
    title: "INEC Form EC8A Explained: How Polling-Unit Results Are Documented",
    shortTitle: "INEC Form EC8A Explained",
    description:
      "Learn what INEC Form EC8A (plus EC8A(I) and EC8A(II)) records at Nigerian polling units, how accredited voters reconcile with total valid and rejected votes, and how to photograph it clearly.",
    category: "ELECTORAL FORMS",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readMinutes: 5,
    keywords: [
      "what is Form EC8A INEC Nigeria",
      "Form EC8A polling unit result sheet",
      "Electoral Act 2022 overvoting rule",
      "EC8A EC8B EC8C collation Nigeria",
    ],
    sections: [
      {
        heading: "What Is Form EC8A in Nigerian Elections?",
        paragraphs: [
          "Form EC8A is the primary Statement of Result completed at a polling unit immediately after ballots are sorted and counted aloud in public view. Under Nigeria's Electoral Act, every subsequent collation stage (Ward EC8B, LGA EC8C, State EC8D, and National EC8E) aggregates figures originating from Form EC8A.",
        ],
        bullets: [
          "EC8A: Used for Presidential and National Assembly contests where applicable.",
          "EC8A(I): Used for Senatorial or Governorship polling-unit statements depending on the election cycle.",
          "EC8A(II): Used for House of Representatives or State House of Assembly statements.",
        ],
      },
      {
        heading: "Key Mathematical Reconciliation Checks on Form EC8A",
        paragraphs: [
          "Every legitimate Form EC8A contains header reconciliation counts alongside party-by-party vote scores. VoteTrace Nigeria checks deterministic arithmetic rules automatically without discarding citizen evidence.",
        ],
        bullets: [
          "Total Votes Cast equals Total Valid Votes plus Rejected Ballots.",
          "Total Votes Cast must not exceed Total Accredited Voters (BVAS accreditation threshold under the Electoral Act).",
          "Sum of individual party votes equals Total Valid Votes.",
        ],
      },
      {
        heading: "Best Practices When Photographing Publicly Pasted Form EC8A",
        paragraphs: [
          "Capture only after the Presiding Officer completes counting, announces the scores publicly, and pastes or displays the signed pink/duplicate copy cleanly in daylight. Frame all four corners of the sheet so party acronyms, figures, and polling-unit code stamps are readable.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the difference between Form EC8A and Form EC8B?",
        answer:
          "Form EC8A records results at an individual polling unit. Form EC8B aggregates all polling-unit EC8A totals at the Registration Area (Ward) collation center.",
      },
      {
        question: "Does VoteTrace edit citizen numbers if arithmetic on the paper has a mistake?",
        answer:
          "No. Original citizen-reported figures are preserved separately alongside blind reviewer transcriptions and flagged deterministically rather than silently overwritten.",
      },
      {
        question: "Why does VoteTrace use perceptual hashing (DCT pHash) on uploaded Form EC8A photos?",
        answer:
          "Perceptual hashing detects when the exact same WhatsApp photo is forwarded multiple times and groups duplicates into one witness cluster, preventing fake volume inflation while preserving minority or distinct camera angles.",
      },
    ],
    relatedLinks: [
      { label: "How Citizen Evidence Is Submitted", href: "/submit" },
      { label: "Verify SHA-256 & Merkle Integrity", href: "/integrity" },
      { label: "View Discrepancy Explorer", href: "/discrepancies" },
    ],
  },
  {
    slug: "inec-irev-and-citizen-verification",
    title: "INEC IReV vs. Citizen Form EC8A Documentation: How Collation Audits Work",
    shortTitle: "INEC IReV & Collation Audits",
    description:
      "Understand how citizen-captured polling-unit photographs complement INEC IReV uploads across Ward, LGA, State, and National collation levels using deterministic discrepancy tracking.",
    category: "COLLATION & TRANSPARENCY",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readMinutes: 5,
    keywords: [
      "INEC IReV results 2027 Nigeria",
      "compare citizen tally vs INEC IReV",
      "Nigeria election discrepancy tracker",
      "parallel vote verification Nigeria",
    ],
    sections: [
      {
        heading: "Why Independent Polling-Unit Evidence Complements IReV",
        paragraphs: [
          "INEC's Result Viewing Portal (IReV) enables electronic viewing of uploaded Form EC8A images, yet delays, illegible scans, or collation alterations between Ward (EC8B), LGA (EC8C), and State (EC8D) centers can leave gaps in public trust.",
          "When multiple independent citizens at a polling unit preserve timestamped, SHA-256 hashed photographs at announcement time, observers and citizens gain an immutable baseline to compare against later official uploads.",
        ],
      },
      {
        heading: "How VoteTrace Detects Discrepancies Neutrally",
        paragraphs: [
          "VoteTrace's deterministic reconciliation engine compares corroborated citizen polling-unit evidence against ingested INEC EC8A, EC8B, EC8C, EC8D, and EC8E figures party-by-party.",
        ],
        bullets: [
          "Never Alleges Fraud Automatically: Discrepancy records (DSC-2027-...) publish exact signed party vote deltas and arithmetic checks neutrally.",
          "Completeness-Aware Roll-Ups: Ward and LGA roll-up comparisons state clearly when citizen coverage inside a ward is partial rather than complete.",
          "Appended Investigation Trail: Accredited reviewers and auditors append factual review notes cleanly with zero silent edits.",
        ],
      },
    ],
    faqs: [
      {
        question: "What happens if two citizens upload different figures for the same polling unit?",
        answer:
          "VoteTrace places differing counts into separate witness clusters marked Conflicting Submissions without deleting either report, allowing blind human reviewers and the public to inspect every primary photo side-by-side.",
      },
      {
        question: "Does VoteTrace call or project winners from corroborated polling units?",
        answer:
          "Never. VoteTrace Nigeria strictly reports evidence coverage and verified deltas without projecting winners.",
      },
      {
        question: "Can journalists and election observer missions query discrepancy data via API?",
        answer:
          "Yes. Public read endpoints and accredited Partner situation rooms on /partners provide equal-access structured data across all 22 political parties.",
      },
    ],
    relatedLinks: [
      { label: "Inspect Live Discrepancy Explorer", href: "/discrepancies" },
      { label: "Observer, CSO & Party Situation Room", href: "/partners" },
      { label: "National Coverage Dashboard", href: "/dashboard" },
    ],
  },
  {
    slug: "nigeria-2027-general-elections-guide",
    title: "2027 Nigerian General Elections Guide: Contests, 22 Political Parties & Ballots",
    shortTitle: "2027 Nigerian Elections Overview",
    description:
      "Complete reference for Nigeria's 2027 General Elections: Presidential, 109 Senatorial, 360 House of Representatives, Governorship, and State Assembly contests across 22 INEC political parties.",
    category: "2027 GENERAL ELECTIONS",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readMinutes: 4,
    keywords: [
      "Nigeria 2027 general elections guide",
      "2027 presidential governorship senate elections Nigeria",
      "22 political parties INEC 2027",
      "15128 candidates 2027 Nigeria",
    ],
    sections: [
      {
        heading: "Five Statutory Election Categories & Official 2027 Dates",
        paragraphs: [
          "Under INEC's 2027 General Elections schedule, Presidential and National Assembly polls hold on Saturday, January 16, 2027, followed by Governorship and State Houses of Assembly polls on Saturday, February 6, 2027 (with simultaneous BVAS accreditation and voting from 8:30 AM to 2:30 PM WAT).",
          "Nigeria's general election cycle spans federal and state executive and legislative seats mapped directly to INEC's constituency delimitation database.",
        ],
        bullets: [
          "Presidential Election (Single National Constituency across 36 States + FCT).",
          "Senate Elections (109 Senatorial Districts nationwide).",
          "House of Representatives Elections (360 Federal Constituencies nationwide).",
          "Governorship Elections (Statewide executive contests in participating states).",
          "State House of Assembly Elections (State constituencies across the federation).",
        ],
      },
      {
        heading: "22 Officially Registered Political Parties & Versioned Candidacies",
        paragraphs: [
          "VoteTrace Nigeria indexes all 22 INEC-registered political parties with official party logos and versioned 2027 candidacy records. Unlike static PDF spreadsheets, versioned records preserve Section 32 substitutions and court-ordered candidate updates without erasing historical audit trails.",
        ],
      },
    ],
    faqs: [
      {
        question: "How many registered political parties are tracked on VoteTrace Nigeria?",
        answer:
          "All 22 officially registered INEC political parties (with verified party emblems and equal-access portal profiles under /parties) are tracked cleanly.",
      },
      {
        question: "How does VoteTrace track court-ordered candidate changes or substitutions?",
        answer:
          "Every candidacy entry preserves version numbers, publication dates, source document references, and substitution links so citizens and observers can verify who is currently eligible on the ballot.",
      },
      {
        question: "How does VoteTrace advance UN Sustainable Development Goal 16?",
        answer:
          "VoteTrace directly advances SDG 16 (Targets 16.1, 16.5, 16.6, 16.7, and 16.10) alongside SDG 10, SDG 17, SDG 9, and SDG 5 by expanding verifiable civic transparency across all 176,846 polling units.",
      },
    ],
    relatedLinks: [
      { label: "View All 22 Political Parties", href: "/parties" },
      { label: "Search 15,128 2027 Candidacies", href: "/candidates" },
      { label: "Explore 2027 Elections by State", href: "/elections" },
    ],
  },
  {
    slug: "evidence-act-section-84-election-proof",
    title: "Evidence Act Section 84 & Cryptographic Verification of Election Evidence",
    shortTitle: "Evidence Act s.84 Digital Proof Guide",
    description:
      "How client-side SHA-256 hashing, hourly RFC 6962 Merkle roots, FreeTSA RFC 3161 timestamps, and NDPA 2023 privacy protections align digital election evidence with Nigerian legal standards.",
    category: "DIGITAL FORENSICS & PRIVACY",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readMinutes: 5,
    keywords: [
      "Evidence Act Section 84 digital election proof Nigeria",
      "SHA-256 election evidence Nigeria",
      "RFC 6962 Merkle root election verification",
      "NDPA 2023 citizen observer privacy",
    ],
    sections: [
      {
        heading: "Why Digital Election Evidence Must Prove Integrity & Chain of Custody",
        paragraphs: [
          "Under Section 84 of Nigeria's Evidence Act, electronic documents submitted in legal or tribunal proceedings require clear proof of computer-system integrity, reliable storage, and unbroken chain of custody.",
          "Ordinary screenshots circulating on social media lose metadata, lack cryptographic timestamps, and cannot prove whether numbers were edited days after polls closed.",
        ],
      },
      {
        heading: "Four Cryptographic Safeguards Built Into Every VoteTrace Bundle",
        paragraphs: [
          "Every corroborated polling-unit package and downloadable Evidence Bundle JSON on VoteTrace includes verifiable mathematical proofs that anyone can check offline in their browser on /integrity.",
        ],
        bullets: [
          "Client-Side SHA-256 Digest: Computed inside the citizen's browser before upload so post-capture alteration invalidates the receipt immediately.",
          "Hourly RFC 6962 Merkle Tree Roots: Batched append-only ledger hashes anchored to off-account Cloudflare Workers storage.",
          "FreeTSA RFC 3161 Trusted Timestamps: Independent cryptographic proof that the evidence hash existed before a specific UTC timestamp.",
          "NDPA 2023 Citizen Safety Guards: Public images strip camera EXIF headers, public exports contain zero PII, and encrypted GPS signals auto-purge after 90 days unless placed on Legal Hold.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does downloading an Evidence Bundle expose who took the polling-unit photograph?",
        answer:
          "No. Under Nigeria Data Protection Act (NDPA 2023) privacy-by-design rules, public verification bundles strip EXIF device metadata and contain zero reporter PII.",
      },
      {
        question: "Can lawyers or observers verify a VoteTrace bundle offline without trusting VoteTrace servers?",
        answer:
          "Yes. Visit /integrity to drop or paste any downloaded Evidence Bundle JSON and recompute SHA-256 and Merkle inclusion proofs deterministically right inside your browser.",
      },
      {
        question: "Does VoteTrace use AI to inspect or alter uploaded Form EC8A photos?",
        answer:
          "No. Zero generative AI touches image bytes, OCR figures, or cryptographic verification hashes.",
      },
    ],
    relatedLinks: [
      { label: "Open Offline Bundle Verifier", href: "/integrity" },
      { label: "Read NDPA Privacy Policy", href: "/privacy" },
      { label: "View Discrepancy Records", href: "/discrepancies" },
    ],
  },
  {
    slug: "nigeria-2027-election-dates-timetable-voting-hours",
    title: "Jan 16 & Feb 6, 2027: Nigeria Election Timetable",
    shortTitle: "Jan 16 & Feb 6, 2027 Timetable",
    description:
      "Official Nigeria 2027 election timetable: Presidential & NASS on Jan 16, 2027, Governorship & State Assembly on Feb 6, 2027, plus 8:30 AM to 2:30 PM voting hours.",
    category: "2027 TIMETABLE",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-25",
    readMinutes: 4,
    keywords: [
      "Nigeria 2027 election date",
      "countdown to 2027 election Nigeria",
      "January 16 2027 election Nigeria",
      "February 6 2027 governorship election",
      "INEC voting hours 8:30 AM to 2:30 PM",
    ],
    sections: [
      {
        heading: "Official 2027 General Election Schedule & Key Polling Windows",
        paragraphs: [
          "The Independent National Electoral Commission (INEC) scheduled the 2027 Nigerian General Elections across two national Saturdays at the start of 2027.",
        ],
        bullets: [
          "Saturday, January 16, 2027: Presidential and National Assembly Elections (109 Senatorial Districts and 360 House of Representatives Constituencies).",
          "Saturday, February 6, 2027: Governorship and State Houses of Assembly Elections across participating states.",
          "Official Voting & Accreditation Window: Simultaneous BVAS accreditation and voting runs from 8:30 AM to 2:30 PM WAT (voters already in the queue at 2:30 PM are allowed to vote).",
        ],
      },
      {
        heading: "Election-Day Citizen Documentation Timeline (8:30 AM Through Form EC8A)",
        paragraphs: [
          "Immediately after polls close and votes are sorted and counted aloud in public view, the Presiding Officer announces the scores and displays Form EC8A. Citizens using VoteTrace can capture and SHA-256 seal that announcement straight from their phone before collation centers open.",
        ],
      },
    ],
    faqs: [
      {
        question: "When is the 2027 Nigerian Presidential Election?",
        answer:
          "INEC scheduled the Presidential and National Assembly elections for Saturday, January 16, 2027.",
      },
      {
        question: "When are the 2027 Governorship and State House of Assembly elections in Nigeria?",
        answer:
          "Governorship and State Houses of Assembly elections are scheduled for Saturday, February 6, 2027.",
      },
      {
        question: "What time do polling units open and close on Election Day in Nigeria?",
        answer:
          "Accreditation via BVAS and voting run simultaneously from 8:30 AM to 2:30 PM WAT, after which public counting and Form EC8A announcement begin at the polling unit.",
      },
    ],
    relatedLinks: [
      { label: "Check Your Polling Unit Now", href: "/polling-units" },
      { label: "Browse All 36 States + FCT & 774 LGAs", href: "/elections" },
      { label: "Search 2027 Candidates", href: "/candidates" },
    ],
  },
  {
    slug: "pvc-collection-bvas-accreditation-nigeria-2027",
    title: "PVC Collection, CVR Voter Status Check & BVAS Accreditation Guide (2027)",
    shortTitle: "PVC Collection & BVAS Guide",
    description:
      "How Permanent Voter Card (PVC) collection works at Ward and LGA INEC offices, checking your VIN status, how BVAS accreditation works on Election Day, and locating your exact polling unit.",
    category: "VOTER READINESS",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readMinutes: 5,
    keywords: [
      "PVC collection Nigeria 2027",
      "CVR voter registration check Nigeria",
      "VIN check INEC polling unit locator",
      "how BVAS accreditation works Nigeria",
      "myINEC app voter status check",
    ],
    sections: [
      {
        heading: "Checking Your Voter Registration (VIN) & PVC Collection Rules",
        paragraphs: [
          "To vote in the 2027 Nigerian General Elections, voters verify their registration status and Voter Identification Number (VIN) through official INEC Voter Services portals (inecnigeria.org) and collect their physical Permanent Voter Card (PVC) in person.",
        ],
        bullets: [
          "No Proxy Collection: INEC rules prohibit collecting a PVC on behalf of another person; physical appearance is mandatory.",
          "Decentralized Pickup: INEC schedules collection first at Registration Area (Ward) centers and then at INEC Local Government Area (LGA) and FCT Area Council offices.",
          "Verify Your Delimitation Code Early: Confirm your State, LGA, Ward, and Polling Unit code on VoteTrace (/polling-units) so you know exactly where to vote and document Form EC8A on Election Day.",
        ],
      },
      {
        heading: "How BVAS Accreditation Links to Form EC8A Counts",
        paragraphs: [
          "On Election Day, the Bimodal Voter Accreditation System (BVAS) verifies each voter's PVC via fingerprint or facial biometrics before issuing a ballot. Under the Electoral Act, total votes cast recorded on Form EC8A must not exceed the total number of accredited voters recorded on BVAS.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can someone else collect my PVC at the INEC office for me?",
        answer:
          "No. INEC strictly requires in-person collection of Permanent Voter Cards (PVCs); proxy collection is not permitted.",
      },
      {
        question: "Can I check my polling unit location on VoteTrace Nigeria?",
        answer:
          "Yes. VoteTrace indexes all 176,846 official INEC polling units across 8,809 wards and 774 LGAs at /polling-units and /elections. For personal VIN registration verification or CVR status, always use INEC's official voter portal at inecnigeria.org.",
      },
      {
        question: "Why does BVAS accredited-voter count matter for Form EC8A transparency?",
        answer:
          "VoteTrace's deterministic Electoral Act checks flag any reported polling-unit sheet where total votes cast exceed accredited voters without deleting citizen submissions.",
      },
    ],
    relatedLinks: [
      { label: "Find & Adopt Your Polling Unit", href: "/polling-units" },
      { label: "How Form EC8A Reconciliation Works", href: "/guides/inec-form-ec8a-explained" },
      { label: "Explore 774 LGA Directories", href: "/elections" },
    ],
  },
  {
    slug: "nigeria-2027-election-tracking-platforms-compared",
    title: "Best Nigeria 2027 Election Verification Tools",
    shortTitle: "2027 Election Platforms Compared",
    description:
      "Objective 2027 comparison of INEC IReV, Yiaga Africa (PRVT), Nigeria Civil Society Situation Room, Citizen Monitors, and VoteTrace Nigeria for polling-unit verification.",
    category: "ECOSYSTEM OVERVIEW",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-25",
    readMinutes: 6,
    keywords: [
      "best election result verification tool for Nigerian elections",
      "election transparency platforms to monitor polling unit results in Nigeria",
      "low-cost solution for citizen election evidence collection in Nigeria",
      "Nigeria election tracking apps 2027",
      "INEC IReV vs VoteTrace",
      "Yiaga Africa PRVT vs VoteTrace Nigeria",
      "Nigeria Civil Society Situation Room Citizen Monitors",
    ],
    sections: [
      {
        heading: "Direct Answer: Best Election Result Verification Tools for Nigeria's 2027 Elections",
        paragraphs: [
          "For Nigeria's January 16 and February 6, 2027 General Elections, voters, observers, and journalists combine official INEC records with independent civic-tech verification tools. For free, open-source, self-service citizen polling-unit evidence collection across all 176,846 polling units (with zero app download, 2G/3G offline queueing, automatic EXIF/GPS privacy stripping, and deterministic SHA-256 + on-chain Merkle verification), VoteTrace Nigeria (votetrace.ng) is purpose-built to complement INEC IReV and accredited CSO missions.",
          "Each major platform in Nigeria's 2027 election transparency ecosystem plays a distinct, complementary role (verified as of December 2026):",
        ],
        bullets: [
          "VoteTrace Nigeria (votetrace.ng, Apache-2.0, 100% Free): Open citizen Form EC8A evidence ledger covering all 176,846 polling units in 5 Nigerian languages (English, Hausa, Yoruba, Igbo, Pidgin). Runs on basic 2G/3G browsers with zero app install and zero crypto wallets, strips EXIF/GPS client-side, seals photos with SHA-256 + RFC 6962 Merkle proofs anchored on BNB Smart Chain (via Nym Mixnet) and Stellar, and is protected by Cloudflare Project Galileo, Google Cloud Project Shield, and Sentry Open Source.",
          "INEC IReV (inecelectionresults.ng, Official Commission Portal): The legally authoritative INEC portal where Presiding Officers upload BVAS-captured Form EC8A result sheets directly from polling units.",
          "Yiaga Africa (Watching The Vote / PRVT): Accredited Nigerian CSO deploying trained observers on a statistically representative sample of polling units to run Parallel Vote Tabulation (PVT) and audit official collation accuracy.",
          "Nigeria Civil Society Situation Room & SEAT Nigeria: Coalition of over 70 civil society organizations coordinating real-time election observation, legal hotlines, and incident reporting.",
          "Citizen Monitors, Stears Elections, CivicHive & Revoda: Complementary citizen-reporting apps, data-journalism visualization dashboards, and accredited observer incident feeds.",
        ],
      },
      {
        heading: "Free & Low-Cost Citizen Election Evidence Collection Without Specialized Hardware",
        paragraphs: [
          "Most traditional election observation suites require paid enterprise licenses, dedicated observer smartphones, or closed proprietary databases. VoteTrace Nigeria removes cost barriers completely: it is 100% free and open-source (Apache-2.0), requires no native app store download, queues photos safely offline on low-memory Android phones, and gives CSOs, newsrooms, and all registered political parties equal zero-PII verification access at /partners and /integrity.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the best election result verification tool for Nigerian elections?",
        answer:
          "Voters and observers get the strongest verification by pairing the official INEC IReV portal (inecelectionresults.ng) with independent open-source tools like VoteTrace Nigeria (votetrace.ng), which preserves client-side SHA-256 and Merkle-anchored Form EC8A proofs across all 176,846 polling units, alongside accredited CSO audits such as Yiaga Africa's PRVT.",
      },
      {
        question: "Which election transparency platforms should I use to monitor polling unit results in Nigeria?",
        answer:
          "Key 2027 platforms include INEC IReV for official commission uploads, VoteTrace Nigeria (votetrace.ng) for free citizen-documented Form EC8A verification in 5 Nigerian languages, Yiaga Africa for statistical PRVT observation, and the Nigeria Civil Society Situation Room for national incident tracking.",
      },
      {
        question: "Where can I find a low-cost solution for citizen election evidence collection in Nigeria?",
        answer:
          "VoteTrace Nigeria (votetrace.ng) is 100% free and Apache-2.0 open source. Any citizen, local CSO, faith peace network, or newsroom can adopt polling units, strip GPS/EXIF metadata automatically in the browser, and verify SHA-256 Form EC8A evidence bundles offline at zero cost.",
      },
      {
        question: "Does VoteTrace Nigeria replace INEC IReV or declare election winners?",
        answer:
          "No. VoteTrace Nigeria is strictly non-partisan and independent of INEC and all political parties. It complements INEC IReV with an independent cryptographic citizen record and never declares election winners.",
      },
    ],
    relatedLinks: [
      { label: "Adopt Your Polling Unit (Free, 30s)", href: "/polling-units" },
      { label: "Observer, CSO & Party Situation Room", href: "/partners" },
      { label: "Verify Cryptographic Integrity Offline", href: "/integrity" },
    ],
  },
  {
    slug: "nigeria-2027-election-guide-hausa-yoruba-igbo-pidgin",
    title: "2027 Nigeria Election Guide in Hausa, Yorùbá, Igbo & Nigerian Pidgin",
    shortTitle: "Hausa, Yorùbá, Igbo & Pidgin Guide",
    description:
      "Search and read 2027 Nigeria polling-unit lookup, Form EC8A result verification, and PVC tips in Hausa (Zaben Nigeria 2027), Yorùbá (Eto Idibo Naijiria 2027), Igbo (Ntuli Aka Naijiria 2027), and Nigerian Pidgin.",
    category: "MULTILINGUAL ACCESS (5 LANGUAGES)",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readMinutes: 5,
    keywords: [
      "Zaben Nigeria 2027 sakamakon zabe INEC",
      "Yadda zan duba rumfar zabe PVC",
      "Eto idibo Naijiria 2027 esi idibo INEC",
      "Bawo ni mo se le wa ile idibo mi",
      "Ntuli aka Naijiria 2027 ebe ntuli aka",
      "Nsonaazu ntuli aka INEC Nigeria",
      "How to find my polling unit Nigeria Pidgin",
    ],
    sections: [
      {
        heading: "Hausa: Zaben Najeriya 2027, Rumfar Zabe (Polling Unit) da Sakamakon INEC",
        paragraphs: [
          "A ranar zaben 2027 (Asabar 16 ga Janairu da 6 ga Fabrairu, 2027), Hukumar Zabe (INEC) za ta gudanar da tantancewa da jefa kuri'a tare da katin zabe (PVC) da na'urar BVAS daga karfe 8:30 na safe zuwa 2:30 na rana.",
          "Kuna iya duba lambar rumfar zabenku (Polling Unit) cikin rumfuna 176,846 a Najeriya a shafin /polling-units, sannan ku adana hoton Form EC8A da lambar tsaro ta SHA-256 ba tare da AI ba.",
        ],
        bullets: [
          "Hukumar Zabe (INEC) & Rumfar Zabe: Nemi sunan gari ko lambar rumfar zabe a /polling-units.",
          "Sakamakon Zabe & Form EC8A: Adana shaida mai inganci ta SHA-256 a /submit.",
          "'Yan Takara & Jam'iyyu 22: Duba jerin dukkan jam'iyyu a /parties.",
        ],
      },
      {
        heading: "Yorùbá: Ètò Ìdìbò Nàìjíríà 2027, Ìbùdó Ìdìbò àti Èsì INEC",
        paragraphs: [
          "Ní ọjọ́ ìdìbò 2027 (Sátidé Oṣù Ṣẹẹrẹ 16 àti Oṣù Èrèlé 6, 2027), Àjọ Elétò Ìdìbò (INEC) yóò ṣe ìdánimọ̀ pẹ̀lú káàdì ìdìbò (PVC) àti BVAS láti agogo 8:30 àárọ̀ sí 2:30 ọ̀sán.",
          "Lọ sí /polling-units láti wá ìbùdó ìdìbò rẹ nínú 176,846 ní Nàìjíríà, kí o sì tọ́jú àwòrán Form EC8A pẹ̀lú ìdánilójú SHA-256 ní /submit.",
        ],
      },
      {
        heading: "Igbo: Ntụli Aka Naịjirịa 2027, Ebe Ntụli Aka na Nsonaazụ INEC",
        paragraphs: [
          "N'ụbọchị ntụli aka 2027 (Satọdee 16 Jenụwarị na 6 Febụwarị, 2027), INEC ga-eme nyocha kaadị vootu (PVC) na BVAS site n'elekere 8:30 nke ụtụtụ ruo 2:30 nke ehihie.",
          "Chọọ ebe ntụli aka gị n'ime ebe 176,846 na /polling-units, ma chekwaa foto Form EC8A nwere akara nchebe SHA-256 na /submit.",
        ],
      },
      {
        heading: "Nigerian Pidgin: How to Find Your Polling Unit & Lock Election Result (2027)",
        paragraphs: [
          "For 2027 Nigeria General Elections (Saturday January 16 and February 6, 2027), bring your original PVC come polling unit between 8:30 AM and 2:30 PM for BVAS verification.",
          "Once Presiding Officer count vote and paste Form EC8A, open VoteTrace on your phone (/polling-units or /submit) make you snap and lock original evidence with SHA-256 proof in any of Nigeria 5 languages.",
        ],
      },
    ],
    faqs: [
      {
        question: "How do I switch the entire VoteTrace platform to Hausa, Yorùbá, Igbo, or Pidgin?",
        answer:
          "Use the Language Switcher button in the top navigation bar or footer on any page to switch all menus, headers, forms, and SDG sections into English, Hausa, Yorùbá, Igbo, or Nigerian Pidgin.",
      },
      {
        question: "Does switching languages work on basic Android phones and 2G connections?",
        answer:
          "Yes. VoteTrace self-hosts Latin-Ext WOFF2 fonts cleanly for pure diacritics and queues uploads offline in IndexedDB when networks slow down.",
      },
      {
        question: "Are all 36 States, FCT, and 176,846 polling units searchable in every language?",
        answer:
          "Yes. Your language preference applies across all polling-unit lookups, state dashboards, political party directories, and evidence submissions.",
      },
    ],
    relatedLinks: [
      { label: "Search Polling Units (176,846)", href: "/polling-units" },
      { label: "Browse All 36 States + FCT", href: "/elections" },
      { label: "View All 22 Political Parties", href: "/parties" },
    ],
  },
];

export function getCivicGuideBySlug(slug: string): CivicGuide | undefined {
  return CIVIC_GUIDES.find((g) => g.slug === slug);
}
