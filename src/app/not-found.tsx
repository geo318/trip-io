import type { Metadata } from "next";
import { AuthShell } from "@/features/auth-shell";
import { ButtonLink } from "@/ui/button";

export const metadata: Metadata = { title: "Not found" };

/**
 * An address with nothing at it. A trip that belongs to someone else lands here
 * too, so this must not hint that there is one.
 */
export default function NotFound() {
  return (
    <AuthShell
      icon="route"
      eyebrow="Not found"
      title="There is nothing at this address"
      lead="The link may be old or mistyped, or it may belong to another account."
    >
      <div className="flex gap-2.5">
        <ButtonLink href="/" variant="primary" size="lg" className="flex-1">
          Your trips
        </ButtonLink>
        <ButtonLink href="/explore" size="lg">
          Explore
        </ButtonLink>
      </div>
    </AuthShell>
  );
}
