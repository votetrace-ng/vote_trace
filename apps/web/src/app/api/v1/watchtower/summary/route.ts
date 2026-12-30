import { NextResponse } from "next/server";
import { watchtowerRepo } from "@/lib/watchtower-repo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await watchtowerRepo.getDashboardData();
    return NextResponse.json(
      { ok: true, data },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to load Watchtower telemetry.",
      },
      { status: 500 }
    );
  }
}
