import { NextRequest, NextResponse } from "next/server";
import { PARTNER_API_SCOPES } from "@votetrace/shared";
import { authRepo } from "@/lib/auth-repo";
import { governanceRepo } from "@/lib/governance-repo";

export async function GET() {
  const citizen = await authRepo.getCurrentCitizen();
  if (!citizen) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const workspace = await governanceRepo.getPartnerWorkspaceForUser(citizen.user.id);
  if (!workspace.activeOrg) {
    return NextResponse.json({ error: "No active accredited organization." }, { status: 403 });
  }
  return NextResponse.json({ data: workspace.apiKeys });
}

export async function POST(req: NextRequest) {
  const citizen = await authRepo.getCurrentCitizen();
  if (!citizen) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const workspace = await governanceRepo.getPartnerWorkspaceForUser(citizen.user.id);
  if (!workspace.activeOrg) {
    return NextResponse.json({ error: "No active accredited organization." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const key = await governanceRepo.issuePartnerApiKey({
      organizationId: workspace.activeOrg.id,
      label: String(body.label ?? "Situation Room API Key"),
      scopes: Array.isArray(body.scopes)
        ? body.scopes.map(String)
        : [...PARTNER_API_SCOPES],
      expiresInDays: body.expiresInDays ? Number(body.expiresInDays) : null,
      actorUserId: citizen.user.id,
      actorRole: citizen.user.role,
    });
    return NextResponse.json({ data: key }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed issuing API key." },
      { status: 400 }
    );
  }
}
