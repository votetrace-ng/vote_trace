"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
    try {
      void fetch("/api/v1/telemetry/client-error", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: error?.message || "Unexpected client error",
          digest: error?.digest || "",
          pathname: typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      });
    } catch {
      // Never throw inside global error boundary
    }
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f7f8f6] text-[#111827] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white border border-gray-200 rounded-xl p-6 shadow-sm text-center space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#0f5132]">
            VoteTrace Nigeria
          </div>
          <h1 className="text-xl font-bold text-gray-900">
            Something went wrong
          </h1>
          <p className="text-sm text-gray-600">
            An unexpected error interrupted this page. Our engineering team has
            been notified automatically without storing personal data.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="px-4 py-2 rounded-lg bg-[#0f5132] text-white text-sm font-semibold hover:bg-[#0b3d2e] transition-colors"
            >
              Try Again
            </button>
            <a
              href="/"
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
            >
              Return Home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
