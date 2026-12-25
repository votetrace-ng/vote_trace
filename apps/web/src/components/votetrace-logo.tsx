import { useId } from "react";
import { isHolidaySeason } from "@/lib/holiday-season";

interface VoteTraceLogoProps {
  variant?: "mark" | "horizontal" | "stacked";
  size?: "sm" | "md" | "lg";
  className?: string;
  showBadge?: boolean;
}

const MARK_SIZE = {
  sm: 28,
  md: 34,
  lg: 48,
} as const;

/**
 * VoteTrace Nigeria Index Fingerprint Emblem.
 * Fuses the Nigerian voter's inked index finger with a SHA-256 cryptographic
 * ridge trace in the official Nigerian green-and-white editorial palette.
 */
export function VoteTraceMark({
  size = 34,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const gradId = useId().replace(/:/g, "");
  const holiday = isHolidaySeason();
  return (
    <svg
      width={size}
      height={size}
      viewBox={holiday ? "10 2 44 54" : "10 8 44 48"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id={`vt-fp-grad-${gradId}`}
          x1="14"
          y1="12"
          x2="50"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#059669" />
          <stop offset="50%" stopColor="#008751" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
      </defs>

      {/* Outer Index Fingerprint Ridge Arch */}
      <path
        d="M16 33C16 21.5 23.2 13 32 13C40.8 13 48 21.5 48 33C48 40.5 46.5 46.2 44.2 50"
        stroke={`url(#vt-fp-grad-${gradId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M17.2 42.5C16.4 39.6 16 36.4 16 33"
        stroke="#008751"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Second Concentric Ridge */}
      <path
        d="M21.5 48.5C20.2 44.2 20.5 38.4 20.8 33C21.2 24.4 25.8 18.5 32 18.5C38.2 18.5 42.8 24.4 42.8 33C42.8 39.2 41.2 44.8 38.4 49.5"
        stroke={`url(#vt-fp-grad-${gradId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Third Concentric Ridge */}
      <path
        d="M26.8 50.5C25.6 46 25.5 39.6 25.8 33.4C26.1 27.6 28.6 24 32 24C35.4 24 37.8 27.6 37.8 33.4C37.8 37.5 37 41.5 35.2 45.2"
        stroke="#065F46"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Core Index Whorl + Cryptographic Trace Stem */}
      <path
        d="M32 29.5C30.4 29.5 30 31.2 30 33.8C30 39.2 30.6 44.8 32.5 50.8"
        stroke="#111827"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Verification Node Dot */}
      <circle cx="44" cy="48.5" r="3.2" fill={holiday ? "#F59E0B" : "#008751"} />

      {/* Festive Holiday Accent (auto-reverts Jan 3, 2027) */}
      {holiday && (
        <g>
          {/* Crisp Festive Cap perched on top arch */}
          <path
            d="M21 15.5C24.5 7.5 34.5 4.2 44.5 9.8C41.2 11.4 39.2 13.4 38.4 15.8L21 15.5Z"
            fill="#B91C1C"
          />
          {/* White Fur Trim */}
          <rect x="19.5" y="13.4" width="21" height="4.2" rx="2.1" fill="#FFFFFF" stroke="#064E3B" strokeWidth="1" />
          {/* Warm Gold Pom-Pom / Star */}
          <circle cx="45.2" cy="10.2" r="2.7" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="0.9" />
        </g>
      )}
    </svg>
  );
}

export function VoteTraceLogo({
  variant = "horizontal",
  size = "md",
  className = "",
  showBadge = true,
}: VoteTraceLogoProps) {
  const iconPx = MARK_SIZE[size];

  if (variant === "mark") {
    return <VoteTraceMark size={iconPx} className={className} />;
  }

  if (variant === "stacked") {
    return (
      <span className={`inline-flex flex-col items-center gap-2 ${className}`}>
        <VoteTraceMark size={MARK_SIZE.lg} />
        <span className="font-sans text-lg font-bold tracking-tight text-vt-white whitespace-nowrap">
          VoteTrace Nigeria
        </span>
        {showBadge && (
          <span className="rounded-ledger border border-vt-flag bg-vt-flag px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[1.5px] text-white">
            NG · 2027
          </span>
        )}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <VoteTraceMark size={iconPx} className="shrink-0" />
      <span className="flex items-baseline gap-2">
        <span className="font-sans text-base sm:text-lg font-bold tracking-tight text-vt-white group-hover:text-vt-hover whitespace-nowrap">
          VoteTrace Nigeria
        </span>
        {showBadge && (
          <span className="rounded-ledger border border-vt-flag bg-vt-flag px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[1.5px] text-white">
            NG · 2027
          </span>
        )}
      </span>
    </span>
  );
}
