import { NextRequest, NextResponse } from "next/server";
import { watchtowerRepo } from "@/lib/watchtower-repo";

const verifyWindow = new Map<string, { count: number; resetAt: number }>();

function checkVerifyRateLimit(key: string): boolean {
  const now = Date.now();
  const cur = verifyWindow.get(key);
  if (!cur || now > cur.resetAt) {
    if (verifyWindow.size > 5000) verifyWindow.clear();
    verifyWindow.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (cur.count >= 6) return false;
  cur.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const fwd = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "anon";
    const rateKey = fwd.split(",")[0].trim();
    if (!checkVerifyRateLimit(rateKey)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Too many URL verification checks. Please wait 60 seconds.",
        },
        { status: 429 }
      );
    }

    const body = (await req.json().catch(() => null)) as { url?: string } | null;
    const rawUrl = body?.url?.trim() || "";
    if (!rawUrl || rawUrl.length > 1024) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Provide a valid public https:// URL on inecelectionresults.ng or inecnigeria.org.",
        },
        { status: 400 }
      );
    }

    const result = await watchtowerRepo.verifyAndTrackPublicInecFile(rawUrl);
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    const isSafeUserError =
      msg.includes("inecelectionresults.ng") ||
      msg.includes("https://") ||
      msg.includes("Non-standard ports") ||
      msg.includes("public DNS") ||
      msg.includes("non-public IP") ||
      msg.includes("Redirect") ||
      msg.includes("Public INEC endpoint returned HTTP") ||
      msg.includes("HTML webpage") ||
      msg.includes("15 MB");
    if (!isSafeUserError) {
      console.error("[watchtower/verify-url]", err);
    }
    return NextResponse.json(
      {
        ok: false,
        error: isSafeUserError
          ? msg
          : "Unable to verify public INEC file URL right now.",
      },
      { status: isSafeUserError ? 400 : 500 }
    );
  }
}
