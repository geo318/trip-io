"use client";

import { useEffect } from "react";
import { AuthShell } from "@/features/auth-shell";
import { Button, ButtonLink } from "@/ui/button";

/**
 * Any page that failed. What went wrong is for the logs: the digest finds the
 * server's own record of it, and the message is never shown or written here,
 * since it may say more than a visitor should read.
 */
export default function PageError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Page failed", error.digest ?? "(in the browser)");
  }, [error.digest]);

  return (
    <AuthShell
      icon="warning"
      eyebrow="Something went wrong"
      title="I couldn’t show this page"
      lead="Try it again. If it keeps happening, start from your trips."
    >
      <div className="flex gap-2.5">
        <Button variant="primary" size="lg" className="flex-1" onClick={retry}>
          Try again
        </Button>
        <ButtonLink href="/" size="lg">
          Your trips
        </ButtonLink>
      </div>
    </AuthShell>
  );
}
