import { NextRequest, NextResponse } from "next/server";
import { authRepo } from "@/lib/auth-repo";
import { governanceRepo } from "@/lib/governance-repo";

export async function PATCH(req: NextRequest) {
  try {
    const citizen = await authRepo.getCurrentCitizen();
    if (!citizen) {
      return NextResponse.json(
        { ok: false, error: "Sign in required to update partner logo." },
        { status: 401 }
      );
    }

    const body = (await req.json().catch(() => null)) as {
      organizationId?: string;
      logoUrl?: string | null;
    } | null;

    if (!body?.organizationId) {
      return NextResponse.json(
        { ok: false, error: "organizationId is required." },
        { status: 400 }
      );
    }

    const updated = await governanceRepo.updatePartnerOrganizationLogo({
      organizationId: body.organizationId,
      logoUrl: body.logoUrl ?? null,
      actorUserId: citizen.user.id,
      actorRole: citizen.user.role,
    });

    return NextResponse.json({ ok: true, data: updated }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unable to update logo.";
    const status = msg.startsWith("Forbidden")
      ? 403
      : msg.includes("Logo URL")
      ? 400
      : 500;
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
