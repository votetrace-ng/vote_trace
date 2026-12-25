#!/usr/bin/env node
/**
 * Pings IndexNow (Bing, ChatGPT Search, DuckDuckGo, Yandex, Seznam)
 * with VoteTrace Nigeria's priority URLs and latest 2027 election briefings.
 *
 * Usage:
 *   node scripts/ping-indexnow.mjs
 *   node scripts/ping-indexnow.mjs https://votetrace.ng/blog/new-post-slug
 */

const HOST = "votetrace.ng";
const KEY = "c8f4a2e9b17d4f6a93e5c1b8a4d2f7e6";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const DEFAULT_URLS = [
  "https://votetrace.ng/",
  "https://votetrace.ng/llms.txt",
  "https://votetrace.ng/candidates",
  "https://votetrace.ng/polling-units",
  "https://votetrace.ng/elections",
  "https://votetrace.ng/parties",
  "https://votetrace.ng/guides",
  "https://votetrace.ng/blog",
  "https://votetrace.ng/blog/inec-pvc-collection-deadline-dec-31-2026-downloadable-pvc",
  "https://votetrace.ng/blog/nigeria-2027-presidential-candidates-final-inec-list-18-parties",
  "https://votetrace.ng/blog/nigeria-2027-election-day-voting-hours-queue-rule-step-by-step",
  "https://votetrace.ng/blog/how-to-win-presidential-election-nigeria-25-percent-rule-2027",
  "https://votetrace.ng/guides/inec-form-ec8a-explained",
  "https://votetrace.ng/guides/how-to-check-your-polling-unit-nigeria-2027",
  "https://votetrace.ng/guides/pvc-collection-bvas-accreditation-nigeria-2027",
  "https://votetrace.ng/guides/nigeria-2027-election-dates-timetable-voting-hours",
];

async function main() {
  const extraUrls = process.argv.slice(2).filter((u) => u.startsWith("https://"));
  const urlList = Array.from(new Set([...DEFAULT_URLS, ...extraUrls]));

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList,
    }),
  });

  const text = await res.text();
  console.log({
    status: res.status,
    ok: res.ok,
    submittedCount: urlList.length,
    response: text || "(empty 200/202 OK)",
  });
  if (!res.ok) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
