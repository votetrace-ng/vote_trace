import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { watchtowerRepo } from "@/lib/watchtower-repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

let cachedAssets: { watermarkUri: string; iconUri: string } | null = null;

function loadBrandAssets(): { watermarkUri: string; iconUri: string } {
  if (cachedAssets) return cachedAssets;
  const pubDir = path.join(process.cwd(), "public", "icons");
  const wmPath = path.join(pubDir, "fingerprint-watermark-dots.png");
  const iconPath = path.join(pubDir, "icon-192.png");

  const watermarkUri = fs.existsSync(wmPath)
    ? `data:image/png;base64,${fs.readFileSync(wmPath).toString("base64")}`
    : "";
  const iconUri = fs.existsSync(iconPath)
    ? `data:image/png;base64,${fs.readFileSync(iconPath).toString("base64")}`
    : "";

  cachedAssets = { watermarkUri, iconUri };
  return cachedAssets;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const isSquare = req.nextUrl.searchParams.get("format") === "square";
  const width = isSquare ? 1080 : 1200;
  const height = isSquare ? 1080 : 630;

  const { watermarkUri, iconUri } = loadBrandAssets();
  const data = await watchtowerRepo.getDashboardData();
  const irev = data.targets.find((t) => t.targetKey === "irev_home");
  const matched =
    code && code !== "live"
      ? data.broadcasts.find(
          (b) =>
            b.broadcastCode.toLowerCase() === code.toLowerCase() ||
            b.id === code
        )
      : null;

  const headline = matched
    ? matched.headline
    : "LIVE 24/7 INEC IREV & SERVER WATCHTOWER";
  const subhead = matched
    ? matched.factualSubhead
    : `IReV Portal: ${irev?.latestStatus ?? "MONITORED"} (${
        irev?.latestLatencyMs ?? 0
      }ms) | 24h Problems: ${data.totals24h.problems24h} | Silent Swaps: ${
        data.totals24h.silentSwapsDetected
      }`;
  const severity =
    matched?.severity ??
    (data.totals24h.activeIncidents > 0 ? "CRITICAL" : "INFO");
  const badgeColor =
    severity === "CRITICAL"
      ? "#ef4444"
      : severity === "HIGH"
      ? "#f59e0b"
      : "#10b981";

  const wmSize = isSquare ? 900 : 560;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(135deg, #07402a 0%, #052e1e 100%)",
          color: "#ffffff",
          padding: isSquare ? "64px" : "48px 56px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Full-bleed dotted fingerprint watermark */}
        {watermarkUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={watermarkUri}
            alt=""
            width={wmSize}
            height={wmSize}
            style={{
              position: "absolute",
              left: Math.round((width - wmSize) / 2),
              top: Math.round((height - wmSize) / 2),
              width: `${wmSize}px`,
              height: `${wmSize}px`,
            }}
          />
        ) : null}

        {/* Subtle outer civic ledger frame */}
        <div
          style={{
            position: "absolute",
            left: "24px",
            top: "24px",
            right: "24px",
            bottom: "24px",
            borderRadius: "24px",
            border: "2px solid rgba(255,255,255,0.16)",
            display: "flex",
          }}
        />

        {/* Top header bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              background: "#ffffff",
              color: "#0a1a14",
              borderRadius: "999px",
              padding: "10px 24px 10px 14px",
              fontWeight: 800,
              fontSize: isSquare ? 24 : 20,
              letterSpacing: "1px",
            }}
          >
            {iconUri ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={iconUri}
                alt=""
                width={isSquare ? 38 : 32}
                height={isSquare ? 38 : 32}
                style={{
                  width: isSquare ? "38px" : "32px",
                  height: isSquare ? "38px" : "32px",
                }}
              />
            ) : null}
            <span>VOTETRACE NIGERIA | WATCHTOWER</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              border: `2px solid ${badgeColor}`,
              background: "rgba(5,46,30,0.78)",
              color: "#d1fae5",
              borderRadius: "999px",
              padding: "10px 22px",
              fontWeight: 700,
              fontSize: isSquare ? 20 : 18,
              letterSpacing: "1.5px",
            }}
          >
            STATUS: {irev?.latestStatus ?? "LIVE"} | {severity}
          </div>
        </div>

        {/* Center headline & factual subhead */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: isSquare ? "22px" : "14px",
            position: "relative",
          }}
        >
          <div
            style={{
              fontSize: isSquare ? 62 : 48,
              fontWeight: 900,
              lineHeight: 1.12,
              color: "#ffffff",
              textTransform: "uppercase",
            }}
          >
            {headline}
          </div>
          <div
            style={{
              fontSize: isSquare ? 28 : 23,
              lineHeight: 1.4,
              color: "#bbf7d0",
            }}
          >
            {subhead}
          </div>
        </div>

        {/* Metrics strip */}
        <div
          style={{
            display: "flex",
            gap: "18px",
            position: "relative",
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              background: "rgba(8,66,44,0.86)",
              border: "2px solid rgba(16,185,129,0.5)",
              borderRadius: "18px",
              padding: isSquare ? "24px" : "16px 20px",
            }}
          >
            <span style={{ fontSize: 16, color: "#a7f3d0", fontWeight: 700 }}>
              IREV 24H UPTIME
            </span>
            <span
              style={{
                fontSize: isSquare ? 44 : 34,
                fontWeight: 900,
                color: "#ffffff",
              }}
            >
              {irev?.uptimePct24h !== null && irev?.uptimePct24h !== undefined
                ? `${irev.uptimePct24h}%`
                : "100%"}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              background: "rgba(8,66,44,0.86)",
              border: "2px solid rgba(16,185,129,0.5)",
              borderRadius: "18px",
              padding: isSquare ? "24px" : "16px 20px",
            }}
          >
            <span style={{ fontSize: 16, color: "#a7f3d0", fontWeight: 700 }}>
              24H ISSUES / SWAPS
            </span>
            <span
              style={{
                fontSize: isSquare ? 44 : 34,
                fontWeight: 900,
                color: "#f5b301",
              }}
            >
              {data.totals24h.problems24h} /{" "}
              {data.totals24h.silentSwapsDetected}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              background: "rgba(8,66,44,0.86)",
              border: "2px solid rgba(16,185,129,0.5)",
              borderRadius: "18px",
              padding: isSquare ? "24px" : "16px 20px",
            }}
          >
            <span style={{ fontSize: 16, color: "#a7f3d0", fontWeight: 700 }}>
              NATIONAL TARGET
            </span>
            <span
              style={{
                fontSize: isSquare ? 44 : 34,
                fontWeight: 900,
                color: "#ffffff",
              }}
            >
              5 / PU
            </span>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.2)",
            paddingTop: "16px",
            fontSize: isSquare ? 20 : 17,
            color: "#d1fae5",
            fontWeight: 700,
            position: "relative",
          }}
        >
          <span>votetrace.ng/irev-monitor</span>
          <span>100% Independent of INEC &amp; All Political Parties</span>
        </div>
      </div>
    ),
    { width, height }
  );
}
