import { NextRequest, NextResponse } from "next/server";
import {
  watchtowerRepo,
  type WatchtowerTargetKey,
} from "@/lib/watchtower-repo";

const ALLOWED_TARGETS = new Set<WatchtowerTargetKey>([
  "irev_home",
  "irev_api",
  "inec_main",
  "inec_cvr",
]);

const pulseWindow = new Map<string, { count: number; resetAt: number }>();

function checkPulseRateLimit(key: string): boolean {
  const now = Date.now();
  const cur = pulseWindow.get(key);
  if (!cur || now > cur.resetAt) {
    if (pulseWindow.size > 5000) pulseWindow.clear();
    pulseWindow.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (cur.count >= 12) return false;
  cur.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const fwd = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "anon";
    const rateKey = fwd.split(",")[0].trim();
    if (!checkPulseRateLimit(rateKey)) {
      return NextResponse.json(
        { ok: false, error: "Rate limit reached. Try again in a minute." },
        { status: 429 }
      );
    }

    const body = (await req.json().catch(() => null)) as {
      targetKey?: string;
      reachable?: boolean;
      latencyMs?: number | null;
    } | null;

    if (
      !body ||
      !body.targetKey ||
      !ALLOWED_TARGETS.has(body.targetKey as WatchtowerTargetKey) ||
      typeof body.reachable !== "boolean"
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid network pulse payload." },
        { status: 400 }
      );
    }

    const countryCode = req.headers.get("cf-ipcountry") || "UNK";
    const recorded = await watchtowerRepo.recordCitizenNetworkPulse({
      targetKey: body.targetKey as WatchtowerTargetKey,
      reachable: body.reachable,
      latencyMs: typeof body.latencyMs === "number" ? body.latencyMs : null,
      countryCode,
    });

    return NextResponse.json(
      { ok: true, countryCode, ...recorded },
      { status: 201 }
    );
  } catch (err) {
    console.error("[watchtower/pulse]", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to record network pulse right now.",
      },
      { status: 500 }
    );
  }
}
