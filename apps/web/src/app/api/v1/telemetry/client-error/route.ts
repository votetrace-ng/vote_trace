import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase-server";

const WINDOW_MS = 60_000;
const MAX_LOGS_PER_WINDOW = 10;
const EMAIL_COOLDOWN_MS = 15 * 60_000;

let windowStart = Date.now();
let windowCount = 0;
const lastEmailBySignature = new Map<string, number>();

function sanitize(value: unknown, maxLen: number): string {
  return String(value ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function sendAdminErrorEmail(payload: {
  signature: string;
  message: string;
  digest: string;
  pathname: string;
  reportedAt: string;
}) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) return false;

  const now = Date.now();
  const lastSent = lastEmailBySignature.get(payload.signature) ?? 0;
  if (now - lastSent < EMAIL_COOLDOWN_MS) return false;
  lastEmailBySignature.set(payload.signature, now);

  const toEmail =
    process.env.ADMIN_ALERT_EMAIL?.trim() || "agboola@votetrace.ng";
  const subject = `[VoteTrace Alert] Client Runtime Error on ${payload.pathname || "/"}`;
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;line-height:1.6;max-width:600px;margin:0 auto;padding:20px;">
  <div style="background:#991B1B;color:#FFFFFF;padding:12px 16px;border-radius:8px 8px 0 0;font-weight:700;font-size:13px;letter-spacing:0.6px;text-transform:uppercase;">
    VoteTrace Nigeria | Client Runtime Error Logged
  </div>
  <div style="border:1px solid #E5E7EB;border-top:0;padding:18px;border-radius:0 0 8px 8px;">
    <p style="margin:0 0 12px;">A visitor hit the VoteTrace error boundary. The event has been logged to the Super Admin Dashboard (Audit Events) and Sentry without storing personal user data.</p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <tr><td style="padding:6px 0;font-weight:700;width:110px;">Page:</td><td>${escapeHtml(payload.pathname || "/")}</td></tr>
      <tr><td style="padding:6px 0;font-weight:700;">Message:</td><td>${escapeHtml(payload.message)}</td></tr>
      <tr><td style="padding:6px 0;font-weight:700;">Digest:</td><td><code>${escapeHtml(payload.digest || "none")}</code></td></tr>
      <tr><td style="padding:6px 0;font-weight:700;">Time (UTC):</td><td>${escapeHtml(payload.reportedAt)}</td></tr>
    </table>
    <p style="margin:18px 0 0;">
      <a href="https://votetrace.ng/admin" style="display:inline-block;background:#064E3B;color:#FFFFFF;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:700;font-size:13px;">Open Super Admin Dashboard</a>
      &nbsp;&nbsp;
      <a href="https://votetrace-nigeria.sentry.io/issues/" style="color:#064E3B;font-weight:600;font-size:13px;">Inspect in Sentry</a>
    </p>
  </div>
</body>
</html>`;

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "VoteTrace Monitor", email: "agboola@votetrace.ng" },
        to: [{ email: toEmail, name: "VoteTrace Admin" }],
        subject,
        htmlContent,
        tags: ["runtime-alert", "super-admin"],
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const now = Date.now();
  if (now - windowStart > WINDOW_MS) {
    windowStart = now;
    windowCount = 0;
  }
  if (windowCount >= MAX_LOGS_PER_WINDOW) {
    return NextResponse.json({ accepted: false, throttled: true }, { status: 202 });
  }
  windowCount += 1;

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ accepted: false }, { status: 400 });
  }

  const message = sanitize(body.message, 280) || "Unexpected client runtime error";
  const digest = sanitize(body.digest, 64);
  const pathname = sanitize(body.pathname, 180) || "/";
  const reportedAt = new Date().toISOString();

  const signature = createHash("sha256")
    .update(`${pathname}|${message}|${digest}`)
    .digest("hex");

  let loggedToAdmin = false;
  if (isSupabaseServiceRoleConfigured()) {
    try {
      const admin = createSupabaseAdminClient();
      const { error } = await admin.from("audit_events").insert({
        actor_user_id: null,
        actor_type: "SYSTEM",
        entity_table: "client_errors",
        entity_id: signature.slice(0, 24),
        action: "CLIENT_RUNTIME_ERROR",
        previous_state: null,
        new_state: {
          message,
          digest: digest || null,
          pathname,
          reportedAt,
        },
        event_hash: signature,
      });
      loggedToAdmin = !error;
    } catch {
      loggedToAdmin = false;
    }
  }

  const emailedAdmin = await sendAdminErrorEmail({
    signature,
    message,
    digest,
    pathname,
    reportedAt,
  });

  return NextResponse.json(
    { accepted: true, loggedToAdmin, emailedAdmin },
    { status: 202 }
  );
}
