"use client";

import { useEffect } from "react";
import { Button } from "@/ui/button";
import { Panel } from "@/ui/card";
import { Display, Eyebrow, Prose } from "@/ui/text";
import { useAppliedTheme } from "@/ui/theme";
import "./globals.css";

/**
 * The root layout itself failed, so this draws the whole document and leans on
 * as little as it can: no fonts to load, and a plain link home, because the
 * router may be part of what broke. As in error.tsx, only the digest is logged.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useAppliedTheme();
  useEffect(() => {
    console.error("App failed", error.digest ?? "(in the browser)");
  }, [error.digest]);

  return (
    <html lang="en" data-theme="light" className="h-full">
      <body className="flex min-h-full flex-col items-center justify-center px-4 font-sans">
        <title>Something went wrong · trip.io</title>
        <Panel className="flex w-full max-w-[420px] flex-col gap-1.5 p-6 lg:p-7">
          <Eyebrow tone="agent">Something went wrong</Eyebrow>
          <Display className="text-[26px]">I couldn’t open trip.io</Display>
          <Prose>
            Try it again. If it keeps happening, come back in a few minutes.
          </Prose>
          <div className="flex items-center gap-4 pt-4">
            <Button
              variant="primary"
              size="lg"
              className="flex-1"
              onClick={retry}
            >
              Try again
            </Button>
            {/* A full load, not a route change: the router may be what broke. */}
            <a
              href="/"
              className="touch-target text-small font-medium text-agent"
            >
              Your trips
            </a>
          </div>
        </Panel>
      </body>
    </html>
  );
}
